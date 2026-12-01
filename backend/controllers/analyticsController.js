import { User } from '../models/User.js';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Submission } from '../models/Submission.js';
import { QuizAttempt } from '../models/QuizAttempt.js';
import { Progress } from '../models/Progress.js';
import { Certificate } from '../models/Certificate.js';
import { Assignment } from '../models/Assignment.js';
import { asyncHandler } from '../utils/ApiError.js';

export const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalStudents,
    totalInstructors,
    totalCourses,
    publishedCourses,
    draftCourses,
    totalEnrollments,
    recentUsers,
    topCourses,
    enrollmentsByMonth,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'instructor' }),
    Course.countDocuments(),
    Course.countDocuments({ status: 'published' }),
    Course.countDocuments({ status: 'draft' }),
    Enrollment.countDocuments({ status: { $in: ['active', 'completed'] } }),
    User.find().select('name email role status createdAt').sort({ createdAt: -1 }).limit(8).lean(),
    Course.find({ status: 'published' })
      .select('title enrollmentCount averageRating')
      .sort({ enrollmentCount: -1 })
      .limit(6)
      .lean(),
    Enrollment.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$enrolledAt' } },
          enrollments: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 6 },
    ]),
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalStudents,
        totalInstructors,
        totalCourses,
        publishedCourses,
        draftCourses,
        totalEnrollments,
      },
      recentUsers,
      topCourses,
      enrollmentTrend: enrollmentsByMonth.map((m) => ({ month: m._id, enrollments: m.enrollments })),
    },
  });
});

export const getInstructorAnalytics = asyncHandler(async (req, res) => {
  const courses = await Course.find({ instructor: req.user._id })
    .select('title status enrollmentCount averageRating')
    .lean();
  const courseIds = courses.map((c) => c._id);

  const [totalEnrolled, pendingSubmissions, recentSubmissions, upcomingAssignments] = await Promise.all([
    Enrollment.countDocuments({ course: { $in: courseIds }, status: { $in: ['active', 'completed'] } }),
    Submission.countDocuments({ course: { $in: courseIds }, status: { $in: ['submitted', 'late'] } }),
    Submission.find({ course: { $in: courseIds } })
      .populate('student', 'name email')
      .populate('assignment', 'title maxMarks')
      .populate('course', 'title')
      .sort({ submittedAt: -1 })
      .limit(8)
      .lean(),
    Assignment.find({ course: { $in: courseIds }, dueDate: { $gte: new Date() } })
      .populate('course', 'title')
      .sort({ dueDate: 1 })
      .limit(5)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalCourses: courses.length,
        publishedCourses: courses.filter((c) => c.status === 'published').length,
        totalEnrolledStudents: totalEnrolled,
        pendingSubmissions,
      },
      courses,
      recentSubmissions,
      upcomingAssignments,
    },
  });
});

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const [enrollments, progressList, quizAttempts, certificates] = await Promise.all([
    Enrollment.find({ student: req.user._id, status: { $in: ['active', 'completed'] } })
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name' },
      })
      .sort({ enrolledAt: -1 })
      .lean(),
    Progress.find({ student: req.user._id }).populate('course', 'title').lean(),
    QuizAttempt.find({ student: req.user._id, status: { $in: ['submitted', 'expired'] } })
      .populate('quiz', 'title')
      .populate('course', 'title')
      .sort({ submittedAt: -1 })
      .limit(6)
      .lean(),
    Certificate.find({ student: req.user._id }).lean(),
  ]);

  const enrolledCourseIds = enrollments.map((e) => e.course?._id).filter(Boolean);
  const upcomingAssignments = await Assignment.find({
    course: { $in: enrolledCourseIds },
    isPublished: true,
    dueDate: { $gte: new Date() },
  })
    .populate('course', 'title')
    .sort({ dueDate: 1 })
    .limit(6)
    .lean();

  const avgCompletion =
    progressList.length > 0
      ? Math.round(progressList.reduce((sum, p) => sum + (p.completionPercentage || 0), 0) / progressList.length)
      : 0;

  const recentActivity = progressList
    .flatMap((p) => (p.activityHistory || []).map((a) => ({ ...a, courseTitle: p.course?.title || '' })))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 8);

  res.status(200).json({
    success: true,
    data: {
      stats: {
        enrolledCount: enrollments.length,
        completedCourses: enrollments.filter((e) => e.status === 'completed').length,
        averageCompletion: avgCompletion,
        certificatesCount: certificates.length,
      },
      enrollments,
      progressList,
      quizAttempts,
      upcomingAssignments,
      recentActivity,
    },
  });
});

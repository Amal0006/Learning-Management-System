import { Enrollment } from '../models/Enrollment.js';
import { Course } from '../models/Course.js';
import { Lesson } from '../models/Lesson.js';
import { Progress } from '../models/Progress.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { assertCourseAccess } from './courseController.js';

const performEnrollment = async (studentId, courseId) => {
  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, 'Course not found');
  if (course.status !== 'published') {
    throw new ApiError(400, 'Cannot enroll in an unpublished course');
  }

  const existing = await Enrollment.findOne({ student: studentId, course: courseId });
  if (existing && existing.status !== 'dropped') {
    throw new ApiError(409, 'Student is already enrolled in this course');
  }

  let enrollment;
  if (existing && existing.status === 'dropped') {
    existing.status = 'active';
    existing.enrolledAt = new Date();
    enrollment = await existing.save();
  } else {
    enrollment = await Enrollment.create({ student: studentId, course: courseId });
  }

  const totalLessons = await Lesson.countDocuments({ course: courseId });
  await Progress.findOneAndUpdate(
    { student: studentId, course: courseId },
    {
      $setOnInsert: {
        student: studentId,
        course: courseId,
        completedLessons: [],
        completionPercentage: 0,
      },
      $set: { totalLessons, lastAccessedAt: new Date() },
      $push: {
        activityHistory: {
          action: 'course_enrolled',
          entityId: course._id,
          entityTitle: course.title,
        },
      },
    },
    { upsert: true, new: true }
  );

  const activeCount = await Enrollment.countDocuments({
    course: courseId,
    status: { $in: ['active', 'completed'] },
  });
  course.enrollmentCount = activeCount;
  await course.save();

  await Notification.create({
    recipient: studentId,
    type: 'course',
    title: 'Course Enrollment Confirmed',
    message: `You are now enrolled in "${course.title}".`,
    link: `/courses/${course._id}`,
  });

  return enrollment;
};

export const enrollInCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.body;
  if (!courseId) throw new ApiError(400, 'courseId is required');

  const enrollment = await performEnrollment(req.user._id, courseId);
  res.status(201).json({
    success: true,
    message: 'Enrolled successfully',
    data: { enrollment },
  });
});

export const adminEnrollStudent = asyncHandler(async (req, res) => {
  const { studentId, courseId } = req.body;
  if (!studentId || !courseId) {
    throw new ApiError(400, 'studentId and courseId are required');
  }

  const student = await User.findOne({ _id: studentId, role: 'student' });
  if (!student) throw new ApiError(404, 'Student not found');

  const enrollment = await performEnrollment(studentId, courseId);
  res.status(201).json({
    success: true,
    message: 'Student enrolled by administrator',
    data: { enrollment },
  });
});

export const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({
    student: req.user._id,
    status: { $in: ['active', 'completed'] },
  })
    .populate({
      path: 'course',
      populate: [
        { path: 'category', select: 'name slug' },
        { path: 'instructor', select: 'name email' },
      ],
    })
    .sort({ enrolledAt: -1 })
    .lean();

  const progressList = await Progress.find({ student: req.user._id }).lean();
  const progressMap = new Map(progressList.map((p) => [p.course.toString(), p]));

  const enriched = enrollments
    .filter((e) => e.course)
    .map((e) => ({
      ...e,
      progress: progressMap.get(e.course._id.toString()) || {
        completionPercentage: 0,
        completedLessons: [],
        totalLessons: 0,
      },
    }));

  res.status(200).json({
    success: true,
    data: { enrollments: enriched },
  });
});

export const getCourseEnrollments = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.courseId, req.user);

  const enrollments = await Enrollment.find({
    course: course._id,
    status: { $in: ['active', 'completed'] },
  })
    .populate('student', 'name email avatar status')
    .sort({ enrolledAt: -1 })
    .lean();

  const progressList = await Progress.find({ course: course._id }).lean();
  const progressMap = new Map(progressList.map((p) => [p.student.toString(), p]));

  const enriched = enrollments.map((e) => ({
    ...e,
    progress: progressMap.get(e.student?._id?.toString()) || { completionPercentage: 0 },
  }));

  res.status(200).json({
    success: true,
    data: { enrollments: enriched },
  });
});

export const removeEnrollment = asyncHandler(async (req, res) => {
  const enrollment = await Enrollment.findById(req.params.id);
  if (!enrollment) throw new ApiError(404, 'Enrollment not found');

  const isAdmin = req.user.role === 'admin';
  const isSelf = enrollment.student.toString() === req.user._id.toString();
  if (!isAdmin && !isSelf) {
    throw new ApiError(403, 'Not authorized to remove this enrollment');
  }

  enrollment.status = 'dropped';
  await enrollment.save();

  const activeCount = await Enrollment.countDocuments({
    course: enrollment.course,
    status: { $in: ['active', 'completed'] },
  });
  await Course.findByIdAndUpdate(enrollment.course, { enrollmentCount: activeCount });

  res.status(200).json({
    success: true,
    message: 'Enrollment removed',
  });
});

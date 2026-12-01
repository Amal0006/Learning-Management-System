import { Announcement } from '../models/Announcement.js';
import { Notification } from '../models/Notification.js';
import { Discussion } from '../models/Discussion.js';
import { Review } from '../models/Review.js';
import { Enrollment } from '../models/Enrollment.js';
import { Course } from '../models/Course.js';
import { Assignment } from '../models/Assignment.js';
import { Quiz } from '../models/Quiz.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { assertCourseAccess } from './courseController.js';

// Announcements
export const listAnnouncements = asyncHandler(async (req, res) => {
  const { courseId } = req.query;
  const query = {};
  if (courseId) {
    query.course = courseId;
  } else {
    query.$or = [
      { scope: 'platform', targetRole: { $in: ['all', req.user.role] } },
    ];
    if (req.user.role === 'student') {
      const enrolledIds = await Enrollment.find({
        student: req.user._id,
        status: { $in: ['active', 'completed'] },
      }).distinct('course');
      query.$or.push({ scope: 'course', course: { $in: enrolledIds } });
    } else if (req.user.role === 'instructor') {
      const ownIds = await Course.find({ instructor: req.user._id }).distinct('_id');
      query.$or.push({ scope: 'course', course: { $in: ownIds } });
    } else if (req.user.role === 'admin') {
      delete query.$or;
    }
  }

  const announcements = await Announcement.find(query)
    .populate('author', 'name role')
    .populate('course', 'title')
    .sort({ isPinned: -1, createdAt: -1 })
    .limit(50)
    .lean();

  res.status(200).json({ success: true, data: { announcements } });
});

export const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, content, scope = 'platform', courseId = null, targetRole = 'all', isPinned = false } = req.body;
  if (!title?.trim() || !content?.trim()) {
    throw new ApiError(400, 'Title and content are required');
  }

  if (scope === 'platform' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only administrators can post platform-wide announcements');
  }

  if (scope === 'course') {
    if (!courseId) throw new ApiError(400, 'courseId is required for course announcements');
    await assertCourseAccess(courseId, req.user);
  }

  const announcement = await Announcement.create({
    title: title.trim(),
    content,
    author: req.user._id,
    scope,
    course: scope === 'course' ? courseId : null,
    targetRole,
    isPinned,
  });

  if (scope === 'course' && courseId) {
    const enrolledStudents = await Enrollment.find({
      course: courseId,
      status: { $in: ['active', 'completed'] },
    }).distinct('student');

    if (enrolledStudents.length > 0) {
      await Notification.insertMany(
        enrolledStudents.map((studentId) => ({
          recipient: studentId,
          type: 'announcement',
          title: `Course Announcement: ${title.trim()}`,
          message: content.slice(0, 140),
          link: `/courses/${courseId}`,
        }))
      );
    }
  }

  res.status(201).json({ success: true, data: { announcement } });
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const ann = await Announcement.findById(req.params.id);
  if (!ann) throw new ApiError(404, 'Announcement not found');

  if (req.user.role !== 'admin' && ann.author.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to delete this announcement');
  }

  await Announcement.findByIdAndDelete(ann._id);
  res.status(200).json({ success: true, message: 'Announcement deleted' });
});

// Notifications
export const listMyNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  res.status(200).json({ success: true, data: { notifications, unreadCount } });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true, readAt: new Date() }
  );
  res.status(200).json({ success: true });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { isRead: true, readAt: new Date() }
  );
  res.status(200).json({ success: true });
});

// Discussions
const assertCourseMember = async (courseId, user) => {
  if (user.role === 'admin') return;
  const course = await Course.findById(courseId).lean();
  if (!course) throw new ApiError(404, 'Course not found');
  if (course.instructor.toString() === user._id.toString()) return;

  const enrolled = await Enrollment.exists({
    student: user._id,
    course: courseId,
    status: { $in: ['active', 'completed'] },
  });
  if (!enrolled) throw new ApiError(403, 'Enroll in this course to participate in discussions');
};

export const listDiscussions = asyncHandler(async (req, res) => {
  await assertCourseMember(req.params.courseId, req.user);
  const discussions = await Discussion.find({ course: req.params.courseId })
    .populate('author', 'name role')
    .populate('replies.author', 'name role')
    .sort({ isPinned: -1, createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { discussions } });
});

export const createDiscussion = asyncHandler(async (req, res) => {
  await assertCourseMember(req.params.courseId, req.user);
  const { title, content, lessonId = null } = req.body;
  if (!title?.trim() || !content?.trim()) {
    throw new ApiError(400, 'Title and content are required');
  }

  const discussion = await Discussion.create({
    course: req.params.courseId,
    lesson: lessonId || null,
    author: req.user._id,
    title: title.trim(),
    content,
  });

  const populated = await Discussion.findById(discussion._id).populate('author', 'name role');
  res.status(201).json({ success: true, data: { discussion: populated } });
});

export const replyToDiscussion = asyncHandler(async (req, res) => {
  const discussion = await Discussion.findById(req.params.id);
  if (!discussion) throw new ApiError(404, 'Discussion not found');
  if (discussion.isLocked) throw new ApiError(400, 'This discussion thread is locked');

  await assertCourseMember(discussion.course, req.user);
  if (!req.body.content?.trim()) throw new ApiError(400, 'Reply content is required');

  discussion.replies.push({ author: req.user._id, content: req.body.content.trim() });
  await discussion.save();

  const populated = await Discussion.findById(discussion._id)
    .populate('author', 'name role')
    .populate('replies.author', 'name role');

  res.status(201).json({ success: true, data: { discussion: populated } });
});

export const moderateDiscussion = asyncHandler(async (req, res) => {
  const discussion = await Discussion.findById(req.params.id);
  if (!discussion) throw new ApiError(404, 'Discussion not found');
  await assertCourseAccess(discussion.course, req.user);

  if (req.body.isPinned !== undefined) discussion.isPinned = Boolean(req.body.isPinned);
  if (req.body.isLocked !== undefined) discussion.isLocked = Boolean(req.body.isLocked);
  await discussion.save();

  res.status(200).json({ success: true, data: { discussion } });
});

export const toggleDiscussionLike = asyncHandler(async (req, res) => {
  const discussion = await Discussion.findById(req.params.id);
  if (!discussion) throw new ApiError(404, 'Discussion not found');
  await assertCourseMember(discussion.course, req.user);

  const userIdStr = req.user._id.toString();
  const alreadyLiked = (discussion.likes || []).some((id) => id.toString() === userIdStr);

  if (alreadyLiked) {
    discussion.likes = discussion.likes.filter((id) => id.toString() !== userIdStr);
  } else {
    discussion.likes.push(req.user._id);
  }

  await discussion.save();
  res.status(200).json({
    success: true,
    data: { liked: !alreadyLiked, likesCount: discussion.likes.length },
  });
});

// Reviews
export const listCourseReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ course: req.params.courseId })
    .populate('student', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { reviews } });
});

export const upsertCourseReview = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const enrolled = await Enrollment.exists({
    student: req.user._id,
    course: courseId,
    status: { $in: ['active', 'completed'] },
  });
  if (!enrolled) {
    throw new ApiError(403, 'Only enrolled students can review this course');
  }

  const rating = Number(req.body.rating);
  if (!rating || rating < 1 || rating > 5) {
    throw new ApiError(400, 'Rating must be between 1 and 5');
  }

  const review = await Review.findOneAndUpdate(
    { course: courseId, student: req.user._id },
    { rating, comment: req.body.comment || '' },
    { upsert: true, new: true, runValidators: true }
  );

  const stats = await Review.aggregate([
    { $match: { course: review.course } },
    { $group: { _id: '$course', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (stats.length > 0) {
    await Course.findByIdAndUpdate(courseId, {
      averageRating: Math.round(stats[0].avg * 10) / 10,
      reviewCount: stats[0].count,
    });
  }

  res.status(200).json({ success: true, data: { review } });
});

// Academic Calendar
export const getAcademicCalendar = asyncHandler(async (req, res) => {
  let courseIds = [];
  if (req.user.role === 'student') {
    courseIds = await Enrollment.find({
      student: req.user._id,
      status: { $in: ['active', 'completed'] },
    }).distinct('course');
  } else if (req.user.role === 'instructor') {
    courseIds = await Course.find({ instructor: req.user._id }).distinct('_id');
  } else {
    courseIds = await Course.find().distinct('_id');
  }

  const [assignments, quizzes] = await Promise.all([
    Assignment.find({ course: { $in: courseIds }, isPublished: true })
      .populate('course', 'title')
      .select('title dueDate course maxMarks')
      .lean(),
    Quiz.find({
      course: { $in: courseIds },
      isPublished: true,
      $or: [{ scheduledAt: { $ne: null } }, { dueAt: { $ne: null } }],
    })
      .populate('course', 'title')
      .select('title scheduledAt dueAt course durationMinutes')
      .lean(),
  ]);

  const events = [
    ...assignments.map((a) => ({
      id: a._id,
      type: 'assignment',
      title: a.title,
      courseTitle: a.course?.title || '',
      courseId: a.course?._id,
      date: a.dueDate,
      meta: `${a.maxMarks} marks`,
    })),
    ...quizzes.map((q) => ({
      id: q._id,
      type: 'quiz',
      title: q.title,
      courseTitle: q.course?.title || '',
      courseId: q.course?._id,
      date: q.dueAt || q.scheduledAt,
      meta: `${q.durationMinutes} min`,
    })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  res.status(200).json({ success: true, data: { events } });
});

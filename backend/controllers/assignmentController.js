import { Assignment } from '../models/Assignment.js';
import { Submission } from '../models/Submission.js';
import { Enrollment } from '../models/Enrollment.js';
import { Progress } from '../models/Progress.js';
import { Notification } from '../models/Notification.js';
import { Course } from '../models/Course.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { assertCourseAccess } from './courseController.js';
import { uploadBufferToCloudinary } from '../services/uploadService.js';

export const createAssignment = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.courseId, req.user);
  const { title, description, instructions = '', maxMarks = 100, dueDate, moduleId = null, isPublished = true } = req.body;

  if (!title?.trim() || !description?.trim() || !dueDate) {
    throw new ApiError(400, 'Title, description, and dueDate are required');
  }

  const attachments = [];
  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: `athenaeum-lms/assignments/${course._id}`,
      resourceType: 'auto',
    });
    attachments.push({
      fileName: req.file.originalname,
      fileUrl: uploaded.url,
      publicId: uploaded.publicId,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
    });
  }

  const assignment = await Assignment.create({
    course: course._id,
    module: moduleId || null,
    createdBy: req.user._id,
    title: title.trim(),
    description,
    instructions,
    maxMarks,
    dueDate: new Date(dueDate),
    attachments,
    isPublished: isPublished === 'false' ? false : Boolean(isPublished),
  });

  res.status(201).json({ success: true, data: { assignment } });
});

export const listCourseAssignments = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const course = await Course.findById(courseId).lean();
  if (!course) throw new ApiError(404, 'Course not found');

  const isAdmin = req.user.role === 'admin';
  const isOwner = course.instructor.toString() === req.user._id.toString();

  if (!isAdmin && !isOwner) {
    const enrolled = await Enrollment.exists({
      student: req.user._id,
      course: courseId,
      status: { $in: ['active', 'completed'] },
    });
    if (!enrolled) throw new ApiError(403, 'Enroll in this course to view assignments');
  }

  const query = { course: courseId };
  if (!isAdmin && !isOwner) query.isPublished = true;

  const assignments = await Assignment.find(query).sort({ dueDate: 1 }).lean();

  if (req.user.role === 'student') {
    const submissions = await Submission.find({ course: courseId, student: req.user._id }).lean();
    const subMap = new Map(submissions.map((s) => [s.assignment.toString(), s]));
    const enriched = assignments.map((a) => ({
      ...a,
      mySubmission: subMap.get(a._id.toString()) || { status: 'pending' },
    }));
    return res.status(200).json({ success: true, data: { assignments: enriched } });
  }

  res.status(200).json({ success: true, data: { assignments } });
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, 'Assignment not found');
  await assertCourseAccess(assignment.course, req.user);

  const allowed = ['title', 'description', 'instructions', 'maxMarks', 'dueDate', 'isPublished'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) assignment[key] = req.body[key];
  }
  await assignment.save();

  res.status(200).json({ success: true, data: { assignment } });
});

export const deleteAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, 'Assignment not found');
  await assertCourseAccess(assignment.course, req.user);

  await Promise.all([
    Submission.deleteMany({ assignment: assignment._id }),
    Assignment.findByIdAndDelete(assignment._id),
  ]);

  res.status(200).json({ success: true, message: 'Assignment deleted' });
});

export const submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment || !assignment.isPublished) {
    throw new ApiError(404, 'Published assignment not found');
  }

  const enrolled = await Enrollment.exists({
    student: req.user._id,
    course: assignment.course,
    status: { $in: ['active', 'completed'] },
  });
  if (!enrolled) {
    throw new ApiError(403, 'You must be enrolled in this course to submit');
  }

  const { textContent = '' } = req.body;
  const attachments = [];

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: `athenaeum-lms/submissions/${assignment._id}`,
      resourceType: 'auto',
    });
    attachments.push({
      fileName: req.file.originalname,
      fileUrl: uploaded.url,
      publicId: uploaded.publicId,
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
    });
  }

  if (!textContent.trim() && attachments.length === 0) {
    throw new ApiError(400, 'Please provide text content or a file attachment');
  }

  const now = new Date();
  const isLate = now > assignment.dueDate;
  const status = isLate ? 'late' : 'submitted';

  const existing = await Submission.findOne({ assignment: assignment._id, student: req.user._id });
  let submission;
  if (existing) {
    if (existing.status === 'graded') {
      throw new ApiError(400, 'This assignment has already been graded');
    }
    existing.textContent = textContent;
    if (attachments.length > 0) existing.attachments = attachments;
    existing.submittedAt = now;
    existing.isLate = isLate;
    existing.status = status;
    submission = await existing.save();
  } else {
    submission = await Submission.create({
      assignment: assignment._id,
      course: assignment.course,
      student: req.user._id,
      textContent,
      attachments,
      submittedAt: now,
      isLate,
      status,
    });
  }

  await Progress.findOneAndUpdate(
    { student: req.user._id, course: assignment.course },
    {
      $set: { lastAccessedAt: now },
      $push: {
        activityHistory: {
          action: 'assignment_submitted',
          entityId: assignment._id,
          entityTitle: assignment.title,
        },
      },
    }
  );

  const course = await Course.findById(assignment.course).select('instructor title').lean();
  if (course) {
    await Notification.create({
      recipient: course.instructor,
      type: 'assignment',
      title: 'New Assignment Submission',
      message: `${req.user.name} submitted "${assignment.title}" (${status}).`,
      link: `/instructor/grading`,
    });
  }

  res.status(201).json({
    success: true,
    message: isLate ? 'Assignment submitted (marked as late)' : 'Assignment submitted successfully',
    data: { submission },
  });
});

export const listAssignmentSubmissions = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw new ApiError(404, 'Assignment not found');
  await assertCourseAccess(assignment.course, req.user);

  const submissions = await Submission.find({ assignment: assignment._id })
    .populate('student', 'name email avatar')
    .populate('gradedBy', 'name')
    .sort({ submittedAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { assignment, submissions } });
});

export const gradeSubmission = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.id);
  if (!submission) throw new ApiError(404, 'Submission not found');
  await assertCourseAccess(submission.course, req.user);

  const assignment = await Assignment.findById(submission.assignment).lean();
  const marks = Number(req.body.marksObtained);
  if (Number.isNaN(marks) || marks < 0 || marks > (assignment?.maxMarks || 100)) {
    throw new ApiError(400, `Marks must be between 0 and ${assignment?.maxMarks || 100}`);
  }

  submission.marksObtained = marks;
  submission.feedback = req.body.feedback || '';
  submission.status = 'graded';
  submission.gradedBy = req.user._id;
  submission.gradedAt = new Date();
  await submission.save();

  await Notification.create({
    recipient: submission.student,
    type: 'grade',
    title: `Assignment Graded: ${assignment?.title || 'Assignment'}`,
    message: `You received ${marks}/${assignment?.maxMarks || 100}.`,
    link: `/courses/${submission.course}`,
  });

  res.status(200).json({
    success: true,
    message: 'Submission graded successfully',
    data: { submission },
  });
});

export const getInstructorPendingSubmissions = asyncHandler(async (req, res) => {
  const courseQuery = req.user.role === 'admin' ? {} : { instructor: req.user._id };
  const courseIds = await Course.find(courseQuery).distinct('_id');

  const submissions = await Submission.find({
    course: { $in: courseIds },
    status: { $in: ['submitted', 'late'] },
  })
    .populate('student', 'name email')
    .populate('assignment', 'title maxMarks dueDate')
    .populate('course', 'title')
    .sort({ submittedAt: 1 })
    .limit(50)
    .lean();

  res.status(200).json({ success: true, data: { submissions } });
});

import crypto from 'crypto';
import PDFDocument from 'pdfkit';
import { Progress } from '../models/Progress.js';
import { Lesson } from '../models/Lesson.js';
import { Enrollment } from '../models/Enrollment.js';
import { Course } from '../models/Course.js';
import { Certificate } from '../models/Certificate.js';
import { Quiz } from '../models/Quiz.js';
import { QuizAttempt } from '../models/QuizAttempt.js';
import { Notification } from '../models/Notification.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

const checkAndIssueCertificate = async (student, courseId, progressDoc) => {
  const course = await Course.findById(courseId).populate('instructor', 'name').lean();
  if (!course || !course.certificateEnabled) return null;
  if (progressDoc.completionPercentage < 100) return null;

  // Ensure all published quizzes with passing requirements have at least one passing attempt
  const publishedQuizzes = await Quiz.find({ course: courseId, isPublished: true }).select('_id').lean();
  for (const quiz of publishedQuizzes) {
    const passed = await QuizAttempt.exists({
      quiz: quiz._id,
      student: student._id,
      passed: true,
    });
    if (!passed) return null;
  }

  await Enrollment.findOneAndUpdate(
    { student: student._id, course: courseId },
    { status: 'completed', completedAt: new Date() }
  );

  const existingCert = await Certificate.findOne({ student: student._id, course: courseId });
  if (existingCert) return existingCert;

  const certificateId = `ATH-${crypto.randomBytes(4).toString('hex').toUpperCase()}-${Date.now().toString().slice(-4)}`;
  const cert = await Certificate.create({
    certificateId,
    student: student._id,
    course: courseId,
    studentName: student.name,
    courseName: course.title,
    instructorName: course.instructor?.name || 'Athenaeum Faculty',
    completionDate: new Date(),
  });

  await Progress.findByIdAndUpdate(progressDoc._id, {
    $push: {
      activityHistory: {
        action: 'certificate_earned',
        entityId: cert._id,
        entityTitle: course.title,
      },
    },
  });

  await Notification.create({
    recipient: student._id,
    type: 'certificate',
    title: 'Certificate Earned',
    message: `Congratulations! You earned your certificate for "${course.title}".`,
    link: `/student/certificates`,
  });

  return cert;
};

export const toggleLessonCompletion = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.lessonId).lean();
  if (!lesson) throw new ApiError(404, 'Lesson not found');

  const enrolled = await Enrollment.exists({
    student: req.user._id,
    course: lesson.course,
    status: { $in: ['active', 'completed'] },
  });
  if (!enrolled) {
    throw new ApiError(403, 'You must be enrolled in this course');
  }

  const totalLessons = await Lesson.countDocuments({ course: lesson.course });
  let progress = await Progress.findOne({ student: req.user._id, course: lesson.course });

  if (!progress) {
    progress = new Progress({
      student: req.user._id,
      course: lesson.course,
      completedLessons: [],
      totalLessons,
    });
  }

  const lessonIdStr = lesson._id.toString();
  const alreadyCompleted = progress.completedLessons.some((id) => id.toString() === lessonIdStr);

  if (alreadyCompleted) {
    progress.completedLessons = progress.completedLessons.filter((id) => id.toString() !== lessonIdStr);
  } else {
    progress.completedLessons.push(lesson._id);
    progress.activityHistory.push({
      action: 'lesson_completed',
      entityId: lesson._id,
      entityTitle: lesson.title,
    });
  }

  progress.totalLessons = totalLessons;
  progress.completionPercentage =
    totalLessons > 0 ? Math.min(100, Math.round((progress.completedLessons.length / totalLessons) * 100)) : 0;
  progress.lastAccessedLesson = lesson._id;
  progress.lastAccessedAt = new Date();

  await progress.save();

  let certificate = null;
  if (progress.completionPercentage === 100) {
    certificate = await checkAndIssueCertificate(req.user, lesson.course, progress);
  }

  res.status(200).json({
    success: true,
    data: {
      progress,
      certificateIssued: Boolean(certificate),
      certificate,
    },
  });
});

export const getCourseProgress = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const progress = await Progress.findOne({ student: req.user._id, course: courseId }).lean();

  res.status(200).json({
    success: true,
    data: {
      progress: progress || {
        completedLessons: [],
        totalLessons: 0,
        completionPercentage: 0,
        activityHistory: [],
      },
    },
  });
});

export const getMyCertificates = asyncHandler(async (req, res) => {
  const certificates = await Certificate.find({ student: req.user._id })
    .populate('course', 'title slug thumbnail')
    .sort({ issuedAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { certificates } });
});

export const claimCertificate = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const progress = await Progress.findOne({ student: req.user._id, course: courseId });
  if (!progress || progress.completionPercentage < 100) {
    throw new ApiError(400, 'Complete 100% of course lessons before claiming a certificate');
  }

  const cert = await checkAndIssueCertificate(req.user, courseId, progress);
  if (!cert) {
    throw new ApiError(400, 'Complete all required published quizzes with a passing score to earn this certificate');
  }

  res.status(200).json({ success: true, data: { certificate: cert } });
});

export const verifyCertificate = asyncHandler(async (req, res) => {
  const cert = await Certificate.findOne({ certificateId: req.params.certificateId })
    .populate('course', 'title difficulty durationHours')
    .lean();

  if (!cert) {
    throw new ApiError(404, 'Certificate not found or invalid ID');
  }

  res.status(200).json({ success: true, data: { valid: true, certificate: cert } });
});

export const downloadCertificatePdf = asyncHandler(async (req, res) => {
  const cert = await Certificate.findOne({ certificateId: req.params.certificateId }).lean();
  if (!cert) throw new ApiError(404, 'Certificate not found');

  if (req.user.role !== 'admin' && cert.student.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Access denied');
  }

  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 50 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="Certificate-${cert.certificateId}.pdf"`);
  doc.pipe(res);

  // Academic Luxury Certificate Layout
  doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FAF8F4');
  doc.rect(28, 28, doc.page.width - 56, doc.page.height - 56).lineWidth(2).stroke('#0F1E36');
  doc.rect(36, 36, doc.page.width - 72, doc.page.height - 72).lineWidth(0.75).stroke('#1D4ED8');

  doc.fillColor('#1D4ED8').fontSize(13).text('ATHENAEUM LEARNING MANAGEMENT SYSTEM', 0, 80, { align: 'center' });
  doc.moveDown(0.6);
  doc.fillColor('#0F1E36').fontSize(36).text('Certificate of Completion', { align: 'center' });

  doc.moveDown(1.2);
  doc.fillColor('#5B6472').fontSize(14).text('This is to certify that', { align: 'center' });
  doc.moveDown(0.5);
  doc.fillColor('#0F1E36').fontSize(30).text(cert.studentName, { align: 'center' });

  doc.moveDown(0.8);
  doc.fillColor('#5B6472').fontSize(14).text('has successfully completed all academic requirements for the course', { align: 'center' });
  doc.moveDown(0.5);
  doc.fillColor('#1D4ED8').fontSize(22).text(cert.courseName, { align: 'center' });

  doc.moveDown(1.8);
  doc.fillColor('#0F1E36').fontSize(12).text(`Instructor: ${cert.instructorName}`, 90, 430);
  doc.text(`Completed: ${new Date(cert.completionDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 90, 450);

  doc.fillColor('#5B6472').fontSize(11).text(`Certificate ID: ${cert.certificateId}`, 0, 440, { align: 'right', width: doc.page.width - 90 });

  doc.end();
});

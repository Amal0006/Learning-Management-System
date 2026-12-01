import { CourseModule } from '../models/CourseModule.js';
import { Lesson } from '../models/Lesson.js';
import { LearningMaterial } from '../models/LearningMaterial.js';
import { Enrollment } from '../models/Enrollment.js';
import { Course } from '../models/Course.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { assertCourseAccess } from './courseController.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../services/uploadService.js';

// Modules
export const createModule = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.courseId, req.user);
  const { title, description = '', order } = req.body;
  if (!title?.trim()) throw new ApiError(400, 'Module title is required');

  const count = await CourseModule.countDocuments({ course: course._id });
  const mod = await CourseModule.create({
    course: course._id,
    title: title.trim(),
    description,
    order: order !== undefined ? order : count,
  });

  res.status(201).json({ success: true, data: { module: mod } });
});

export const updateModule = asyncHandler(async (req, res) => {
  const mod = await CourseModule.findById(req.params.id);
  if (!mod) throw new ApiError(404, 'Module not found');
  await assertCourseAccess(mod.course, req.user);

  if (req.body.title !== undefined) mod.title = req.body.title.trim();
  if (req.body.description !== undefined) mod.description = req.body.description;
  if (req.body.order !== undefined) mod.order = req.body.order;
  if (req.body.isPublished !== undefined) mod.isPublished = req.body.isPublished;

  await mod.save();
  res.status(200).json({ success: true, data: { module: mod } });
});

export const deleteModule = asyncHandler(async (req, res) => {
  const mod = await CourseModule.findById(req.params.id);
  if (!mod) throw new ApiError(404, 'Module not found');
  await assertCourseAccess(mod.course, req.user);

  await Promise.all([
    Lesson.deleteMany({ module: mod._id }),
    LearningMaterial.deleteMany({ module: mod._id }),
    CourseModule.findByIdAndDelete(mod._id),
  ]);

  res.status(200).json({ success: true, message: 'Module deleted' });
});

// Lessons
export const createLesson = asyncHandler(async (req, res) => {
  const mod = await CourseModule.findById(req.params.moduleId);
  if (!mod) throw new ApiError(404, 'Module not found');
  await assertCourseAccess(mod.course, req.user);

  const { title, content = '', videoUrl = '', durationMinutes = 10, order, isPreview = false } = req.body;
  if (!title?.trim()) throw new ApiError(400, 'Lesson title is required');

  const count = await Lesson.countDocuments({ module: mod._id });
  const lesson = await Lesson.create({
    course: mod.course,
    module: mod._id,
    title: title.trim(),
    content,
    videoUrl,
    durationMinutes,
    order: order !== undefined ? order : count,
    isPreview,
  });

  res.status(201).json({ success: true, data: { lesson } });
});

export const getLessonById = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id).lean();
  if (!lesson) throw new ApiError(404, 'Lesson not found');

  const course = await Course.findById(lesson.course).lean();
  const isAdmin = req.user?.role === 'admin';
  const isOwner = req.user && course?.instructor.toString() === req.user._id.toString();
  const isEnrolled = req.user
    ? Boolean(await Enrollment.exists({ student: req.user._id, course: lesson.course, status: { $in: ['active', 'completed'] } }))
    : false;

  if (!lesson.isPreview && !isAdmin && !isOwner && !isEnrolled) {
    throw new ApiError(403, 'Enroll in this course to access this lesson');
  }

  const materials = await LearningMaterial.find({ lesson: lesson._id }).lean();

  res.status(200).json({
    success: true,
    data: { lesson, materials },
  });
});

export const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw new ApiError(404, 'Lesson not found');
  await assertCourseAccess(lesson.course, req.user);

  const allowed = ['title', 'content', 'videoUrl', 'durationMinutes', 'order', 'isPreview', 'isPublished'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) lesson[key] = req.body[key];
  }

  await lesson.save();
  res.status(200).json({ success: true, data: { lesson } });
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) throw new ApiError(404, 'Lesson not found');
  await assertCourseAccess(lesson.course, req.user);

  await Promise.all([
    LearningMaterial.deleteMany({ lesson: lesson._id }),
    Lesson.findByIdAndDelete(lesson._id),
  ]);

  res.status(200).json({ success: true, message: 'Lesson deleted' });
});

// Learning Materials
export const listCourseMaterials = asyncHandler(async (req, res) => {
  const { courseId } = req.params;
  const course = await Course.findById(courseId).lean();
  if (!course) throw new ApiError(404, 'Course not found');

  const isAdmin = req.user.role === 'admin';
  const isOwner = course.instructor.toString() === req.user._id.toString();
  const isEnrolled = await Enrollment.exists({
    student: req.user._id,
    course: courseId,
    status: { $in: ['active', 'completed'] },
  });

  if (!isAdmin && !isOwner && !isEnrolled) {
    throw new ApiError(403, 'You must be enrolled to access course materials');
  }

  const materials = await LearningMaterial.find({ course: courseId })
    .populate('lesson', 'title')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({ success: true, data: { materials } });
});

export const createLearningMaterial = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.courseId, req.user);
  const { title, description = '', type = 'resource', moduleId = null, lessonId = null, externalUrl = '', isDownloadable = true } = req.body;

  if (!title?.trim()) throw new ApiError(400, 'Material title is required');

  let fileUrl = '';
  let publicId = '';
  let resourceType = 'auto';
  let fileName = '';
  let fileSize = 0;
  let mimeType = '';

  if (req.file) {
    const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
      folder: `athenaeum-lms/materials/${course._id}`,
      resourceType: 'auto',
    });
    fileUrl = uploaded.url;
    publicId = uploaded.publicId;
    resourceType = uploaded.resourceType;
    fileName = req.file.originalname;
    fileSize = req.file.size;
    mimeType = req.file.mimetype;
  } else if (!externalUrl) {
    throw new ApiError(400, 'Either a file upload or an external URL is required');
  }

  const material = await LearningMaterial.create({
    course: course._id,
    module: moduleId || null,
    lesson: lessonId || null,
    uploadedBy: req.user._id,
    title: title.trim(),
    description,
    type,
    fileUrl,
    publicId,
    resourceType,
    externalUrl,
    fileName,
    fileSize,
    mimeType,
    isDownloadable: isDownloadable === 'false' ? false : Boolean(isDownloadable),
  });

  res.status(201).json({ success: true, data: { material } });
});

export const deleteLearningMaterial = asyncHandler(async (req, res) => {
  const material = await LearningMaterial.findById(req.params.id);
  if (!material) throw new ApiError(404, 'Material not found');
  await assertCourseAccess(material.course, req.user);

  if (material.publicId) {
    await deleteFromCloudinary(material.publicId, material.resourceType || 'raw');
  }

  await LearningMaterial.findByIdAndDelete(material._id);
  res.status(200).json({ success: true, message: 'Material deleted' });
});

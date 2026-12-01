import crypto from 'crypto';
import { Course } from '../models/Course.js';
import { CourseModule } from '../models/CourseModule.js';
import { Lesson } from '../models/Lesson.js';
import { LearningMaterial } from '../models/LearningMaterial.js';
import { Enrollment } from '../models/Enrollment.js';
import { Category } from '../models/Category.js';
import { User } from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { uploadBufferToCloudinary, deleteFromCloudinary } from '../services/uploadService.js';

const buildUniqueSlug = async (title) => {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const exists = await Course.exists({ slug: base });
  if (!exists) return base;
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
};

export const assertCourseAccess = async (courseId, user) => {
  const course = await Course.findById(courseId);
  if (!course) {
    throw new ApiError(404, 'Course not found');
  }

  const isAdmin = user.role === 'admin';
  const isOwner = course.instructor.toString() === user._id.toString();

  if (!isAdmin && !isOwner) {
    throw new ApiError(403, 'You are not authorized to modify this course');
  }

  return course;
};

export const listCourses = asyncHandler(async (req, res) => {
  const { search, category, difficulty, instructor, status, page = 1, limit = 12 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));

  const query = {};

  if (req.user?.role === 'admin') {
    if (status && ['draft', 'published'].includes(status)) query.status = status;
  } else if (req.user?.role === 'instructor' && req.query.mine === 'true') {
    query.instructor = req.user._id;
    if (status && ['draft', 'published'].includes(status)) query.status = status;
  } else {
    query.status = 'published';
  }

  if (category) query.category = category;
  if (difficulty && ['beginner', 'intermediate', 'advanced'].includes(difficulty)) {
    query.difficulty = difficulty;
  }
  if (instructor) query.instructor = instructor;
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { subtitle: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const [courses, total] = await Promise.all([
    Course.find(query)
      .populate('category', 'name slug')
      .populate('instructor', 'name email avatar')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Course.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      courses,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
  });
});

export const getCourseById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const course = await Course.findById(id)
    .populate('category', 'name slug')
    .populate('instructor', 'name email bio avatar expertise department')
    .lean();

  if (!course) {
    throw new ApiError(404, 'Course not found');
  }

  const isAdmin = req.user?.role === 'admin';
  const isOwner = req.user && course.instructor._id.toString() === req.user._id.toString();

  if (course.status === 'draft' && !isAdmin && !isOwner) {
    throw new ApiError(403, 'This course is currently in draft mode');
  }

  let isEnrolled = false;
  if (req.user && req.user.role === 'student') {
    isEnrolled = Boolean(
      await Enrollment.exists({
        student: req.user._id,
        course: course._id,
        status: { $in: ['active', 'completed'] },
      })
    );
  }

  const canViewFullContent = isAdmin || isOwner || isEnrolled;

  const [modules, lessons] = await Promise.all([
    CourseModule.find({ course: course._id }).sort({ order: 1 }).lean(),
    Lesson.find({ course: course._id }).sort({ order: 1 }).lean(),
  ]);

  const lessonsByModule = new Map();
  for (const lesson of lessons) {
    const sanitizedLesson =
      canViewFullContent || lesson.isPreview
        ? lesson
        : {
            _id: lesson._id,
            title: lesson.title,
            module: lesson.module,
            durationMinutes: lesson.durationMinutes,
            order: lesson.order,
            isPreview: lesson.isPreview,
            locked: true,
          };

    const key = lesson.module.toString();
    if (!lessonsByModule.has(key)) lessonsByModule.set(key, []);
    lessonsByModule.get(key).push(sanitizedLesson);
  }

  const curriculum = modules.map((mod) => ({
    ...mod,
    lessons: lessonsByModule.get(mod._id.toString()) || [],
  }));

  res.status(200).json({
    success: true,
    data: {
      course,
      curriculum,
      isEnrolled,
      canViewFullContent,
    },
  });
});

export const createCourse = asyncHandler(async (req, res) => {
  const { category: categoryId, instructor: requestedInstructor } = req.body;

  const categoryExists = await Category.exists({ _id: categoryId });
  if (!categoryExists) {
    throw new ApiError(404, 'Selected category does not exist');
  }

  let instructorId = req.user._id;
  if (req.user.role === 'admin' && requestedInstructor) {
    const inst = await User.findOne({ _id: requestedInstructor, role: { $in: ['instructor', 'admin'] } });
    if (!inst) {
      throw new ApiError(400, 'Assigned instructor is invalid');
    }
    instructorId = inst._id;
  }

  const slug = await buildUniqueSlug(req.body.title);
  const status = req.body.status || 'draft';

  const course = await Course.create({
    ...req.body,
    slug,
    instructor: instructorId,
    status,
    publishedAt: status === 'published' ? new Date() : null,
  });

  const populated = await Course.findById(course._id)
    .populate('category', 'name slug')
    .populate('instructor', 'name email');

  res.status(201).json({
    success: true,
    message: 'Course created successfully',
    data: { course: populated },
  });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.id, req.user);

  if (req.body.category) {
    const categoryExists = await Category.exists({ _id: req.body.category });
    if (!categoryExists) throw new ApiError(404, 'Category not found');
  }

  if (req.body.instructor && req.user.role === 'admin') {
    const inst = await User.findOne({ _id: req.body.instructor, role: { $in: ['instructor', 'admin'] } });
    if (!inst) throw new ApiError(400, 'Invalid instructor');
  } else {
    delete req.body.instructor;
  }

  Object.assign(course, req.body);
  if (req.body.status === 'published' && !course.publishedAt) {
    course.publishedAt = new Date();
  }

  await course.save();
  const populated = await Course.findById(course._id)
    .populate('category', 'name slug')
    .populate('instructor', 'name email');

  res.status(200).json({
    success: true,
    message: 'Course updated successfully',
    data: { course: populated },
  });
});

export const togglePublishCourse = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.id, req.user);
  course.status = course.status === 'published' ? 'draft' : 'published';
  if (course.status === 'published' && !course.publishedAt) {
    course.publishedAt = new Date();
  }
  await course.save();

  res.status(200).json({
    success: true,
    message: `Course ${course.status === 'published' ? 'published' : 'unpublished'}`,
    data: { course },
  });
});

export const uploadCourseThumbnail = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.id, req.user);
  if (!req.file) {
    throw new ApiError(400, 'Thumbnail image file is required');
  }

  const uploaded = await uploadBufferToCloudinary(req.file.buffer, {
    folder: 'athenaeum-lms/thumbnails',
    resourceType: 'image',
  });

  if (course.thumbnail?.publicId) {
    await deleteFromCloudinary(course.thumbnail.publicId, 'image');
  }

  course.thumbnail = { url: uploaded.url, publicId: uploaded.publicId };
  await course.save();

  res.status(200).json({
    success: true,
    message: 'Course thumbnail updated',
    data: { thumbnail: course.thumbnail },
  });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await assertCourseAccess(req.params.id, req.user);

  if (course.thumbnail?.publicId) {
    await deleteFromCloudinary(course.thumbnail.publicId, 'image');
  }

  await Promise.all([
    CourseModule.deleteMany({ course: course._id }),
    Lesson.deleteMany({ course: course._id }),
    LearningMaterial.deleteMany({ course: course._id }),
    Enrollment.deleteMany({ course: course._id }),
    Course.findByIdAndDelete(course._id),
  ]);

  res.status(200).json({
    success: true,
    message: 'Course deleted successfully',
  });
});

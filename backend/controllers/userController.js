import { User } from '../models/User.js';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Progress } from '../models/Progress.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { role, status, search, page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

  const query = {};
  if (role && ['admin', 'instructor', 'student'].includes(role)) {
    query.role = role;
  }
  if (status && ['active', 'inactive', 'suspended'].includes(status)) {
    query.status = status;
  }
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(query)
      .select('-password -refreshTokens')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    User.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    },
  });
});

export const listInstructors = asyncHandler(async (_req, res) => {
  const instructors = await User.find({ role: 'instructor', status: 'active' })
    .select('name email bio avatar expertise department')
    .sort({ name: 1 })
    .lean();

  const courseCounts = await Course.aggregate([
    { $match: { status: 'published' } },
    { $group: { _id: '$instructor', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(courseCounts.map((c) => [c._id.toString(), c.count]));
  const enriched = instructors.map((inst) => ({
    ...inst,
    publishedCourses: countMap.get(inst._id.toString()) || 0,
  }));

  res.status(200).json({
    success: true,
    data: { instructors: enriched },
  });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, status = 'active', department = '', bio = '', expertise = [] } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'Email is already registered');
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    status,
    department,
    bio,
    expertise,
  });

  const safeUser = user.toObject();
  delete safeUser.password;
  delete safeUser.refreshTokens;

  res.status(201).json({
    success: true,
    message: `${role} account created successfully`,
    data: { user: safeUser },
  });
});

export const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isSelf = req.user._id.toString() === id;

  if (req.user.role !== 'admin' && !isSelf) {
    if (req.user.role === 'instructor') {
      const instructorCourses = await Course.find({ instructor: req.user._id }).distinct('_id');
      const enrolled = await Enrollment.exists({
        student: id,
        course: { $in: instructorCourses },
      });
      if (!enrolled) {
        throw new ApiError(403, 'You can only view students enrolled in your courses');
      }
    } else {
      throw new ApiError(403, 'Access denied');
    }
  }

  const user = await User.findById(id).select('-password -refreshTokens').lean();
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.status(200).json({
    success: true,
    data: { user },
  });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (id === req.user._id.toString() && req.body.status && req.body.status !== 'active') {
    throw new ApiError(400, 'You cannot deactivate or suspend your own admin account');
  }

  const allowed = ['name', 'role', 'status', 'department', 'bio', 'phone', 'expertise'];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      user[field] = req.body[field];
    }
  }

  await user.save();
  const safeUser = user.toObject();
  delete safeUser.password;
  delete safeUser.refreshTokens;

  res.status(200).json({
    success: true,
    message: 'User updated successfully',
    data: { user: safeUser },
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (id === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.role === 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin', status: 'active' });
    if (adminCount <= 1) {
      throw new ApiError(400, 'Cannot delete the last active administrator');
    }
  }

  await User.findByIdAndDelete(id);
  res.status(200).json({
    success: true,
    message: 'User deleted successfully',
  });
});

export const getUserActivity = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const isSelf = req.user._id.toString() === id;

  if (req.user.role !== 'admin' && !isSelf) {
    if (req.user.role === 'instructor') {
      const instructorCourses = await Course.find({ instructor: req.user._id }).distinct('_id');
      const enrolled = await Enrollment.exists({
        student: id,
        course: { $in: instructorCourses },
      });
      if (!enrolled) {
        throw new ApiError(403, 'Access denied');
      }
    } else {
      throw new ApiError(403, 'Access denied');
    }
  }

  const [enrollments, progressRecords] = await Promise.all([
    Enrollment.find({ student: id })
      .populate('course', 'title slug thumbnail difficulty')
      .sort({ enrolledAt: -1 })
      .lean(),
    Progress.find({ student: id })
      .populate('course', 'title')
      .sort({ lastAccessedAt: -1 })
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      enrollments,
      progress: progressRecords,
    },
  });
});

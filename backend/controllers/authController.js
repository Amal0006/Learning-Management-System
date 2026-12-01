import crypto from 'crypto';
import { User } from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  getRefreshCookieOptions,
} from '../utils/tokenUtils.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  avatar: user.avatar,
  bio: user.bio,
  phone: user.phone,
  department: user.department,
  expertise: user.expertise,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
});

const issueSessionTokens = async (user, res) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);
  const tokenHash = hashToken(refreshToken);

  const now = new Date();
  user.refreshTokens = (user.refreshTokens || [])
    .filter((rt) => rt.expiresAt > now)
    .slice(-4);

  user.refreshTokens.push({
    tokenHash,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  await user.save({ validateBeforeSave: false });
  res.cookie('refreshToken', refreshToken, getRefreshCookieOptions());
  return accessToken;
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'student',
    status: 'active',
  });

  const accessToken = await issueSessionTokens(user, res);

  res.status(201).json({
    success: true,
    message: 'Account registered successfully',
    data: {
      user: sanitizeUser(user),
      accessToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +refreshTokens');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.status !== 'active') {
    throw new ApiError(403, `Account is ${user.status}. Contact an administrator.`);
  }

  user.lastLoginAt = new Date();
  const accessToken = await issueSessionTokens(user, res);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: {
      user: sanitizeUser(user),
      accessToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch (_err) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const tokenHash = hashToken(token);
  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user) {
    throw new ApiError(401, 'User not found');
  }

  if (user.status !== 'active') {
    throw new ApiError(403, `Account is ${user.status}`);
  }

  const tokenIndex = (user.refreshTokens || []).findIndex(
    (rt) => rt.tokenHash === tokenHash && rt.expiresAt > new Date()
  );

  if (tokenIndex === -1) {
    // Possible token reuse: revoke all active refresh tokens
    user.refreshTokens = [];
    await user.save({ validateBeforeSave: false });
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      path: '/api/auth',
    });
    throw new ApiError(401, 'Refresh token revoked or reused');
  }

  // Rotate: remove used token and issue new pair
  user.refreshTokens.splice(tokenIndex, 1);
  const accessToken = await issueSessionTokens(user, res);

  res.status(200).json({
    success: true,
    data: {
      user: sanitizeUser(user),
      accessToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    const tokenHash = hashToken(token);
    await User.updateOne(
      { 'refreshTokens.tokenHash': tokenHash },
      { $pull: { refreshTokens: { tokenHash } } }
    );
  }

  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/api/auth',
  });
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: sanitizeUser(req.user) },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'bio', 'phone', 'department', 'expertise'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated',
    data: { user: sanitizeUser(user) },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password +refreshTokens');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.password = newPassword;
  user.refreshTokens = [];
  await user.save();

  const accessToken = await issueSessionTokens(user, res);
  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
    data: { accessToken },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If an account exists with that email, a password reset token has been generated.',
    });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = hashToken(rawToken);
  user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'If an account exists with that email, a password reset token has been generated.',
    ...(process.env.NODE_ENV !== 'production' ? { resetToken: rawToken } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  const tokenHash = hashToken(token);

  const user = await User.findOne({
    passwordResetToken: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).select('+password +passwordResetToken +passwordResetExpires +refreshTokens');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshTokens = [];
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password has been reset successfully. You can now log in.',
  });
});

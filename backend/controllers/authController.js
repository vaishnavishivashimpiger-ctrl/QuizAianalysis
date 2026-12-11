const User = require('../models/User');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { isValidEmail } = require('../utils/validators');
const { signAuthToken, createResetToken, hashResetToken } = require('../utils/tokenUtils');
const { env } = require('../config/env');

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  preferences: user.preferences,
  createdAt: user.createdAt,
});

const register = asyncHandler(async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;

  if (!name || String(name).trim().length < 2) {
    throw new ApiError(400, 'Full name must be at least 2 characters.');
  }
  if (!isValidEmail(email)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }
  if (!password || String(password).length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new ApiError(400, 'Password and confirm password do not match.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password: String(password),
  });

  const token = signAuthToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: sanitizeUser(user),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!isValidEmail(email) || !password) {
    throw new ApiError(400, 'Please provide a valid email and password.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(String(password));
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signAuthToken(user._id);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: sanitizeUser(user),
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, preferences } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (name !== undefined) {
    if (String(name).trim().length < 2) {
      throw new ApiError(400, 'Full name must be at least 2 characters.');
    }
    user.name = String(name).trim();
  }

  if (preferences && typeof preferences === 'object') {
    if (preferences.passingPercentage !== undefined) {
      const pct = Number(preferences.passingPercentage);
      if (Number.isNaN(pct) || pct < 10 || pct > 100) {
        throw new ApiError(400, 'Passing percentage must be between 10 and 100.');
      }
      user.preferences.passingPercentage = pct;
    }
    if (['Easy', 'Medium', 'Hard'].includes(preferences.defaultDifficulty)) {
      user.preferences.defaultDifficulty = preferences.defaultDifficulty;
    }
    if (preferences.dailyStudyGoalMinutes !== undefined) {
      const mins = Number(preferences.dailyStudyGoalMinutes);
      if (!Number.isNaN(mins) && mins >= 5 && mins <= 480) {
        user.preferences.dailyStudyGoalMinutes = mins;
      }
    }
    if (preferences.emailNotifications !== undefined) {
      user.preferences.emailNotifications = Boolean(preferences.emailNotifications);
    }
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(user),
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current password and new password are required.');
  }
  if (String(newPassword).length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters.');
  }
  if (confirmPassword !== undefined && newPassword !== confirmPassword) {
    throw new ApiError(400, 'New password and confirmation do not match.');
  }

  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.comparePassword(String(currentPassword));
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = String(newPassword);
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!isValidEmail(email)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  // Prevent account enumeration while still allowing functional local reset flow
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account exists for this email, password reset instructions have been prepared.',
    });
  }

  const { rawToken, hashedToken, expiresAt } = createResetToken();
  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = expiresAt;
  await user.save({ validateBeforeSave: false });

  const resetPath = `/reset-password?token=${rawToken}`;

  res.json({
    success: true,
    message: 'Password reset token generated. Use the reset link within 30 minutes.',
    ...(env.nodeEnv !== 'production' ? { resetToken: rawToken, resetPath } : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password, confirmPassword } = req.body;

  if (!token || !password) {
    throw new ApiError(400, 'Reset token and new password are required.');
  }
  if (String(password).length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters.');
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    throw new ApiError(400, 'Password and confirm password do not match.');
  }

  const hashedToken = hashResetToken(String(token).trim());
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token.');
  }

  user.password = String(password);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  const authToken = signAuthToken(user._id);

  res.json({
    success: true,
    message: 'Password reset successful. You are now logged in.',
    token: authToken,
    user: sanitizeUser(user),
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};

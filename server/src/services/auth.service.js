import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';

async function issueTokens(user) {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();
  return { accessToken, refreshToken };
}

export async function registerUser({ name, email, password }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError('Email is already registered', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  const tokens = await issueTokens(user);
  return { user: user.toSafeJSON(), ...tokens };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash +refreshTokenHash');
  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const tokens = await issueTokens(user);
  return { user: user.toSafeJSON(), ...tokens };
}

export async function rotateRefreshToken(incomingToken) {
  if (!incomingToken) {
    throw new AppError('Refresh token missing', 401, 'REFRESH_MISSING');
  }

  let payload;
  try {
    payload = verifyRefreshToken(incomingToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401, 'REFRESH_INVALID');
  }

  if (payload.type !== 'refresh' || !payload.sub) {
    throw new AppError('Invalid refresh token payload', 401, 'REFRESH_INVALID');
  }

  const user = await User.findById(payload.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash) {
    throw new AppError('Session revoked, please log in again', 401, 'SESSION_REVOKED');
  }

  const incomingHash = hashToken(incomingToken);
  if (incomingHash !== user.refreshTokenHash) {
    // Possible token reuse: revoke the stored session token
    user.refreshTokenHash = null;
    await user.save();
    throw new AppError('Refresh token invalidated', 401, 'TOKEN_REUSED');
  }

  const tokens = await issueTokens(user);
  return { user: user.toSafeJSON(), ...tokens };
}

export async function logoutUser(userId) {
  if (!userId) return;
  await User.findByIdAndUpdate(userId, { refreshTokenHash: null });
}

export async function getUserProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return user.toSafeJSON();
}

export async function updateUserPreferences(userId, updates) {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }
  return user.toSafeJSON();
}

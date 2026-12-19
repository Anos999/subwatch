import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  getUserProfile,
  loginUser,
  logoutUser,
  registerUser,
  rotateRefreshToken,
  updateUserPreferences,
} from '../services/auth.service.js';
import { getRefreshCookieOptions } from '../utils/jwt.js';

const REFRESH_COOKIE_NAME = 'subwatch_refresh';

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await registerUser(req.body);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.status(201).json({
    success: true,
    data: { user, accessToken },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await loginUser(req.body);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.status(200).json({
    success: true,
    data: { user, accessToken },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  const { user, accessToken, refreshToken } = await rotateRefreshToken(incomingToken);
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.status(200).json({
    success: true,
    data: { user, accessToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user?.id);
  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...getRefreshCookieOptions(),
    maxAge: 0,
  });
  res.status(204).send();
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await getUserProfile(req.user.id);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const user = await updateUserPreferences(req.user.id, req.body);
  res.status(200).json({
    success: true,
    data: { user },
  });
});

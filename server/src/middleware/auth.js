import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

export function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication token missing', 401, 'UNAUTHORIZED'));
  }

  try {
    const payload = verifyAccessToken(token);
    if (payload.type !== 'access' || !payload.sub) {
      return next(new AppError('Invalid token type', 401, 'INVALID_TOKEN'));
    }
    req.user = { id: payload.sub };
    return next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError' ? 'Access token expired' : 'Invalid access token';
    return next(new AppError(message, 401, 'TOKEN_EXPIRED_OR_INVALID'));
  }
}

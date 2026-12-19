import { Router } from 'express';
import {
  getMe,
  login,
  logout,
  refresh,
  register,
  updatePreferences,
} from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  loginSchema,
  registerSchema,
  updatePreferencesSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getMe);
router.patch('/preferences', requireAuth, validate(updatePreferencesSchema), updatePreferences);

export default router;

import { Hono } from 'hono';
import {
  signupController,
  loginController,
  logoutController,
  getMeController,
} from '../controllers/auth.controller.js';
import { authLimiter } from '../middleware/rate-limiter.middleware.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const authRoutes = new Hono();

authRoutes.post('/register', authLimiter, signupController);
authRoutes.post('/login', authLimiter, loginController);
authRoutes.post('/logout', logoutController);
authRoutes.get('/me', authMiddleware, getMeController);

export default authRoutes;

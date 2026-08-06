import { Hono } from 'hono';
import { createShareLinkController } from '../controllers/share.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
const shareRoutes = new Hono();
shareRoutes.post('/notes/:id/share', authMiddleware, createShareLinkController);
export default shareRoutes;

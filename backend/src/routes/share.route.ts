import { Hono } from 'hono';
import { createShareLinkController, getSharedNoteController, revokeShareLinkController, unlockSharedNoteController } from '../controllers/share.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';
import { unlockLimiter } from '../middleware/rate-limiter.middleware.js';

const shareRoutes = new Hono();

shareRoutes.post('/notes/:id/share', authMiddleware, createShareLinkController);
// Protected route (only creator can revoke)
shareRoutes.delete('/:token/revoke', authMiddleware, revokeShareLinkController);
// Public route (unauthenticated!)
shareRoutes.get('/:token', getSharedNoteController);
// Public unlock route (rate-limited against brute-force)
shareRoutes.post('/:token/unlock', unlockLimiter, unlockSharedNoteController);

export default shareRoutes;

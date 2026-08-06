import { Hono } from 'hono';
import { createNoteController, deleteNoteController, getSingleNoteController, getUserNotesController, updateNoteController } from '../controllers/note.controller.js';
import { authMiddleware } from '../middleware/auth.middleware.js';

const noteRoutes = new Hono();

noteRoutes.post('/create', authMiddleware, createNoteController);
noteRoutes.get('/all', authMiddleware, getUserNotesController);
noteRoutes.get('/:id', authMiddleware, getSingleNoteController);
noteRoutes.patch('/:id', authMiddleware, updateNoteController);
noteRoutes.delete('/:id', authMiddleware, deleteNoteController);



export default noteRoutes;

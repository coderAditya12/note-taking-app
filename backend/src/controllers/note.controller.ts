import { Context } from 'hono';
import { z } from 'zod';
import * as noteModel from '../models/note.model.js';

const createNoteSchema = z.object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    content: z.string().trim().min(1, 'Content is required').max(50000),
});

export const createNoteController = async (c: Context) => {
    try {
        const user = c.get('user'); // Attached by authMiddleware
        const body = await c.req.json();

        const validation = createNoteSchema.safeParse(body);
        if (!validation.success) {
            return c.json({ error: validation.error.issues[0].message }, 400);
        }

        const { title, content } = validation.data;

        const note = await noteModel.createNote({
            title,
            content,
            userId: user.userId,
        });

        return c.json({ message: 'Note created successfully', note }, 201);
    } catch (error: any) {
        console.error('Error in createNoteController:', error);
        return c.json({ error: 'Internal server error while creating note' }, 500);
    }
};

export const getUserNotesController = async (c: Context) => {
    try {
        const user = c.get('user');
        const limitQuery = c.req.query('limit');
        const cursor = c.req.query('cursor');

        // Parse and validate limit (between 1 and 50, default 10)
        const limit = limitQuery ? Math.min(Math.max(parseInt(limitQuery, 10) || 10, 1), 50) : 10;

        const rawNotes = await noteModel.findNotesByUserId(user.userId, limit, cursor);

        const hasMore = rawNotes.length > limit;
        const notes = hasMore ? rawNotes.slice(0, limit) : rawNotes;
        const nextCursor = hasMore && notes.length > 0 ? notes[notes.length - 1].id : null;

        return c.json({
            notes,
            nextCursor,
            hasMore,
        }, 200);
    } catch (error: any) {
        console.error('Error in getUserNotesController:', error);
        return c.json({ error: 'Internal server error while fetching notes' }, 500);
    }
};

export const getSingleNoteController = async (c: Context) => {
    try {
        const user = c.get('user');
        const id = c.req.param('id');

        if (!id) {
            return c.json({ error: 'Note ID is required' }, 400);
        }

        const note = await noteModel.findNoteById(id, user.userId);
        if (!note) {
            return c.json({ error: 'Note not found or unauthorized' }, 404);
        }

        return c.json({ note }, 200);
    } catch (error: any) {
        console.error('Error in getSingleNoteController:', error);
        return c.json({ error: 'Internal server error while fetching note' }, 500);
    }
};

const updateNoteSchema = z.object({
    title: z.string().trim().min(1, 'Title cannot be empty').max(200).optional(),
    content: z.string().trim().min(1, 'Content cannot be empty').max(50000).optional(),
});

export const updateNoteController = async (c: Context) => {
    try {
        const user = c.get('user');
        const id = c.req.param('id');
        const body = await c.req.json().catch(() => ({}));

        const validation = updateNoteSchema.safeParse(body);
        if (!validation.success) {
            return c.json({ error: validation.error.issues[0].message }, 400);
        }
        
        // Ensure at least one field (title or content) is provided to avoid unnecessary DB calls
        if (Object.keys(validation.data).length === 0) {
            return c.json({ error: 'Please provide title or content to update' }, 400);
        }

        const result = await noteModel.updateNoteById(id!, user.userId, validation.data);
        if (result.count === 0) {
            return c.json({ error: 'Note not found or unauthorized' }, 404);
        }

        return c.json({ message: 'Note updated successfully' }, 200);
    } catch (error: any) {
        console.error('Error in updateNoteController:', error);
        return c.json({ error: 'Internal server error while updating note' }, 500);
    }
};


export const deleteNoteController = async (c: Context) => {
    try {
        const user = c.get('user');
        const id = c.req.param('id');

        if (!id) {
            return c.json({ error: 'Note ID is required' }, 400);
        }

        const result = await noteModel.deleteNoteById(id, user.userId);
        if (result.count === 0) {
            return c.json({ error: 'Note not found or unauthorized' }, 404);
        }

        return c.json({ message: 'Note deleted successfully' }, 200);
    } catch (error: any) {
        console.error('Error in deleteNoteController:', error);
        return c.json({ error: 'Internal server error while deleting note' }, 500);
    }
};



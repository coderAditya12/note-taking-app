import { Context } from 'hono';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import * as shareModel from '../models/share.model.js';
import * as noteModel from '../models/note.model.js';
import { generateReadableKey } from '../utils/auth.utils.js';

const createShareSchema = z.object({
    shareType: z.enum(['ONE_TIME', 'TIME_BASED']),
    accessType: z.enum(['PUBLIC', 'PASSWORD']),
    expiresAt: z.string().datetime().optional().nullable(),
});

export const createShareLinkController = async (c: Context) => {
    try {
        const user = c.get('user');
        const noteId = c.req.param('id');
        const body = await c.req.json().catch(() => ({}));

        const validation = createShareSchema.safeParse(body);
        if (!validation.success) {
            return c.json({ error: validation.error.issues[0].message }, 400);
        }

        const { shareType, accessType, expiresAt } = validation.data;

        // Verify note exists & belongs to user
        const note = await noteModel.findNoteById(noteId!, user.userId);
        if (!note) {
            return c.json({ error: 'Note not found or unauthorized' }, 404);
        }

        if (shareType === 'TIME_BASED' && !expiresAt) {
            return c.json({ error: 'Expiration date is required for time-based share links' }, 400);
        }

        let plainAccessKey: string | null = null;
        let passwordHash: string | null = null;

        if (accessType === 'PASSWORD') {
            plainAccessKey = generateReadableKey();
            passwordHash = await bcrypt.hash(plainAccessKey, 10);
        }

        const parsedExpiresAt = expiresAt ? new Date(expiresAt) : null;
        if (parsedExpiresAt && parsedExpiresAt.getTime() <= Date.now()) {
            return c.json({ error: 'Expiration time must be in the future' }, 400);
        }

        const shareLink = await shareModel.createShareLink({
            noteId: noteId!,
            shareType,
            accessType,
            passwordHash,
            expiresAt: parsedExpiresAt,
        });

        return c.json(
            {
                message: 'Share link created successfully',
                shareLink: {
                    id: shareLink.id,
                    token: shareLink.token,
                    shareType: shareLink.shareType,
                    accessType: shareLink.accessType,
                    expiresAt: shareLink.expiresAt,
                    createdAt: shareLink.createdAt,
                },
                accessKey: plainAccessKey, // Shown ONLY ONCE in response!
            },
            201
        );
    } catch (error: any) {
        console.error('Error in createShareLinkController:', error);
        return c.json({ error: 'Internal server error while creating share link' }, 500);
    }
};

export const getSharedNoteController = async (c: Context) => {
    try {
        const token = c.req.param('token');

        if (!token) {
            return c.json({ error: 'Share token is required' }, 400);
        }

        const shareLink = await shareModel.findShareLinkByToken(token);

        if (!shareLink) {
            return c.json({ error: 'Share link not found or invalid' }, 404);
        }

        // 1. Check revocation
        if (shareLink.revokedAt) {
            return c.json({ error: 'This share link has been revoked by the owner' }, 410);
        }

        // 2. Check expiration for TIME_BASED links
        if (shareLink.expiresAt && shareLink.expiresAt.getTime() <= Date.now()) {
            return c.json({ error: 'This share link has expired' }, 410);
        }

        // 3. Check if password protected
        if (shareLink.accessType === 'PASSWORD') {
            return c.json(
                {
                    requiresPassword: true,
                    shareType: shareLink.shareType,
                    expiresAt: shareLink.expiresAt,
                    message: 'This note is password-protected. Please submit password to unlock.',
                },
                200
            );
        }

        // 4. Handle ONE_TIME links (atomic execution)
        if (shareLink.shareType === 'ONE_TIME') {
            const consumeResult = await shareModel.consumeOneTimeLink(token);
            if (consumeResult.count === 0) {
                return c.json({ error: 'This one-time share link has already been used' }, 410);
            }
        } else {
            // TIME_BASED: just increment view count
            await shareModel.incrementViewCount(token);
        }

        return c.json(
            {
                note: {
                    title: shareLink.note.title,
                    content: shareLink.note.content,
                    createdAt: shareLink.note.createdAt,
                },
                viewCount: shareLink.viewCount + 1,
            },
            200
        );
    } catch (error: any) {
        console.error('Error in getSharedNoteController:', error);
        return c.json({ error: 'Internal server error while fetching shared note' }, 500);
    }
};

const unlockSchema = z.object({
    password: z.string().min(1, 'Password is required'),
});

export const unlockSharedNoteController = async (c: Context) => {
    try {
        const token = c.req.param('token');
        const body = await c.req.json().catch(() => ({}));

        const validation = unlockSchema.safeParse(body);
        if (!validation.success) {
            return c.json({ error: validation.error.issues[0].message }, 400);
        }

        const { password } = validation.data;

        const shareLink = await shareModel.findShareLinkByToken(token!);
        if (!shareLink) {
            return c.json({ error: 'Share link not found or invalid' }, 404);
        }

        // 1. Check revocation
        if (shareLink.revokedAt) {
            return c.json({ error: 'This share link has been revoked by the owner' }, 410);
        }

        // 2. Check expiration
        if (shareLink.expiresAt && shareLink.expiresAt.getTime() <= Date.now()) {
            return c.json({ error: 'This share link has expired' }, 410);
        }

        // 3. Ensure link actually requires password
        if (shareLink.accessType !== 'PASSWORD' || !shareLink.passwordHash) {
            return c.json({ error: 'This share link is public and does not require a password' }, 400);
        }

        // 4. Verify password with bcrypt
        const isPasswordValid = await bcrypt.compare(password, shareLink.passwordHash);
        if (!isPasswordValid) {
            return c.json({ error: 'Invalid password key' }, 401);
        }

        // 5. Handle ONE_TIME vs TIME_BASED consumption
        if (shareLink.shareType === 'ONE_TIME') {
            const consumeResult = await shareModel.consumeOneTimeLink(token!);
            if (consumeResult.count === 0) {
                return c.json({ error: 'This one-time share link has already been used' }, 410);
            }
        } else {
            await shareModel.incrementViewCount(token!);
        }

        return c.json(
            {
                note: {
                    title: shareLink.note.title,
                    content: shareLink.note.content,
                    createdAt: shareLink.note.createdAt,
                },
                viewCount: shareLink.viewCount + 1,
            },
            200
        );
    } catch (error: any) {
        console.error('Error in unlockSharedNoteController:', error);
        return c.json({ error: 'Internal server error while unlocking note' }, 500);
    }
};

export const revokeShareLinkController = async (c: Context) => {
    try {
        const user = c.get('user');
        const token = c.req.param('token');

        if (!token) {
            return c.json({ error: 'Share token is required' }, 400);
        }

        const result = await shareModel.revokeShareLink(token, user.userId);

        if (result.count === 0) {
            return c.json({ error: 'Share link not found, already revoked, or unauthorized' }, 404);
        }

        return c.json({ message: 'Share link revoked successfully' }, 200);
    } catch (error: any) {
        console.error('Error in revokeShareLinkController:', error);
        return c.json({ error: 'Internal server error while revoking share link' }, 500);
    }
};


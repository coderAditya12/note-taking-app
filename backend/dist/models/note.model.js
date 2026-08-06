import { prisma } from '../db/prisma.js';
export const createNote = async (data) => {
    return prisma.note.create({
        data,
    });
};
export const findNotesByUserId = async (userId, limit = 10, cursor) => {
    const take = limit + 1; // Fetch 1 extra to determine hasMore
    return prisma.note.findMany({
        where: { userId },
        take,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: { createdAt: 'desc' },
        include: {
            shareLinks: {
                select: {
                    id: true,
                    token: true,
                    shareType: true,
                    accessType: true,
                    expiresAt: true,
                    revokedAt: true,
                    usedAt: true,
                    viewCount: true,
                    createdAt: true,
                },
            },
        },
    });
};
export const findNoteById = async (id, userId) => {
    return prisma.note.findFirst({
        where: { id, userId },
        include: {
            shareLinks: {
                orderBy: { createdAt: 'desc' },
            },
        },
    });
};
export const updateNoteById = async (id, userId, data) => {
    return prisma.note.updateMany({
        where: { id, userId },
        data,
    });
};
export const deleteNoteById = async (id, userId) => {
    return prisma.note.deleteMany({
        where: { id, userId },
    });
};

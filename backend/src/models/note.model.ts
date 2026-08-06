import { prisma } from '../db/prisma.js';

export const createNote = async (data: { title: string; content: string; userId: string }) => {
    return prisma.note.create({
        data,
    });
};

export const findNotesByUserId = async (
    userId: string,
    limit: number = 10,
    cursor?: string
) => {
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

export const findNoteById = async (id: string, userId: string) => {
    return prisma.note.findFirst({
        where: { id, userId },
        include: {
            shareLinks: {
                orderBy: { createdAt: 'desc' },
            },
        },
    });
};
export const updateNoteById = async (
    id: string,
    userId: string,
    data: { title?: string; content?: string }
) => {
    return prisma.note.updateMany({
        where: { id, userId },
        data,
    });
};


export const deleteNoteById = async (id: string, userId: string) => {
    return prisma.note.deleteMany({
        where: { id, userId },
    });
};



import { prisma } from '../db/prisma.js';
export const createShareLink = async (data) => {
    return prisma.shareLink.create({
        data,
    });
};
export const findShareLinkByToken = async (token) => {
    return prisma.shareLink.findUnique({
        where: { token },
        include: {
            note: {
                select: {
                    id: true,
                    title: true,
                    content: true,
                    createdAt: true,
                },
            },
        },
    });
};
// Atomic consume for ONE_TIME links (prevents race conditions)
export const consumeOneTimeLink = async (token) => {
    return prisma.shareLink.updateMany({
        where: {
            token,
            usedAt: null,
            revokedAt: null,
        },
        data: {
            usedAt: new Date(),
            viewCount: { increment: 1 },
        },
    });
};
// Increment view count for TIME_BASED links (with safety guards)
export const incrementViewCount = async (token) => {
    return prisma.shareLink.updateMany({
        where: {
            token,
            revokedAt: null,
            OR: [
                { expiresAt: null },
                { expiresAt: { gt: new Date() } }
            ]
        },
        data: {
            viewCount: { increment: 1 },
        },
    });
};
export const revokeShareLink = async (token, userId) => {
    return prisma.shareLink.updateMany({
        where: {
            token,
            note: {
                userId, // Ensures the user owns the note associated with this share link!
            },
            revokedAt: null, // Only revoke if not already revoked
        },
        data: {
            revokedAt: new Date(),
        },
    });
};

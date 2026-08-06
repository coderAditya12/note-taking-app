import { prisma } from '../db/prisma.js';

// Step 3 DB call: Check if user exists by email
export const findUserByEmail = async (email: string) => {
    return prisma.user.findUnique({
        where: { email },
    });
};

// Step 5 DB call: Create new user
export const createUser = async (data: { name: string; email: string; password: string }) => {
    return prisma.user.create({
        data,
        select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
        },
    });
};

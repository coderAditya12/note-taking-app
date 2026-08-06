// Helper script: creates an expired share link directly in the DB via Prisma
// Usage: node dist/test-helpers/create-expired-link.js <userId> <noteId>
import { prisma } from '../db/prisma.js';

const main = async () => {
    const [userId, noteId] = process.argv.slice(2);
    if (!userId || !noteId) {
        console.error('Usage: node create-expired-link.js <userId> <noteId>');
        process.exit(1);
    }

    // Create expired PUBLIC link
    const expiredPublic = await prisma.shareLink.create({
        data: {
            noteId,
            shareType: 'TIME_BASED',
            accessType: 'PUBLIC',
            expiresAt: new Date('2020-01-01T00:00:00.000Z'), // In the past!
        },
    });

    // Create expired PASSWORD link
    const expiredPassword = await prisma.shareLink.create({
        data: {
            noteId,
            shareType: 'TIME_BASED',
            accessType: 'PASSWORD',
            passwordHash: '$2a$10$dummy.hash.for.testing.only.xxxxxxxxxxxxxxxxxxxxxx', // bcrypt hash placeholder
            expiresAt: new Date('2020-01-01T00:00:00.000Z'),
        },
    });

    // Output tokens as JSON for the test script to consume
    console.log(JSON.stringify({
        expiredPublicToken: expiredPublic.token,
        expiredPasswordToken: expiredPassword.token,
    }));

    await prisma.$disconnect();
};

main().catch((e) => {
    console.error(e);
    process.exit(1);
});

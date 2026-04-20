const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    console.log('Start seeding ...');

    // Default Admin User
    const hashedPassword = await bcrypt.hash('password123', 12);

    await prisma.user.upsert({
        where: { email: 'chris@recyglo.com' },
        update: {},
        create: {
            email: 'chris@recyglo.com',
            passwordHash: hashedPassword,
        },
    });

    console.log('Seeding finished.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async() => {
        await prisma.$disconnect();
    });
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
    console.log('Start seeding ...');
    const hashedPassword = await bcrypt.hash('password123', 12);

    // 1. CREATE THE RECYGLO SUPER ADMIN (YOU)
    // This account gets access to the /admin dashboard
    await prisma.user.upsert({
        where: { email: 'admin@recyglo.com' },
        update: { role: 'SUPER_ADMIN' },
        create: {
            email: 'admin@recyglo.com',
            passwordHash: hashedPassword,
            emailVerifiedAt: new Date(),
            role: 'SUPER_ADMIN', // Gives admin powers
        },
    });

    // 2. CREATE A TEST COMPANY
    const testCompany = await prisma.company.create({
        data: {
            name: 'EcoCorp LLC',
            plan: 'standard'
        }
    });

    // 3. CREATE A REGULAR CLIENT USER
    // This account goes to the normal /app dashboard
    await prisma.user.upsert({
        where: { email: 'chris@recyglo.com' },
        update: {
            role: 'COMPANY_ADMIN',
            companyId: testCompany.id
        },
        create: {
            email: 'chris@recyglo.com',
            passwordHash: hashedPassword,
            emailVerifiedAt: new Date(),
            role: 'COMPANY_ADMIN',
            companyId: testCompany.id // Attach them to the company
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
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding ...');

  // --- Clear existing data to prevent conflicts ---
  await prisma.answer.deleteMany();
  await prisma.question.deleteMany();
  await prisma.standard.deleteMany();
  await prisma.esgMetric.deleteMany();
  await prisma.recipientResponse.deleteMany();
  await prisma.surveyRecipient.deleteMany();
  await prisma.surveyTopic.deleteMany();
  await prisma.survey.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.industry.deleteMany();
  await prisma.user.deleteMany();


  // --- Create User ---
  const hashedPassword = await bcrypt.hash('password123', 12);
  await prisma.user.create({
    data: {
      email: 'chris@recyglo.com',
      passwordHash: hashedPassword,
    },
  });

  // --- Create Standards ---
  const gri = await prisma.standard.create({ data: { name: 'GRI' } });
  const sasb = await prisma.standard.create({ data: { name: 'SASB' } });

  // --- Create Questions ---
  await prisma.question.createMany({
    data: [
      { text: 'Report the organization\'s legal name.', standardId: gri.id },
      { text: 'Report the nature of ownership and legal form.', standardId: gri.id },
      { text: 'Report the location of the headquarters.', standardId: gri.id },
      { text: 'Report the countries of operation.', standardId: gri.id },
      { text: 'Report the total number of employees.', standardId: sasb.id },
    ]
  });

  // --- Create Industries and Topics ---
  const industry1 = await prisma.industry.create({ data: { name: 'Technology' } });
  const industry2 = await prisma.industry.create({ data: { name: 'Healthcare' } });

  await prisma.topic.createMany({
    data: [
      { title: 'Data Privacy & Security', industryId: industry1.id, framework: 'gri', category: 'Social' },
      { title: 'AI Ethics', industryId: industry1.id, framework: 'sasb', category: 'Governance' },
      { title: 'Hardware Lifecycle Management', industryId: industry1.id, framework: 'gri', category: 'Environmental' },
      { title: 'Drug Affordability & Access', industryId: industry2.id, framework: 'sasb', category: 'Economic' },
      { title: 'Patient Data Security (HIPAA)', industryId: industry2.id, framework: 'gri', category: 'Social' },
      { title: 'Medical Waste Management', industryId: industry2.id, framework: 'sasb', category: 'Environmental' },
    ],
  });

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

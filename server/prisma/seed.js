const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding ...');

  // Create a default Admin User
  const hashedPassword = await bcrypt.hash('password123', 12);
  await prisma.user.create({
    data: {
      email: 'chris@recyglo.com',
      passwordHash: hashedPassword,
    },
  });

  // --- Create Industries ---
  const industry1 = await prisma.industry.create({ data: { name: 'Technology' } });
  const industry2 = await prisma.industry.create({ data: { name: 'Healthcare' } });
  const industry3 = await prisma.industry.create({ data: { name: 'Waste Management' } });
  const industry4 = await prisma.industry.create({ data: { name: 'Agricultural' } });
  const industry5 = await prisma.industry.create({ data: { name: 'Tires' } });
  const industry6 = await prisma.industry.create({ data: { name: 'Software and Services' } });
  const industry7 = await prisma.industry.create({ data: { name: 'Water and Utility' } });


  // --- Create Topics with framework and category information ---
  await prisma.topic.createMany({
    data: [
      // Technology Topics
      { title: 'Data Privacy & Security', industryId: industry1.id, framework: 'gri', category: 'Social' },
      { title: 'AI Ethics', industryId: industry1.id, framework: 'sasb', category: 'Governance' },
      { title: 'Hardware Lifecycle Management', industryId: industry1.id, framework: 'gri', category: 'Environmental' },
      
      // Healthcare Topics
      { title: 'Drug Affordability & Access', industryId: industry2.id, framework: 'sasb', category: 'Economic' },
      { title: 'Patient Data Security (HIPAA)', industryId: industry2.id, framework: 'gri', category: 'Social' },
      { title: 'Medical Waste Management', industryId: industry2.id, framework: 'sasb', category: 'Environmental' },
      
      // Waste Management Topics
      { title: 'Methane Emissions from Landfills', industryId: industry3.id, framework: 'gri', category: 'Environmental' },
      { title: 'Fleet Emissions & Efficiency', industryId: industry3.id, framework: 'sasb', category: 'Environmental' },
      { title: 'Employee Health & Safety', industryId: industry3.id, framework: 'gri', category: 'Labour' },
      
      // Agricultural Topics
      { title: 'Water Usage & Scarcity', industryId: industry4.id, framework: 'sasb', category: 'Environmental' },
      { title: 'Soil Health & Biodiversity', industryId: industry4.id, framework: 'gri', category: 'Environmental' },
      { title: 'Labor Practices & Fair Wages', industryId: industry4.id, framework: 'gri', category: 'Labour' },

      // Tires Topics
      { title: 'End-of-Life Tire Management', industryId: industry5.id, framework: 'sasb', category: 'Environmental' },
      { title: 'Energy Consumption in Manufacturing', industryId: industry5.id, framework: 'gri', category: 'Environmental' },
      { title: 'Supply Chain Material Sourcing', industryId: industry5.id, framework: 'sasb', category: 'Governance' },

      // Software and Services Topics
      { title: 'Data Center Energy Efficiency', industryId: industry6.id, framework: 'sasb', category: 'Environmental' },
      { title: 'Employee Wellbeing & Burnout', industryId: industry6.id, framework: 'gri', category: 'Social' },
      { title: 'Ethical AI & Algorithm Bias', industryId: industry6.id, framework: 'gri', category: 'Governance' },

      // Water and Utility Topics
      { title: 'Water Quality & Compliance', industryId: industry7.id, framework: 'sasb', category: 'Environmental' },
      { title: 'Infrastructure Resilience & Climate Risk', industryId: industry7.id, framework: 'gri', category: 'Governance' },
      { title: 'Customer Affordability', industryId: industry7.id, framework: 'sasb', category: 'Economic' },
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

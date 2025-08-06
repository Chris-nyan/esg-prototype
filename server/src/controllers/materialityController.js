const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Controller to get all industries
const getIndustries = async (req, res) => {
  try {
    const industries = await prisma.industry.findMany({
      orderBy: { name: 'asc' },
    });
    res.status(200).json(industries);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch industries' });
  }
};

// Controller to get topics based on multiple industries and a framework
const getTopics = async (req, res) => {
  const { industryIds, framework } = req.query;

  if (!industryIds) {
    return res.status(400).json({ error: 'At least one Industry ID is required' });
  }

  const ids = industryIds.split(',');
  const whereClause = {
    industryId: {
      in: ids,
    },
  };

  if (framework && framework !== 'all') {
    whereClause.framework = framework;
  }

  try {
    const topics = await prisma.topic.findMany({
      where: whereClause,
    });
    res.status(200).json(topics);
  } catch (error) {
    console.error("Failed to fetch topics:", error);
    res.status(500).json({ error: 'Failed to fetch topics' });
  }
};

// --- THIS FUNCTION WAS MISSING ---
// Controller to get ALL topics for the initial view
const getAllMaterialityTopics = async (req, res) => {
    try {
        const topics = await prisma.topic.findMany({
            orderBy: { title: 'asc' }
        });
        res.status(200).json(topics);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch all topics' });
    }
};

module.exports = {
  getIndustries,
  getTopics,
  getAllMaterialityTopics, // Ensure this is exported
};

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
  // We expect 'industryIds' to be a comma-separated string, e.g., "id1,id2,id3"
  const { industryIds, framework } = req.query;

  if (!industryIds) {
    return res.status(400).json({ error: 'At least one Industry ID is required' });
  }

  // Convert the comma-separated string into an array
  const ids = industryIds.split(',');

  // Build the 'where' clause for the Prisma query
  const whereClause = {
    industryId: {
      in: ids, // Use the 'in' filter to match multiple IDs
    },
  };

  // If a framework is provided (and it's not 'all'), add it to the query
  // NOTE: This assumes you have a 'framework' field on your Topic model.
  // If not, you'll need to add it to your `schema.prisma` and migrate.
  if (framework && framework !== 'all') {
    whereClause.framework = framework; // e.g., 'gri' or 'sasb'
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

module.exports = {
  getIndustries,
  getTopics, // Export the new function
};
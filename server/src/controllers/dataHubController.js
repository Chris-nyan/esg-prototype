const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.saveMetric = async (req, res) => {
  const { metricKey, value, unit, year, source } = req.body;
  // --- THIS IS THE FIX ---
  const userId = req.userData.userId;

  if (!metricKey || !value) {
    return res.status(400).json({ error: 'Metric key and value are required.' });
  }

  try {
    const newMetric = await prisma.esgMetric.create({
      data: { userId, metricKey, value: String(value), unit, year, source },
    });
    res.status(201).json(newMetric);
  } catch (error) {
    res.status(500).json({ error: 'Could not save metric.' });
  }
};

exports.getMetrics = async (req, res) => {
    try {
        const metrics = await prisma.esgMetric.findMany({
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(metrics);
    } catch (error) {
        res.status(500).json({ error: 'Could not fetch metrics.' });
    }
};

// --- THIS IS THE UPDATED FUNCTION ---
exports.updateMetric = async (req, res) => {
    const { metricId } = req.params;
    const { metricKey, value, unit, year, source } = req.body;
    try {
        const dataToUpdate = {
            metricKey,
            value: String(value),
            unit,
            source,
        };

        // Ensure 'year' is correctly formatted as an integer or null
        if (year !== null && year !== undefined && year !== '') {
            const parsedYear = parseInt(year, 10);
            if (!isNaN(parsedYear)) {
                dataToUpdate.year = parsedYear;
            }
        } else {
            dataToUpdate.year = null;
        }

        const updatedMetric = await prisma.esgMetric.update({
            where: { id: metricId },
            data: dataToUpdate,
        });
        res.status(200).json(updatedMetric);
    } catch (error) {
        console.error("DETAILED UPDATE ERROR:", error); // Added detailed logging
        res.status(500).json({ error: 'Could not update metric.' });
    }
};

exports.deleteMetric = async (req, res) => {
    const { metricId } = req.params;
    try {
        await prisma.esgMetric.delete({
            where: { id: metricId }
        });
        res.status(200).json({ message: 'Metric deleted successfully.' });
    } catch (error) {
        console.error("DETAILED DELETE ERROR:", error);
        res.status(500).json({ error: 'Could not delete metric.' });
    }
};

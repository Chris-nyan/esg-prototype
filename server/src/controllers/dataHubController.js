const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// --- THIS IS THE UPDATED FUNCTION ---
exports.saveMetric = async(req, res) => {
    const { metricKey, value, unit, year, source } = req.body;

    // 🔥 ISOLATION: Get the user and company from the token
    const userId = req.user.userId;
    const companyId = req.user.companyId;

    if (!metricKey || !value) {
        return res.status(400).json({ error: 'Metric key and value are required.' });
    }

    try {
        const newMetric = await prisma.esgMetric.create({
            data: {
                userId,
                companyId, // 🔥 STAMP IT WITH THE COMPANY ID
                metricKey,
                value: String(value),
                unit,
                year,
                source
            },
        });
        res.status(201).json(newMetric);
    } catch (error) {
        res.status(500).json({ error: 'Could not save metric.' });
    }
};

exports.getMetrics = async(req, res) => {
    try {
        const metrics = await prisma.esgMetric.findMany({
            // 🔥 BRICK WALL: Only fetch this company's metrics
            where: { companyId: req.user.companyId },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(metrics);
    } catch (error) {
        res.status(500).json({ error: 'Could not fetch metrics.' });
    }
};

exports.updateMetric = async(req, res) => {
    const { metricId } = req.params;
    const { metricKey, value, unit, year, source } = req.body;
    try {
        const dataToUpdate = {
            metricKey,
            value: String(value),
            unit,
            source,
        };

        if (year !== null && year !== undefined && year !== '') {
            const parsedYear = parseInt(year, 10);
            if (!isNaN(parsedYear)) {
                dataToUpdate.year = parsedYear;
            }
        } else {
            dataToUpdate.year = null;
        }

        const updatedMetric = await prisma.esgMetric.update({
            // 🔥 BRICK WALL: Ensure they own the metric before updating
            where: {
                id: metricId,
                companyId: req.user.companyId
            },
            data: dataToUpdate,
        });
        res.status(200).json(updatedMetric);
    } catch (error) {
        console.error("DETAILED UPDATE ERROR:", error);
        res.status(500).json({ error: 'Could not update metric.' });
    }
};

exports.deleteMetric = async(req, res) => {
    const { metricId } = req.params;
    try {
        await prisma.esgMetric.delete({
            // 🔥 BRICK WALL: Ensure they own the metric before deleting
            where: {
                id: metricId,
                companyId: req.user.companyId
            }
        });
        res.status(200).json({ message: 'Metric deleted successfully.' });
    } catch (error) {
        console.error("DETAILED DELETE ERROR:", error);
        res.status(500).json({ error: 'Could not delete metric.' });
    }
};
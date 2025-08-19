const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Create a new report
exports.createReport = async (req, res) => {
  const { reportName, reportPeriodStart, reportPeriodEnd, standard, complianceLevel } = req.body;
  const userId = "cmdy64pkx0000x1huwjgpyym2"; // Placeholder user ID

  try {
    const newReport = await prisma.report.create({
      data: {
        userId,
        reportName,
        reportPeriodStart: new Date(reportPeriodStart),
        reportPeriodEnd: new Date(reportPeriodEnd),
        standard,
        complianceLevel,
      },
    });
    res.status(201).json(newReport);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create report' });
  }
};

// Get questions for a report
exports.getReportQuestions = async (req, res) => {
    const { standard } = req.query;
    try {
        const questions = await prisma.question.findMany({
            where: {
                OR: [
                    { standard: { name: standard } },
                    { standardId: null } // Include universal questions
                ]
            }
        });
        res.status(200).json(questions);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch questions' });
    }
};

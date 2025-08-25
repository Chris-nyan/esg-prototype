const { PrismaClient } = require('@prisma/client');
const nodemailer = require('nodemailer');
const prisma = new PrismaClient();

// --- Setup Nodemailer ---
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// 1. Create a new survey from the Materiality Assessment page
exports.createSurveyFromTopics = async (req, res) => {
  const { selectedTopics, industryId } = req.body;
  const adminId = req.userData.userId; 

  try {
    const newSurvey = await prisma.survey.create({
      data: {
        title: `Survey ${new Date().toISOString()}`,
        adminId: adminId,
        industryId: industryId,
        status: 'draft',
        topics: {
          create: selectedTopics.map((topic, index) => ({
            topicId: topic.id,
            adminPriority: index + 1,
          })),
        },
      },
    });
    res.status(201).json(newSurvey);
  } catch (error) {
    console.error("Failed to create survey:", error);
    res.status(500).json({ error: 'Failed to create survey', details: error.message });
  }
};


// 2. Add stakeholders to a survey
exports.addStakeholders = async (req, res) => {
    const { surveyId } = req.params;
    const { stakeholders } = req.body;
    try {
        const createStakeholders = stakeholders.map(st => 
            prisma.surveyRecipient.create({
                data: { 
                    surveyId: surveyId, 
                    email: st.email,
                    name: st.name,
                    role: st.role,
                    category: st.category,
                    organization: st.organization,
                    external: st.external
                }
            })
        );
        await prisma.$transaction(createStakeholders);
        res.status(200).json({ message: 'Stakeholders added successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to add stakeholders', details: error.message });
    }
};


// 3. Launch the survey (update content and send emails)
exports.launchSurvey = async (req, res) => {
    const { surveyId } = req.params;
    const { emailSubject, emailHeadline, emailContent } = req.body;
    try {
        const survey = await prisma.survey.update({
            where: { id: surveyId },
            data: { emailSubject, emailHeadline, emailContent, status: 'sent' },
            include: { recipients: true },
        });
        for (const recipient of survey.recipients) {
            const surveyLink = `${process.env.CLIENT_URL}/survey/${recipient.accessToken}`;
            await transporter.sendMail({
                from: 'it@recyglo.com',
                to: recipient.email,
                subject: survey.emailSubject,
                html: `<h1>${survey.emailHeadline}</h1><p>${survey.emailContent}</p><a href="${surveyLink}">Click here to take the survey</a>`,
            });
        }
        res.status(200).json({ message: 'Survey launched successfully!' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to launch survey', details: error.message });
    }
};
exports.getPublicSurveyByToken = async (req, res) => {
  const { accessToken } = req.params;
  try {
    const recipient = await prisma.surveyRecipient.findUnique({
      where: { accessToken },
      include: { survey: { include: { topics: { orderBy: { adminPriority: 'asc' }, include: { topic: true } } } } },
    });
    if (!recipient || recipient.isSubmitted) {
      return res.status(404).json({ error: 'Survey not found or already submitted.' });
    }
    res.status(200).json(recipient.survey);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch survey', details: error.message });
  }
};
exports.getAllTopics = async (req, res) => {
  try {
    const topics = await prisma.topic.findMany({ orderBy: { title: 'asc' } });
    res.status(200).json(topics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch topics' });
  }
};
exports.getIndustryTopicsForSurvey = async (req, res) => {
  const { accessToken } = req.params;
  try {
    const recipient = await prisma.surveyRecipient.findUnique({ where: { accessToken }, include: { survey: true } });
    if (!recipient) {
      return res.status(404).json({ error: 'Survey not found.' });
    }
    const industryTopics = await prisma.topic.findMany({ where: { industryId: recipient.survey.industryId }, orderBy: { title: 'asc' } });
    res.status(200).json(industryTopics);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch industry topics' });
  }
};
exports.submitSurveyResponse = async (req, res) => {
  const { accessToken } = req.params;
  const { rankedTopics, comment } = req.body;
  try {
    const recipient = await prisma.surveyRecipient.findUnique({ where: { accessToken } });
    if (!recipient || recipient.isSubmitted) {
      return res.status(404).json({ error: 'Recipient not found or survey already submitted.' });
    }
    const createResponses = rankedTopics.map((topic, index) => 
      prisma.recipientResponse.create({ data: { recipientId: recipient.id, topicId: topic.id, recipientPriority: index + 1 } })
    );
    const updateRecipient = prisma.surveyRecipient.update({ where: { id: recipient.id }, data: { isSubmitted: true, submittedAt: new Date(), comment: comment } });
    await prisma.$transaction([...createResponses, updateRecipient]);
    res.status(200).json({ message: 'Survey submitted successfully!' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to submit survey', details: error.message });
  }
};
exports.getAllSurveys = async (req, res) => {
  try {
    const surveys = await prisma.survey.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        recipients: true,
      },
    });
    res.status(200).json(surveys);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch surveys' });
  }
};

exports.getSurveyDetails = async (req, res) => {
    const { surveyId } = req.params;
    try {
        const survey = await prisma.survey.findUnique({
            where: { id: surveyId },
            include: {
                topics: {
                    orderBy: { adminPriority: 'asc' },
                    include: {
                        topic: true
                    }
                },
                recipients: {
                    include: {
                        responses: {
                            orderBy: { recipientPriority: 'asc' },
                            include: {
                                topic: true
                            }
                        }
                    }
                }
            }
        });
        if (!survey) {
            return res.status(404).json({ error: 'Survey not found' });
        }
        res.status(200).json(survey);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch survey details', details: error.message });
    }
};

exports.deleteRecipient = async (req, res) => {
  const { recipientId } = req.params;
  try {
    await prisma.$transaction([
      prisma.recipientResponse.deleteMany({ where: { recipientId: recipientId } }),
      prisma.surveyRecipient.delete({ where: { id: recipientId } }),
    ]);
    res.status(200).json({ message: 'Recipient and their responses deleted successfully' });
  } catch (error) {
    console.error("Failed to delete recipient:", error);
    res.status(500).json({ error: 'Failed to delete recipient' });
  }
};
exports.resendSurvey = async (req, res) => {
    const { recipientId } = req.params;
    try {
        const recipient = await prisma.surveyRecipient.findUnique({
            where: { id: recipientId },
            include: { survey: true }
        });
        if (!recipient) {
            return res.status(404).json({ error: 'Recipient not found' });
        }
        if (recipient.isSubmitted) {
            return res.status(400).json({ message: 'This stakeholder has already responded.' });
        }
        const surveyLink = `${process.env.CLIENT_URL}/survey/${recipient.accessToken}`;
        await transporter.sendMail({
            from: 'it@recyglo.com',
            to: recipient.email,
            subject: `Reminder: ${recipient.survey.emailSubject}`,
            html: `<h1>Reminder: ${recipient.survey.emailHeadline}</h1><p>This is a friendly reminder to please complete our sustainability survey. Your feedback is very important to us.</p><p>${recipient.survey.emailContent}</p><a href="${surveyLink}">Click here to take the survey</a>`,
        });
        res.status(200).json({ message: 'Survey reminder sent successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to resend survey' });
    }
};
exports.renameSurvey = async (req, res) => {
    const { surveyId } = req.params;
    const { newTitle } = req.body;
    try {
        await prisma.survey.update({
            where: { id: surveyId },
            data: { title: newTitle }
        });
        res.status(200).json({ message: 'Survey renamed successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to rename survey' });
    }
};
exports.getLatestSurveyResults = async (req, res) => {
  try {
    const latestSurvey = await prisma.survey.findFirst({
      where: { status: 'sent' },
      orderBy: { createdAt: 'desc' },
      include: { recipients: true },
    });
    if (!latestSurvey) {
      return res.status(200).json({ surveyDetails: null, chartData: [] });
    }
    const allRespondedTopics = await prisma.recipientResponse.findMany({
        where: { recipient: { surveyId: latestSurvey.id } },
        distinct: ['topicId'],
        include: { topic: true }
    });
    const topicResults = await prisma.recipientResponse.groupBy({
      by: ['topicId'],
      where: { recipient: { surveyId: latestSurvey.id } },
      _avg: { recipientPriority: true },
    });
    const chartData = allRespondedTopics.map(response => {
      const result = topicResults.find(r => r.topicId === response.topicId);
      return {
        name: response.topic.title,
        value: result ? result._avg.recipientPriority : 0,
      };
    }).sort((a, b) => b.value - a.value);
    const surveyDetails = {
      id: latestSurvey.id,
      title: latestSurvey.title,
      participantCount: latestSurvey.recipients.length,
      respondedCount: latestSurvey.recipients.filter(r => r.isSubmitted).length,
      recipients: latestSurvey.recipients,
    };
    res.status(200).json({ surveyDetails, chartData });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch survey results', details: error.message });
  }
};

// --- THIS FUNCTION WAS MISSING ---
exports.getSurveyResultsById = async (req, res) => {
  const { surveyId } = req.params;
  try {
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
    });

    if (!survey) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    const allRespondedTopics = await prisma.recipientResponse.findMany({
        where: { recipient: { surveyId: survey.id } },
        distinct: ['topicId'],
        include: { topic: true }
    });

    const topicResults = await prisma.recipientResponse.groupBy({
      by: ['topicId'],
      where: { recipient: { surveyId: survey.id } },
      _avg: { recipientPriority: true },
    });

    const chartData = allRespondedTopics.map(response => {
      const result = topicResults.find(r => r.topicId === response.topicId);
      return {
        name: response.topic.title,
        value: result ? result._avg.recipientPriority : 0,
      };
    }).sort((a, b) => b.value - a.value);

    res.status(200).json({ chartData });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch survey results', details: error.message });
  }
};

// Delete a survey by ID
exports.deleteSurvey = async (req, res) => {
  const { surveyId } = req.params;

  try {
    // Fetch survey with recipients and topics
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
      include: { recipients: true, topics: true },
    });

    if (!survey) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    // Delete all recipient responses
    const deleteResponses = survey.recipients.map(r =>
      prisma.recipientResponse.deleteMany({ where: { recipientId: r.id } })
    );

    // Delete all recipients
    const deleteRecipients = survey.recipients.map(r =>
      prisma.surveyRecipient.delete({ where: { id: r.id } })
    );

    // Delete all survey topics
    const deleteTopics = survey.topics.map(t =>
      prisma.surveyTopic.delete({ where: { id: t.id } })
    );

    // Delete survey after deleting everything else
    await prisma.$transaction([
      ...deleteResponses,
      ...deleteRecipients,
      ...deleteTopics,
      prisma.survey.delete({ where: { id: surveyId } }),
    ]);

    res.status(200).json({ message: 'Survey and all related data deleted successfully' });

  } catch (error) {
    console.error("Failed to delete survey:", error);
    res.status(500).json({ error: 'Failed to delete survey', details: error.message });
  }
};

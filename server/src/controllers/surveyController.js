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
  const adminId = "cmdy64pkx0000x1huwjgpyym2"; // Your user ID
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
    res.status(500).json({ error: 'Failed to create survey', details: error.message });
  }
};

// 2. Add stakeholders to a survey (with added logging)
exports.addStakeholders = async (req, res) => {
    const { surveyId } = req.params;
    const { stakeholders } = req.body;
    console.log(`\n--- Adding ${stakeholders.length} stakeholders to survey ${surveyId} ---`); // DEBUG LOG

    try {
        // We can't easily get the results of a transaction createMany,
        // so we'll create them one by one to log their unique tokens.
        for (const stakeholder of stakeholders) {
            const newRecipient = await prisma.surveyRecipient.create({
                data: {
                    surveyId: surveyId,
                    email: stakeholder.email,
                }
            });
            console.log(`Created recipient for ${newRecipient.email} with unique token: ${newRecipient.accessToken}`); // DEBUG LOG
        }
        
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
  console.log(`\n--- Checking survey access for token: ${accessToken} ---`);
  try {
    const recipient = await prisma.surveyRecipient.findUnique({
      where: { accessToken },
      include: {
        survey: {
          include: {
            topics: {
              orderBy: { adminPriority: 'asc' },
              include: {
                topic: true,
              },
            },
          },
        },
      },
    });

    if (!recipient) {
      console.log('Result: Recipient not found.');
      return res.status(404).json({ error: 'Survey not found.' });
    }

    console.log(`Found recipient: ${recipient.email}, Submitted status: ${recipient.isSubmitted}`);

    if (recipient.isSubmitted) {
      console.log('Result: Access denied, survey already submitted.');
      return res.status(404).json({ error: 'Survey already submitted.' });
    }

    console.log('Result: Access granted.');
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
  console.log(`\n--- Attempting to submit survey for token: ${accessToken} ---`);

  try {
    const recipient = await prisma.surveyRecipient.findUnique({
      where: { accessToken },
    });

    if (!recipient || recipient.isSubmitted) {
      console.log(`Submission failed. Recipient found: ${!!recipient}, Submitted status: ${recipient?.isSubmitted}`);
      return res.status(404).json({ error: 'Recipient not found or survey already submitted.' });
    }
    
    console.log(`Found recipient: ${recipient.email}. Proceeding with submission.`);

    const createResponses = rankedTopics.map((topic, index) => 
      prisma.recipientResponse.create({ data: { recipientId: recipient.id, topicId: topic.id, recipientPriority: index + 1 } })
    );
    
    const updateRecipient = prisma.surveyRecipient.update({ where: { id: recipient.id }, data: { isSubmitted: true, submittedAt: new Date() } });

    await prisma.$transaction([...createResponses, updateRecipient]);
    
    console.log(`Successfully updated recipient ${recipient.email} to submitted.`);
    res.status(200).json({ message: 'Survey submitted successfully!' });
  } catch (error)
 {
    res.status(500).json({ error: 'Failed to submit survey', details: error.message });
  }
};

// --- THIS IS THE UPDATED FUNCTION ---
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

    // First, find all unique topics that have been responded to for this survey
    const allRespondedTopics = await prisma.recipientResponse.findMany({
        where: { recipient: { surveyId: latestSurvey.id } },
        distinct: ['topicId'],
        include: { topic: true }
    });

    // Then, calculate the average score for each of those topics
    const topicResults = await prisma.recipientResponse.groupBy({
      by: ['topicId'],
      where: { recipient: { surveyId: latestSurvey.id } },
      _avg: { recipientPriority: true },
    });

    // Now, build the chart data using the complete list of responded topics
    const chartData = allRespondedTopics.map(response => {
      const result = topicResults.find(r => r.topicId === response.topicId);
      return {
        name: response.topic.title,
        value: result ? result._avg.recipientPriority : 0,
      };
    }).sort((a, b) => b.value - a.value); // Sort by highest score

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

// Add this new function to  server/src/controllers/surveyController.js file
exports.getAllSurveys = async (req, res) => {
  try {
    const surveys = await prisma.survey.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        recipients: true, // Include recipients to count participants/responses
      },
    });
    res.status(200).json(surveys);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch surveys' });
  }
};

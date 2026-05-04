const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const nodemailer = require('nodemailer');

// --- Setup Nodemailer ---
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// Ensure this is exported and mapped to: router.post('/get-ai-suggestions', controller.getAiSuggestions);
exports.getAiSuggestions = async(req, res) => {
    const { framework, industryNames } = req.body;

    if (!industryNames || industryNames.length === 0) {
        return res.status(400).json({ error: "No industries selected" });
    }

    try {
        const prompt = `
            You are an ESG Sustainability and Materiality Assessment expert.

            Selected Industries: ${industryNames.join(", ")}
            Framework: ${framework}

            Task:
            Identify the most material sustainability topics.

            IMPORTANT:
            1. Classify each topic into ONLY one of these categories:
            - Environmental
            - Social
            - Governance
            - Economic
            - Labour

            2. Return ONLY valid raw JSON in EXACTLY this format:

            {
            "Environmental": [],
            "Social": [],
            "Governance": [],
            "Economic": [],
            "Labour": []
            }

            3. No markdown.
            4. No explanation.
            5. No extra text.

            6. You must suggest AT LEAST:

            - 3 Environmental topics
            - 2 Social topics
            - 2 Governance topics
            - 1 Economic topic
            - 1 Labour topic
            Only JSON.
            `;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                }),
            }
        );

        const data = await response.json();
        console.log("Gemini raw response:", JSON.stringify(data, null, 2));

        let rawText = null;

        if (
            data &&
            data.candidates &&
            data.candidates.length > 0 &&
            data.candidates[0].content &&
            data.candidates[0].content.parts &&
            data.candidates[0].content.parts.length > 0
        ) {
            rawText = data.candidates[0].content.parts[0].text;
        }

        if (!rawText) {
            return res.status(500).json({ error: "No AI response returned" });
        }

        // Clean markdown if Gemini adds it
        const cleaned = rawText
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        let parsed;

        try {
            parsed = JSON.parse(cleaned);
        } catch (err) {
            console.error("AI JSON parse error:", err);
            return res.status(500).json({
                error: "AI returned invalid JSON format",
                raw: cleaned
            });
        }

        const allowedCategories = [
            "Environmental",
            "Social",
            "Governance",
            "Economic",
            "Labour"
        ];

        const formattedTopics = [];

        allowedCategories.forEach(category => {
            if (Array.isArray(parsed[category])) {
                parsed[category].forEach(topic => {
                    formattedTopics.push({
                        id: `ai-${Math.random().toString(36).substring(2, 9)}`,
                        title: topic,
                        category: category
                    });
                });
            }
        });

        return res.status(200).json(formattedTopics);

    } catch (error) {
        console.error("Gemini AI Error:", error);
        res.status(500).json({
            error: "AI failed to generate topics",
            details: error.message,
        });
    }
};
// Function: Create survey ensuring AI topics are saved to DB first
// Function: Create survey ensuring AI topics are saved to DB first
exports.createSurveyFromTopics = async(req, res) => {
    // 🔥 ADD 'status' TO THE DESTRUCTURING HERE
    const { selectedTopics, industryName, framework, status } = req.body;

    if (!industryName || !selectedTopics) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    // Ensure you use the logged-in user's ID if available, otherwise fallback
    const adminId = (req.user && req.user.id) ? req.user.id : "cmmtzforw0000ko9qk1nv5fem";

    try {
        const newSurvey = await prisma.$transaction(async(tx) => {
                const industry = await tx.industry.upsert({
                    where: { name: industryName },
                    update: {},
                    create: { name: industryName }
                });

                // 🔥 FIX 1: Run all upserts concurrently using Promise.all
                const upsertPromises = selectedTopics.map(item => {
                    return tx.topic.upsert({
                        where: {
                            title_industryId: {
                                title: item.title,
                                industryId: industry.id
                            }
                        },
                        update: {},
                        create: {
                            title: item.title,
                            framework: (framework || 'gri').toLowerCase(),
                            category: item.category || "Social",
                            industryId: industry.id
                        }
                    });
                });

                // Wait for all to finish at once
                const topics = await Promise.all(upsertPromises);

                // Extract the IDs
                const topicLinks = topics.map(topic => topic.id);

                return await tx.survey.create({
                    data: {
                        title: `Self-Assessed Materiality ${new Date().getFullYear()}`,
                        // 🔥 USE THE STATUS FROM REQ.BODY OR DEFAULT TO DRAFT
                        status: status || "draft",
                        framework: framework,
                        userId: adminId,
                        industryId: industry.id,
                        topics: {
                            create: topicLinks.map((id, index) => ({
                                topicId: id,
                                adminPriority: index + 1,
                            })),
                        },
                    }
                });
            },
            // 🔥 FIX 2: Add timeout options as the second argument to $transaction
            {
                maxWait: 5000, // 5 seconds max wait to connect to the DB
                timeout: 30000 // 30 seconds for the transaction to complete
            });

        res.status(201).json(newSurvey);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

exports.addStakeholders = async(req, res) => {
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
exports.launchSurvey = async(req, res) => {
    const { surveyId } = req.params;
    const { emailSubject, emailHeadline, emailContent } = req.body;

    try {
        console.log("=== LAUNCH SURVEY START ===");
        console.log("Survey ID:", surveyId);

        console.log("EMAIL CONFIG:");
        console.log("HOST:", process.env.EMAIL_HOST);
        console.log("PORT:", process.env.EMAIL_PORT);
        console.log("USER:", process.env.EMAIL_USER);
        console.log("CLIENT_URL:", process.env.CLIENT_URL);

        const survey = await prisma.survey.update({
            where: { id: surveyId },
            data: { emailSubject, emailHeadline, emailContent, status: 'sent' },
            include: { recipients: true },
        });

        console.log("Recipients found:", survey.recipients.length);

        for (const recipient of survey.recipients) {
            console.log("Sending email to:", recipient.email);

            const surveyLink = `${process.env.CLIENT_URL}/survey/${recipient.accessToken}`;
            console.log("Survey link:", surveyLink);

            await transporter.sendMail({
                from: process.env.EMAIL_FROM, // use env instead of hardcoded
                to: recipient.email,
                subject: survey.emailSubject,
                html: `
                    <h1>${survey.emailHeadline}</h1>
                    <p>${survey.emailContent}</p>
                    <a href="${surveyLink}">Click here to take the survey</a>
                `,
            });

            console.log("Email sent to:", recipient.email);
        }

        console.log("=== LAUNCH COMPLETE ===");

        res.status(200).json({ message: 'Survey launched successfully!' });

    } catch (error) {
        console.error("LAUNCH SURVEY ERROR:");
        console.error(error);
        res.status(500).json({
            error: 'Failed to launch survey',
            details: error.message
        });
    }
};
exports.getPublicSurveyByToken = async(req, res) => {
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
exports.getAllTopics = async(req, res) => {
    try {
        const topics = await prisma.topic.findMany({ orderBy: { title: 'asc' } });
        res.status(200).json(topics);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch topics' });
    }
};
exports.getIndustryTopicsForSurvey = async(req, res) => {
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
exports.submitSurveyResponse = async(req, res) => {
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
exports.getLatestSurveyResults = async(req, res) => {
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
exports.getAllSurveys = async(req, res) => {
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
exports.getSurveyDetails = async(req, res) => {
    const { surveyId } = req.params;
    try {
        const survey = await prisma.survey.findUnique({
            where: { id: surveyId },
            include: {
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

// Delete recipient and their responses
exports.deleteRecipient = async(req, res) => {
    const { recipientId } = req.params;
    try {
        // Use a transaction to ensure both operations succeed or fail together
        await prisma.$transaction([
            // First, delete all responses associated with this recipient
            prisma.recipientResponse.deleteMany({
                where: { recipientId: recipientId },
            }),
            // Then, delete the recipient themselves
            prisma.surveyRecipient.delete({
                where: { id: recipientId },
            }),
        ]);
        res.status(200).json({ message: 'Recipient and their responses deleted successfully' });
    } catch (error) {
        console.error("Failed to delete recipient:", error);
        res.status(500).json({ error: 'Failed to delete recipient' });
    }
};
// Rename a survey feature
exports.renameSurvey = async(req, res) => {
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
// resend a survey to a recipient

exports.resendSurvey = async(req, res) => {
    const { recipientId } = req.params;
    try {
        const recipient = await prisma.surveyRecipient.findUnique({
            where: { id: recipientId },
            include: { survey: true }
        });

        if (!recipient) {
            return res.status(404).json({ error: 'Recipient not found' });
        }

        // Don't resend if they've already submitted
        if (recipient.isSubmitted) {
            return res.status(400).json({ message: 'This stakeholder has already responded.' });
        }

        const surveyLink = `${process.env.CLIENT_URL}/survey/${recipient.accessToken}`;

        // Use the original survey content but with a "Reminder" subject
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

exports.getSurveyCheatSheet = async(req, res) => {
    const { surveyId } = req.params;
    try {
        const survey = await prisma.survey.findUnique({
            where: { id: surveyId },
            include: { topics: { include: { topic: true } } }
        });

        const cheatSheetData = survey.topics.map(t => ({
            topic: t.topic.title,
            dataNeeded: t.topic.dataRequirements
        }));

        res.status(200).json(cheatSheetData);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch cheat sheet" });
    }
};
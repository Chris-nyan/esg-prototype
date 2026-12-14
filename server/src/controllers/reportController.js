const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const { userOwnsReport, userOwnsSurvey } = require("../middleware/ownership");

// ================= EMAIL SETUP =================
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

/**
 * Create Report (Setup step)
 */
exports.createReport = async(req, res) => {
    try {
        const { surveyId, framework, type, name, periodFrom, periodTo } = req.body;
        if (!name || !periodFrom || !periodTo) {
            return res.status(400).json({ error: "Missing required fields" });
        }
        if (!(await userOwnsSurvey(req.user, surveyId))) {
            return res.status(404).json({ error: "Survey not found" });
        }
        const report = await prisma.report.create({
            data: {
                surveyId,
                framework,
                type,
                name,
                periodFrom: new Date(periodFrom),
                periodTo: new Date(periodTo),
                // 🔥 ISOLATION: Stamp this new report with the logged-in user's company!
                companyId: req.user.companyId
            }
        });
        res.json({ reportId: report.id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to create report" });
    }
};

/**
 * Update Report Design (New Step: Cover & Logo)
 */
exports.updateReportDesign = async(req, res) => {
    try {
        const { id } = req.params;
        const { logoUrl, coverImage, coverLayout } = req.body;

        const updatedReport = await prisma.report.update({
            where: { id },
            data: {
                logoUrl,
                coverImage,
                coverLayout,
                status: "configuring"
            }
        });

        res.json(updatedReport);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to update report design" });
    }
};

/**
 * Save Disclosure Response (Upsert logic)
 */
/**
 * Save Disclosure Response (Upsert logic)
 */
exports.saveDisclosureResponse = async(req, res) => {
    const reportId = req.params.id;
    const body = req.body;

    try {
        // 1. Determine Omission Status
        let omissionStatus = false;
        if (body.isOmitted === true) {
            omissionStatus = true;
        }

        // 2. Determine Answer
        let finalAnswer = "";
        if (omissionStatus === true) {
            finalAnswer = null;
        } else if (body.answer !== undefined) {
            finalAnswer = body.answer;
        }

        // 3. Determine Reason and Status
        const finalReason = omissionStatus ? body.reason : null;
        const statusFlag = body.isCompleted === true ? true : false;

        // 4. Database Call
        const result = await prisma.disclosureResponse.upsert({
            where: {
                reportId_disclosureId: {
                    reportId: reportId,
                    disclosureId: body.disclosureId
                }
            },
            update: {
                answer: finalAnswer,
                isOmitted: omissionStatus,
                omissionReason: finalReason,
                isCompleted: statusFlag
            },
            create: {
                reportId: reportId,
                disclosureId: body.disclosureId,
                answer: finalAnswer,
                isOmitted: omissionStatus,
                omissionReason: finalReason,
                isCompleted: statusFlag
            }
        });

        return res.status(200).json(result);
    } catch (error) {
        console.error("SAVE_ERROR:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
};

/**
 * Get Report Disclosures (Includes answers and topics)
 */
exports.getReportDisclosures = async(req, res) => {
    const { id } = req.params;
    try {
        const report = await prisma.report.findUnique({
            where: { id },
            include: {
                responses: true,
                survey: {
                    include: {
                        topics: { include: { topic: true } }
                    }
                }
            }
        });
        res.json(report);
    } catch (error) {
        res.status(500).json({ error: "Failed to load reporting data" });
    }
};

/**
 * Get Report By ID
 */
exports.getReportById = async(req, res) => {
    try {
        const { id } = req.params;
        const report = await prisma.report.findUnique({ where: { id } });
        if (!report) return res.status(404).json({ error: "Report not found" });
        res.json(report);
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch report" });
    }
};

/**
 * Update Compliance Step
 */
exports.updateCompliance = async(req, res) => {
    try {
        const { id } = req.params;
        const { complianceLevel } = req.body;
        await prisma.report.update({
            where: { id },
            data: { complianceLevel }
        });
        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to update compliance" });
    }
};

exports.getUploadUrl = async(req, res) => {
    try {
        const { fileName, fileType, reportId } = req.query;

        // Report must exist AND belong to the caller's company.
        if (!(await userOwnsReport(req.user, reportId))) {
            return res.status(404).json({ error: "Report not found" });
        }
        const report = await prisma.report.findUnique({
            where: { id: reportId }
        });

        if (!report) {
            return res.status(404).json({ error: "Report not found" });
        }

        const { Storage } = require("@google-cloud/storage");

        const storage = new Storage({
            keyFilename: "gcp-key.json",
        });

        const bucket = storage.bucket("esg-report-uploads-2026");

        // Keep the object name inside this report's folder (no "../" or odd characters).
        const safeName = String(fileName || 'file').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '').slice(0, 120) || 'file';
        const file = bucket.file(`reports/${reportId}/${Date.now()}-${safeName}`);

        const [uploadUrl] = await file.getSignedUrl({
            version: "v4",
            action: "write",
            expires: Date.now() + 15 * 60 * 1000,
            contentType: fileType,
        });

        const publicUrl = `https://storage.googleapis.com/${bucket.name}/${file.name}`;

        res.json({ uploadUrl, publicUrl });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Upload URL generation failed" });
    }
};

exports.updateReportContent = async(req, res) => {
    try {
        const { id } = req.params;

        // Extract the new fields from the frontend request
        const {
            introductionEnabled,
            introduction,
            language,
            blockchainLog,
            evidenceDocs,
            contentIndex
        } = req.body;

        // Save the initial settings to the database
        const updated = await prisma.report.update({
            where: { id },
            data: {
                introductionEnabled,
                introduction,
                language,
                blockchainLog,
                evidenceDocs,
                contentIndex,
                status: "configuring"
            }
        });

        // If English (or none) is selected, skip AI to save time!
        if (!language || language === 'en') {
            return res.json(updated);
        }

        // ==========================================
        // 🔥 AI TRANSLATION LOGIC STARTS HERE
        // ==========================================
        const languageMap = {
            'en': 'English',
            'th': 'Thai',
            'vi': 'Vietnamese',
            'my': 'Burmese (Myanmar)',
            'ms': 'Malay', // <-- ADDED
            'ko': 'Korean' // <-- ADDED
        };
        const targetLang = languageMap[language];

        // Helper function to call Gemini
        const translateWithGemini = async(textToTranslate) => {
            const prompt = `Translate the following corporate ESG reporting text into ${targetLang}. Maintain a highly professional, formal corporate tone. Do not add conversational text or markdown formatting outside of the translation:\n\n${textToTranslate}`;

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

            // 🔥 BULLETPROOF EXTRACTION: No question marks used here!
            let translatedText = null;
            try {
                translatedText = data.candidates[0].content.parts[0].text;
            } catch (err) {
                // If the AI response is weirdly formatted, it will silently fail here
                console.warn("AI didn't return expected format, falling back to original.");
            }

            if (translatedText) {
                return translatedText.trim();
            }

            return textToTranslate; // Fallback to original text if AI fails
        };

        // A. Translate the Introduction (If enabled)
        if (introductionEnabled && introduction && introduction.trim() !== "") {
            const translatedIntro = await translateWithGemini(introduction);
            await prisma.report.update({
                where: { id },
                data: { introduction: translatedIntro }
            });
        }

        // B. Translate all the ESG Responses
        const responses = await prisma.disclosureResponse.findMany({
            where: { reportId: id }
        });

        // Use Promise.all for speed (translates all answers at the same time)
        await Promise.all(responses.map(async(resp) => {
            if (resp.answer && resp.answer.trim() !== "") {
                const translatedText = await translateWithGemini(resp.answer);

                await prisma.disclosureResponse.update({
                    where: { id: resp.id },
                    data: { answer: translatedText }
                });
            }
        }));

        res.json({...updated, message: `Report translated to ${targetLang}` });

    } catch (error) {
        console.error("Update Content / Translation Error:", error);
        res.status(500).json({ error: "Failed to update content or translate" });
    }
};

exports.getFullReport = async(req, res) => {
    try {
        const { id } = req.params;

        const report = await prisma.report.findUnique({
            where: { id },
            include: {
                responses: true,
                survey: {
                    include: {
                        topics: {
                            include: {
                                topic: true
                            }
                        }
                    }
                }
            }
        });

        if (!report) {
            return res.status(404).json({ error: "Report not found" });
        }

        // FORCE SAFE DEFAULT
        report.responses = report.responses || [];

        res.json(report);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch full report" });
    }
};

// ================= REPORT VALIDATION =================
exports.sendReportForValidation = async(req, res) => {
    try {
        console.log("=== SEND REPORT FOR VALIDATION ===");
        console.log("PARAMS:", req.params); // 👈 ADD THIS
        console.log("BODY:", req.body);

        const { id } = req.params;
        console.log("Extracted ID:", id); // 👈 ADD THIS
        const { reviewers, emailSubject, emailContent } = req.body;

        if (!id) {
            return res.status(400).json({ error: "Missing report ID" });
        }

        if (!reviewers || reviewers.length === 0) {
            return res.status(400).json({ error: "No reviewers provided" });
        }

        const report = await prisma.report.findUnique({
            where: { id },
        });

        //  prevent double submission
        if (report.validationStatus) {
            return res.status(400).json({
                error: "This report has already been validated.",
            });
        }

        if (!report) {
            return res.status(404).json({ error: "Report not found" });
        }

        // CREATE TOKEN
        const token = crypto.randomBytes(20).toString("hex");

        // SAVE TOKEN TO DB
        await prisma.report.update({
            where: { id },
            data: {
                validationToken: token,
                status: "in_review",
                validationSentAt: new Date(),
                // New review round: clear the previous verdict so the new link can be used.
                validationStatus: null,
                validationComment: null,
                validatedAt: null,
            },
        });

        // Send email to each reviewer
        for (const reviewer of reviewers) {
            const validationLink = `${process.env.CLIENT_URL}/validate-report/${token}`;

            await transporter.sendMail({
                from: process.env.EMAIL_FROM,
                to: reviewer.email,
                subject: emailSubject || "Action Required: Report Validation Request",
                html: `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>Report Validation Request</title>
                </head>
                <body style="margin: 0; padding: 0; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
                    
                    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; padding: 40px 20px;">
                        <tr>
                            <td align="center">
                                
                                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); text-align: left;">
                                    
                                    <tr>
                                        <td style="background-color: #2563eb; height: 6px;"></td>
                                    </tr>
                                    
                                    <tr>
                                        <td style="padding: 40px 40px 20px;">
                                            <h2 style="margin: 0; color: #0f172a; font-size: 24px; font-weight: 800; letter-spacing: -0.5px;">
                                                Validation Required
                                            </h2>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="padding: 0 40px 20px; color: #475569; font-size: 16px; line-height: 1.6;">
                                            <p style="margin: 0 0 24px;">
                                                ${emailContent || "Please review and validate the attached sustainability report."}
                                            </p>
                                            
                                            <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; border-radius: 8px; border: 1px solid #e2e8f0; margin-bottom: 32px;">
                                                <tr>
                                                    <td style="padding: 20px;">
                                                        <p style="margin: 0; font-size: 12px; color: #64748b; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">Document Name</p>
                                                        <p style="margin: 6px 0 0; font-size: 18px; color: #0f172a; font-weight: 700;">
                                                            ${report.name || "Sustainability Report"}
                                                        </p>
                                                    </td>
                                                </tr>
                                            </table>

                                            <table width="100%" border="0" cellspacing="0" cellpadding="0">
                                                <tr>
                                                    <td align="center">
                                                        <a href="${validationLink}" style="display: inline-block; padding: 14px 32px; background-color: #2563eb; color: #ffffff; font-weight: bold; font-size: 16px; text-decoration: none; border-radius: 8px; text-align: center;">
                                                            Securely Review Report
                                                        </a>
                                                    </td>
                                                </tr>
                                            </table>
                                        </td>
                                    </tr>

                                    <tr>
                                        <td style="padding: 30px 40px; background-color: #f8fafc; border-top: 1px solid #e2e8f0; text-align: center;">
                                            <p style="margin: 0; color: #94a3b8; font-size: 13px; line-height: 1.5;">
                                                This is an automated message from your Sustainability Platform.<br>
                                                Please do not reply directly to this email.
                                            </p>
                                        </td>
                                    </tr>

                                </table>

                            </td>
                        </tr>
                    </table>

                </body>
                </html>
                `,
            });
        }

        // Update report status
        await prisma.report.update({
            where: { id },
            data: {
                status: "in_review",
                validationSentAt: new Date(),
            },
        });

        return res.status(200).json({
            message: "Validation email sent successfully",
        });

    } catch (error) {
        console.error("VALIDATION ERROR:", error);
        res.status(500).json({
            error: "Failed to send validation",
            details: error.message,
        });
    }
};

exports.submitReportValidation = async(req, res) => {
    try {
        const { id } = req.params;
        const { status, comment } = req.body;

        if (!status) {
            return res.status(400).json({ error: "Status is required" });
        }

        const updated = await prisma.report.update({
            where: { id },
            data: {
                validationStatus: status, // approved / rejected
                validationComment: comment,
                validatedAt: new Date(),
                status: status === "approved" ? "completed" : "rejected",
            },
        });

        res.status(200).json(updated);

    } catch (error) {
        console.error("VALIDATION SUBMIT ERROR:", error);
        res.status(500).json({
            error: "Failed to submit validation",
            details: error.message,
        });
    }
};

// POST /api/reports/validate/:token/submit  { status, comment }
// External reviewer (opened the emailed review link; has no platform account).
exports.submitValidationByToken = async(req, res) => {
    try {
        const { token } = req.params;
        const { status, comment } = req.body;
        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
        }
        const report = await prisma.report.findUnique({ where: { validationToken: token }, select: { id: true, validatedAt: true } });
        if (!report) return res.status(404).json({ error: "This review link is invalid or has expired" });
        if (report.validatedAt) return res.status(409).json({ error: "This report has already been reviewed" });

        const updated = await prisma.report.update({
            where: { id: report.id },
            data: {
                validationStatus: status,
                validationComment: comment ? String(comment).slice(0, 5000) : null,
                validatedAt: new Date(),
                status: status === "approved" ? "completed" : "rejected",
            },
            select: { id: true, validationStatus: true, validatedAt: true, status: true },
        });
        res.status(200).json(updated);
    } catch (error) {
        console.error("VALIDATION SUBMIT (TOKEN) ERROR:", error);
        res.status(500).json({ error: "Failed to submit validation" });
    }
};

exports.getReportByValidationAccess = async(req, res) => {
    try {
        const { token } = req.params;

        const report = await prisma.report.findUnique({
            where: { validationToken: token, },
            include: {
                responses: true,
                survey: {
                    include: {
                        topics: {
                            include: { topic: true }
                        }
                    }
                }
            }
        });

        if (!report) {
            return res.status(404).json({ error: "Invalid or expired link" });
        }

        res.json(report);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to fetch validation report" });
    }
};

/**
 * Get All Reports
 * Fetches every report in the database, ordered by newest first.
 */
exports.getAllReports = async(req, res) => {
    try {
        const reports = await prisma.report.findMany({
            // 🔥 ISOLATION: Only fetch reports that belong to this company!
            where: { companyId: req.user.companyId },
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                responses: {
                    select: {
                        evidenceUrls: true
                    }
                }
            }
        });

        res.json(reports);
    } catch (error) {
        console.error("Error fetching all reports:", error);
        res.status(500).json({ error: "Failed to fetch reports" });
    }
};

/**
 * Delete a Report
 * Deletes a report and all of its associated disclosure responses.
 */
exports.deleteReport = async(req, res) => {
    try {
        const { id } = req.params;

        // Step 1: Delete all associated responses first to prevent Prisma Foreign Key errors
        await prisma.disclosureResponse.deleteMany({
            where: { reportId: id }
        });

        // Step 2: Delete the actual report
        await prisma.report.delete({
            where: { id }
        });

        res.status(200).json({ message: "Report deleted successfully" });
    } catch (error) {
        console.error("Error deleting report:", error);
        res.status(500).json({ error: "Failed to delete report" });
    }
};

// 1. Send request to colleague (Authenticated)
exports.requestDataFromStakeholder = async(req, res) => {
    try {
        const { id: reportId } = req.params;
        const { disclosureId, email, message } = req.body;

        const token = crypto.randomBytes(32).toString("hex");
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

        await prisma.collaborationRequest.create({
            data: {
                token,
                reportId,
                disclosureId,
                recipientEmail: email,
                message,
                expiresAt
            }
        });

        const requestLink = `${process.env.CLIENT_URL}/public/respond/${token}`;

        await transporter.sendMail({
            from: process.env.EMAIL_FROM,
            to: email,
            subject: `Data Request: ${disclosureId}`,
            html: `
                <div style="font-family: sans-serif; padding: 20px;">
                    <h2>Data Request for Sustainability Report</h2>
                    <p>You have been requested to provide data for disclosure: <b>${disclosureId}</b></p>
                    <p><b>Message:</b> ${message || "No message provided."}</p>
                    <a href="${requestLink}" style="padding: 10px 20px; background: #2563eb; color: white; text-decoration: none; border-radius: 5px;">Provide Information</a>
                </div>
            `
        });

        res.json({ success: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to send request" });
    }
};

// 2. Get request info for public page (Public)
exports.getCollaborationDetails = async(req, res) => {
    try {
        const { token } = req.params;
        const request = await prisma.collaborationRequest.findUnique({
            where: { token },
            include: { report: true }
        });

        if (!request || request.expiresAt < new Date()) {
            return res.status(404).json({ error: "Request expired or not found" });
        }

        res.json({
            disclosureId: request.disclosureId,
            reportName: request.report.name,
            message: request.message,
            framework: request.report.framework
        });
    } catch (error) {
        res.status(500).json({ error: "Server error" });
    }
};

// 3. Save stakeholder response (Public)
exports.submitCollaborationResponse = async(req, res) => {
    try {
        const { token } = req.params;
        const { answer } = req.body;

        const request = await prisma.collaborationRequest.findUnique({
            where: { token }
        });

        if (!request) return res.status(404).json({ error: "Invalid token" });

        // Save directly to the report's responses
        await prisma.disclosureResponse.upsert({
            where: {
                reportId_disclosureId: {
                    reportId: request.reportId,
                    disclosureId: request.disclosureId
                }
            },
            update: { answer, isCompleted: true },
            create: {
                reportId: request.reportId,
                disclosureId: request.disclosureId,
                answer,
                isCompleted: true
            }
        });

        // Cleanup: Remove the token after successful submission
        await prisma.collaborationRequest.delete({ where: { token } });

        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: "Failed to submit response" });
    }
};

exports.addEvidence = async(req, res) => {
    const { id: reportId } = req.params;
    const { disclosureId, evidenceUrl } = req.body;

    try {
        // Find the specific response or create it if it doesn't exist
        const updatedResponse = await prisma.disclosureResponse.upsert({
            where: {
                reportId_disclosureId: { reportId, disclosureId }
            },
            update: {
                evidenceUrls: {
                    push: evidenceUrl // Prisma array push for Postgres
                }
            },
            create: {
                reportId,
                disclosureId,
                evidenceUrls: [evidenceUrl],
                isCompleted: false // Keeping it false until user finishes text
            }
        });

        res.json(updatedResponse);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to save evidence URL to database" });
    }
};

exports.saveOmission = async(req, res) => {
    const { id: reportId } = req.params;
    const { disclosureId, reason, isOmitted } = req.body;

    try {
        const response = await prisma.disclosureResponse.upsert({
            where: {
                reportId_disclosureId: { reportId, disclosureId }
            },
            update: {
                isOmitted: isOmitted,
                omissionReason: reason,
                answer: null, // Clear the answer if it's being omitted
                isCompleted: true
            },
            create: {
                reportId,
                disclosureId,
                isOmitted: isOmitted,
                omissionReason: reason,
                isCompleted: true
            }
        });
        res.json(response);
    } catch (error) {
        res.status(500).json({ error: "Failed to save omission" });
    }
};

exports.generateAiAnswers = async(req, res) => {
    try {
        const { id } = req.params;
        const { framework, disclosureId, disclosureTitle, questions } = req.body;

        const qList = questions.map((q, i) => `${i + 1}. ${q.title} \n   Details: ${q.subQuestion || 'N/A'}`).join('\n\n');

        const prompt = `You are an expert ESG Consultant. Please draft professional, high-quality responses for the following ESG Disclosure requirement. 

            Framework: ${framework.toUpperCase()}
            Disclosure ID: ${disclosureId}
            Disclosure Topic: ${disclosureTitle}

            Write exactly ${questions.length} distinct answers corresponding to the questions below. 
            Each answer should be 2 to 4 sentences long. Do not include introductory text, just the raw answers.

            Return ONLY a valid JSON array of exactly ${questions.length} strings. 
            Example: ["Answer to Q1.", "Answer to Q2."]

            QUESTIONS TO ANSWER:
            ${qList}`;

        // 🔥 FIX: Using your exact working fetch method with gemini-2.5-flash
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

        // Parse the JSON array returned by the AI
        let answers = [];
        try {
            const cleaned = rawText.replace(/```json\n?|\n?```/g, '').trim();
            answers = JSON.parse(cleaned);
            if (!Array.isArray(answers)) throw new Error('Not an array');
        } catch (parseError) {
            // Fallback if AI messes up the JSON formatting
            answers = questions.map(() => rawText.trim());
        }

        // 🔥 ADDED AI TRACKING LOGIC HERE 🔥
        try {
            // 1. Find which company owns this report
            const report = await prisma.report.findUnique({
                where: { id: id },
                select: { companyId: true }
            });

            // 2. Add +1 to that company's AI usage counter
            if (report && report.companyId) {
                await prisma.company.update({
                    where: { id: report.companyId },
                    data: { aiUsageCount: { increment: 1 } }
                });
            }
        } catch (trackingError) {
            console.error("Failed to track AI usage, but continuing with response:", trackingError);
            // We wrap this in a try/catch so if the tracking fails, the user still gets their AI answers!
        }
        // 🔥 END OF TRACKING LOGIC 🔥

        res.status(200).json({ answers });
    } catch (error) {
        console.error("AI Auto-Fill Error:", error);
        res.status(500).json({ error: "Failed to generate AI answers" });
    }
};
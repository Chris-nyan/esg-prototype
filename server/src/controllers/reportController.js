const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const nodemailer = require("nodemailer");
const crypto = require("crypto");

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
        const report = await prisma.report.create({
            data: {
                surveyId,
                framework,
                type,
                name,
                periodFrom: new Date(periodFrom),
                periodTo: new Date(periodTo)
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
    // 🔥 THE FIX: Grab 'id' from the URL params and assign it to reportId
    const { id: reportId } = req.params;
    const { disclosureId, answer } = req.body;

    try {
        const response = await prisma.disclosureResponse.upsert({
            where: {
                reportId_disclosureId: { reportId, disclosureId }
            },
            update: { answer },
            create: { reportId, disclosureId, answer }
        });
        res.json(response);
    } catch (error) {
        console.error("Database save error:", error); // This will now log in your terminal if it fails!
        res.status(500).json({ error: "Failed to save response" });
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

        // ✅ CHECK report exists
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

        const file = bucket.file(`reports/${reportId}/${Date.now()}-${fileName}`);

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

        const {
            introduction,
            blockchainLog,
            evidenceDocs,
            contentIndex
        } = req.body;

        const updated = await prisma.report.update({
            where: { id },
            data: {
                introduction,
                blockchainLog,
                evidenceDocs,
                contentIndex,
                status: "configuring"
            }
        });

        res.json(updated);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to update content" });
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
            orderBy: {
                createdAt: 'desc' // Shows the newest reports at the top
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
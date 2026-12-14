const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Tenant isolation for routes that take a record id. Use with router.param() so every route with
// that parameter is covered automatically. Must run after verifyToken.
// SUPER_ADMIN may access any company's records (admin portal). Anyone else gets 404 for records
// outside their company — 404 rather than 403 so ids of other companies can't be probed.

const notFound = (res, what) => res.status(404).json({ error: `${what} not found` });

// Older records may predate companyId stamping: fall back to the owning survey's company.
const reportCompanyId = (report) => report.companyId || (report.survey && report.survey.companyId) || null;

exports.ownReportParam = async(req, res, next, id) => {
    try {
        const report = await prisma.report.findUnique({
            where: { id },
            select: { id: true, companyId: true, survey: { select: { companyId: true } } },
        });
        if (!report) return notFound(res, 'Report');
        if (req.user.role !== 'SUPER_ADMIN' && reportCompanyId(report) !== req.user.companyId) return notFound(res, 'Report');
        req.ownedReport = report;
        next();
    } catch (err) {
        next(err);
    }
};

exports.ownSurveyParam = async(req, res, next, id) => {
    try {
        const survey = await prisma.survey.findUnique({ where: { id }, select: { id: true, companyId: true } });
        if (!survey) return notFound(res, 'Survey');
        if (req.user.role !== 'SUPER_ADMIN' && survey.companyId !== req.user.companyId) return notFound(res, 'Survey');
        req.ownedSurvey = survey;
        next();
    } catch (err) {
        next(err);
    }
};

exports.ownRecipientParam = async(req, res, next, id) => {
    try {
        const recipient = await prisma.surveyRecipient.findUnique({ where: { id }, select: { id: true, survey: { select: { companyId: true } } } });
        if (!recipient) return notFound(res, 'Recipient');
        if (req.user.role !== 'SUPER_ADMIN' && recipient.survey.companyId !== req.user.companyId) return notFound(res, 'Recipient');
        next();
    } catch (err) {
        next(err);
    }
};

// For handlers that receive a report id outside the URL path (query/body).
exports.userOwnsReport = async(user, reportId) => {
    if (!reportId) return false;
    const report = await prisma.report.findUnique({
        where: { id: String(reportId) },
        select: { companyId: true, survey: { select: { companyId: true } } },
    });
    if (!report) return false;
    return user.role === 'SUPER_ADMIN' || reportCompanyId(report) === user.companyId;
};

exports.userOwnsSurvey = async(user, surveyId) => {
    if (!surveyId) return false;
    const survey = await prisma.survey.findUnique({ where: { id: String(surveyId) }, select: { companyId: true } });
    if (!survey) return false;
    return user.role === 'SUPER_ADMIN' || survey.companyId === user.companyId;
};

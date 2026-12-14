const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const { trialInfo } = require('../utils/access');
const { emails } = require('../utils/mailer');

const prisma = new PrismaClient();

// Called daily by Cloud Scheduler with header `x-cron-secret: $CRON_SECRET`.
const authorized = (req) => {
    const expected = process.env.CRON_SECRET;
    const got = req.get('x-cron-secret') || '';
    return Boolean(expected) && got.length === expected.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected));
};

// Reminder stages: 1 = 7 days left, 2 = 2 days left, 3 = trial ended.
const stageFor = ({ onTrial, daysLeft, trialExpired }) => {
    if (trialExpired) return 3;
    if (onTrial && daysLeft <= 2) return 2;
    if (onTrial && daysLeft <= 7) return 1;
    return 0;
};

// POST /api/internal/trial-reminders
exports.sendTrialReminders = async(req, res) => {
    if (!authorized(req)) return res.status(401).json({ error: 'Unauthorized' });

    const now = new Date();
    const companies = await prisma.company.findMany({
        where: { signupSource: 'self_serve', subscriptionStatus: 'none', trialEndsAt: { not: null }, trialReminderStage: { lt: 3 } },
        include: { users: { where: { role: 'COMPANY_ADMIN', emailVerifiedAt: { not: null } }, select: { email: true, language: true } } },
    });

    const sent = [];
    for (const company of companies) {
        const info = trialInfo(company, now);
        const stage = stageFor(info);
        if (stage <= company.trialReminderStage) continue;
        try {
            for (const admin of company.users) {
                await emails.trialReminder({ to: admin.email, lang: admin.language, companyName: company.name, daysLeft: info.onTrial ? info.daysLeft : 0 });
            }
            await prisma.company.update({ where: { id: company.id }, data: { trialReminderStage: stage } });
            sent.push({ company: company.id, stage, recipients: company.users.length });
        } catch (err) {
            console.error(`Trial reminder failed for ${company.id}:`, err.message);
        }
    }
    res.json({ checked: companies.length, sent });
};

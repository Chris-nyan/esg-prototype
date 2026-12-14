const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { TRIAL } = require('../config/plans');
const { newToken, hashToken } = require('../utils/tokens');
const { emails } = require('../utils/mailer');
const { LANGS } = require('../utils/emailStrings');
const langOf = (v) => (LANGS.includes(v) ? v : null);

const prisma = new PrismaClient();

const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;
const normalizeEmail = (e) => String(e || '').trim().toLowerCase();
const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const passwordProblem = (pw) => (!pw || pw.length < 8 ? 'Password must be at least 8 characters long.' : null);

// Session JWT + the fields the client stores after login.
const sessionFor = (user, company) => ({
    token: jwt.sign({ userId: user.id, email: user.email, role: user.role, companyId: user.companyId }, process.env.JWT_SECRET, { expiresIn: '1d' }),
    userId: user.id,
    role: user.role,
    companyId: user.companyId,
    name: user.name || null,
    // Self-serve company admins see onboarding until they finish or skip it.
    needsOnboarding: Boolean(company && company.signupSource === 'self_serve' && !company.onboardedAt && user.role === 'COMPANY_ADMIN'),
});

// Case-insensitive lookup (older accounts may have mixed-case emails).
const findUserByEmail = (email) => prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });

const issueToken = async(userId, type, ttlMs) => {
    const token = newToken();
    await prisma.authToken.updateMany({ where: { userId, type, usedAt: null }, data: { usedAt: new Date() } }); // one live token per type
    await prisma.authToken.create({ data: { userId, type, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + ttlMs) } });
    return token;
};

const consumeToken = async(token, type) => {
    const record = await prisma.authToken.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
    if (!record || record.type !== type || record.usedAt || record.expiresAt < new Date()) return null;
    await prisma.authToken.update({ where: { id: record.id }, data: { usedAt: new Date() } });
    return record.user;
};

// POST /api/auth/signup  { name, email, password, companyName, industry?, country? }
// Self-serve: creates the company (on a free trial) and its first COMPANY_ADMIN, then emails a verification link.
exports.signup = async(req, res) => {
    const name = String(req.body.name || '').trim();
    const email = normalizeEmail(req.body.email);
    const companyName = String(req.body.companyName || '').trim();
    const { password, industry, country } = req.body;
    const language = langOf(req.body.lang) || 'en';

    if (!name || !companyName) return res.status(400).json({ error: 'Your name and company name are required.' });
    if (!isEmail(email)) return res.status(400).json({ error: 'Please enter a valid work email.' });
    const pwErr = passwordProblem(password);
    if (pwErr) return res.status(400).json({ error: pwErr });

    try {
        if (await findUserByEmail(email)) {
            return res.status(409).json({ code: 'EMAIL_TAKEN', error: 'An account with this email already exists. Sign in or reset your password.' });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const company = await prisma.company.create({
            data: {
                name: companyName,
                industry: industry ? String(industry).slice(0, 120) : null,
                country: country ? String(country).slice(0, 80) : null,
                signupSource: 'self_serve',
                trialEndsAt: new Date(Date.now() + TRIAL.days * 86400000),
                aiUsageLimit: TRIAL.aiUsageLimit,
                users: { create: { email, name, passwordHash, role: 'COMPANY_ADMIN', language } },
            },
            include: { users: true },
        });
        const user = company.users[0];

        let emailSent = true;
        try {
            await emails.verifyEmail({ to: email, name, lang: language, token: await issueToken(user.id, 'verify_email', VERIFY_TTL_MS) });
        } catch (err) {
            emailSent = false;
            console.error('Signup: verification email failed:', err.message);
        }

        res.status(201).json({ ok: true, email, emailSent });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
};

// POST /api/auth/verify-email  { token }  -> logs the user in
exports.verifyEmail = async(req, res) => {
    try {
        const user = await consumeToken(req.body.token, 'verify_email');
        if (!user) return res.status(400).json({ code: 'INVALID_TOKEN', error: 'This link is invalid or has expired. Request a new one.' });

        const verified = user.emailVerifiedAt ? user : await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } });
        const company = verified.companyId ? await prisma.company.findUnique({ where: { id: verified.companyId } }) : null;
        res.json(sessionFor(verified, company));
    } catch (error) {
        console.error('Verify email error:', error);
        res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
};

// POST /api/auth/resend-verification  { email }  (always 200: doesn't reveal whether an account exists)
exports.resendVerification = async(req, res) => {
    try {
        const user = await findUserByEmail(normalizeEmail(req.body.email));
        if (user && !user.emailVerifiedAt) {
            await emails.verifyEmail({ to: user.email, name: user.name, lang: langOf(req.body.lang) || user.language, token: await issueToken(user.id, 'verify_email', VERIFY_TTL_MS) });
        }
    } catch (error) {
        console.error('Resend verification error:', error.message);
    }
    res.json({ ok: true });
};

// POST /api/auth/forgot-password  { email }  (always 200)
exports.forgotPassword = async(req, res) => {
    try {
        const user = await findUserByEmail(normalizeEmail(req.body.email));
        if (user) await emails.resetPassword({ to: user.email, lang: langOf(req.body.lang) || user.language, token: await issueToken(user.id, 'reset_password', RESET_TTL_MS) });
    } catch (error) {
        console.error('Forgot password error:', error.message);
    }
    res.json({ ok: true });
};

// POST /api/auth/reset-password  { token, password }  -> logs the user in
exports.resetPassword = async(req, res) => {
    const pwErr = passwordProblem(req.body.password);
    if (pwErr) return res.status(400).json({ error: pwErr });
    try {
        const user = await consumeToken(req.body.token, 'reset_password');
        if (!user) return res.status(400).json({ code: 'INVALID_TOKEN', error: 'This link is invalid or has expired. Request a new one.' });

        // Following the emailed link also proves they own the address.
        const updated = await prisma.user.update({
            where: { id: user.id },
            data: { passwordHash: await bcrypt.hash(req.body.password, 12), emailVerifiedAt: user.emailVerifiedAt || new Date() },
        });
        const company = updated.companyId ? await prisma.company.findUnique({ where: { id: updated.companyId } }) : null;
        res.json(sessionFor(updated, company));
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
};

exports.login = async(req, res) => {
    const { email, password } = req.body;
    try {
        const user = await findUserByEmail(normalizeEmail(email));
        if (!user) return res.status(401).json({ message: 'Invalid credentials.' });

        const isPasswordCorrect = await bcrypt.compare(String(password || ''), user.passwordHash);
        if (!isPasswordCorrect) return res.status(401).json({ message: 'Invalid credentials.' });

        if (!user.emailVerifiedAt) {
            return res.status(403).json({ code: 'EMAIL_NOT_VERIFIED', email: user.email, message: 'Please confirm your email first. Check your inbox for the link.' });
        }

        // Remember the language they use, so later emails (e.g. trial reminders) match it.
        const lang = langOf(req.body.lang);
        if (lang && lang !== user.language) await prisma.user.update({ where: { id: user.id }, data: { language: lang } });

        // 🔥 CHRIS'S DATA RECOVERY 🔥
        if (user.companyId) {
            await prisma.survey.updateMany({ where: { userId: user.id, companyId: null }, data: { companyId: user.companyId } });
            await prisma.esgMetric.updateMany({ where: { userId: user.id, companyId: null }, data: { companyId: user.companyId } });

            const userSurveys = await prisma.survey.findMany({ where: { companyId: user.companyId }, select: { id: true } });
            const surveyIds = userSurveys.map(s => s.id);
            if (surveyIds.length > 0) {
                await prisma.report.updateMany({ where: { surveyId: { in: surveyIds }, companyId: null }, data: { companyId: user.companyId } });
            }
        }

        const company = user.companyId ? await prisma.company.findUnique({ where: { id: user.companyId } }) : null;
        res.status(200).json(sessionFor(user, company));
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Something went wrong.' });
    }
};

// GET /api/company/usage
exports.getMyCompanyUsage = async(req, res) => {
    try {
        // req.user.companyId comes from your verifyToken middleware!
        const company = await prisma.company.findUnique({
            where: { id: req.user.companyId },
            select: { aiUsageCount: true, aiUsageLimit: true }
        });

        if (!company) return res.status(404).json({ error: "Company not found" });

        res.status(200).json(company);
    } catch (error) {
        console.error("Fetch Usage Error:", error);
        res.status(500).json({ error: "Failed to fetch AI usage" });
    }
};

// PUT /api/auth/update-profile
exports.updateProfile = async(req, res) => {
    const { email, currentPassword, newPassword } = req.body;
    const userId = req.user.userId; // Provided by your verifyToken middleware

    try {
        // 1. Fetch the user from DB
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) return res.status(404).json({ error: "User not found" });

        const updateData = {};

        // 2. Handle Email Update
        if (email && email !== user.email) {
            // Check if new email is already taken by someone else
            const emailExists = await prisma.user.findUnique({ where: { email } });
            if (emailExists) {
                return res.status(400).json({ error: "This email is already registered to another account." });
            }
            updateData.email = email;
        }

        // 3. Handle Password Update
        if (newPassword) {
            if (!currentPassword) {
                return res.status(400).json({ error: "You must provide your current password to set a new one." });
            }

            // Verify current password is correct
            const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
            if (!isMatch) {
                return res.status(401).json({ error: "The current password you entered is incorrect." });
            }

            // Hash the new password
            updateData.passwordHash = await bcrypt.hash(newPassword, 12);
        }

        // 4. If nothing to update, just return
        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ error: "No changes provided." });
        }

        // 5. Save changes to Database
        await prisma.user.update({
            where: { id: userId },
            data: updateData
        });

        res.status(200).json({ message: "Account settings updated successfully!" });

    } catch (error) {
        console.error("Update Profile Error:", error);
        res.status(500).json({ error: "Internal server error. Please try again later." });
    }
};
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { seatLimitFor } = require('../config/plans');
const { ASSIGNABLE_ROLES } = require('./teamController');
const { newToken, hashToken } = require('../utils/tokens');
const { emails } = require('../utils/mailer');
const { LANGS } = require('../utils/emailStrings');
const langOf = (v) => (LANGS.includes(v) ? v : null);

const prisma = new PrismaClient();
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const normalizeEmail = (e) => String(e || '').trim().toLowerCase();

const requireCompanyAdmin = (req, res) => {
    if (req.user.role === 'COMPANY_ADMIN' && req.user.companyId) return true;
    res.status(403).json({ error: 'Only company admins can manage invitations.' });
    return false;
};

// Seats used = members + pending (unexpired, unaccepted) invitations.
const seatsUsed = async(companyId) => {
    const [members, pending] = await Promise.all([
        prisma.user.count({ where: { companyId } }),
        prisma.invitation.count({ where: { companyId, acceptedAt: null, expiresAt: { gt: new Date() } } }),
    ]);
    return members + pending;
};

// --- Company admin: /api/team/invitations ---

// GET — pending invitations
exports.listInvitations = async(req, res) => {
    if (!requireCompanyAdmin(req, res)) return;
    const invitations = await prisma.invitation.findMany({
        where: { companyId: req.user.companyId, acceptedAt: null, expiresAt: { gt: new Date() } },
        select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
    });
    res.json(invitations);
};

// POST { email, role }
exports.createInvitation = async(req, res) => {
    if (!requireCompanyAdmin(req, res)) return;
    const email = normalizeEmail(req.body.email);
    const role = req.body.role || 'USER';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email.' });
    if (!ASSIGNABLE_ROLES.includes(role)) return res.status(400).json({ error: 'Role must be USER or COMPANY_ADMIN.' });

    try {
        const company = await prisma.company.findUnique({ where: { id: req.user.companyId } });
        if (await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } })) {
            return res.status(409).json({ error: 'This person already has a RecyGlo account.' });
        }
        const limit = seatLimitFor(company);
        if (await seatsUsed(company.id) >= limit) {
            return res.status(403).json({ code: 'SEAT_LIMIT', error: `Your plan includes ${limit} team members. Upgrade to invite more.` });
        }

        // Replace any earlier pending invite for the same email.
        await prisma.invitation.deleteMany({ where: { companyId: company.id, email, acceptedAt: null } });
        const token = newToken();
        const invitation = await prisma.invitation.create({
            data: { companyId: company.id, email, role, tokenHash: hashToken(token), invitedById: req.user.userId, expiresAt: new Date(Date.now() + INVITE_TTL_MS) },
            select: { id: true, email: true, role: true, expiresAt: true, createdAt: true },
        });

        try {
            // The invitee's language is unknown: use the inviter's current one.
            const inviter = await prisma.user.findUnique({ where: { id: req.user.userId }, select: { language: true } });
            const lang = langOf(req.body.lang) || (inviter && inviter.language) || 'en';
            await emails.invitation({ to: email, companyName: company.name, inviterEmail: req.user.email, role, token, lang });
        } catch (err) {
            console.error('Invitation email failed:', err.message);
            await prisma.invitation.delete({ where: { id: invitation.id } });
            return res.status(502).json({ error: "We couldn't send the invitation email. Please try again." });
        }
        res.status(201).json(invitation);
    } catch (error) {
        console.error('Create invitation error:', error);
        res.status(500).json({ error: 'Failed to create invitation.' });
    }
};

// DELETE /:id — revoke
exports.revokeInvitation = async(req, res) => {
    if (!requireCompanyAdmin(req, res)) return;
    const result = await prisma.invitation.deleteMany({ where: { id: req.params.id, companyId: req.user.companyId, acceptedAt: null } });
    if (!result.count) return res.status(404).json({ error: 'Invitation not found.' });
    res.json({ ok: true });
};

// --- Public: /api/invitations/:token ---

const findOpenInvitation = (token) => prisma.invitation.findFirst({
    where: { tokenHash: hashToken(token), acceptedAt: null, expiresAt: { gt: new Date() } },
    include: { company: { select: { id: true, name: true, logoUrl: true } } },
});

// GET — what the accept page shows
exports.getInvitation = async(req, res) => {
    const inv = await findOpenInvitation(req.params.token);
    if (!inv) return res.status(404).json({ code: 'INVALID_TOKEN', error: 'This invitation is invalid or has expired. Ask your admin for a new one.' });
    res.json({ email: inv.email, role: inv.role, companyName: inv.company.name, companyLogo: inv.company.logoUrl });
};

// POST { name, password } — creates the account (email verified by the invite link) and logs in
exports.acceptInvitation = async(req, res) => {
    const name = String(req.body.name || '').trim();
    const { password } = req.body;
    if (!name) return res.status(400).json({ error: 'Please enter your name.' });
    if (!password || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters long.' });

    try {
        const inv = await findOpenInvitation(req.params.token);
        if (!inv) return res.status(404).json({ code: 'INVALID_TOKEN', error: 'This invitation is invalid or has expired. Ask your admin for a new one.' });
        if (await prisma.user.findFirst({ where: { email: { equals: inv.email, mode: 'insensitive' } } })) {
            return res.status(409).json({ error: 'An account with this email already exists. Sign in instead.' });
        }

        const [user] = await prisma.$transaction([
            prisma.user.create({
                data: { email: inv.email, name, passwordHash: await bcrypt.hash(password, 12), role: inv.role, companyId: inv.companyId, emailVerifiedAt: new Date(), language: langOf(req.body.lang) || 'en' },
            }),
            prisma.invitation.update({ where: { id: inv.id }, data: { acceptedAt: new Date() } }),
        ]);

        const token = jwt.sign({ userId: user.id, email: user.email, role: user.role, companyId: user.companyId }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.status(201).json({ token, userId: user.id, role: user.role, companyId: user.companyId, name: user.name, needsOnboarding: false });
    } catch (error) {
        console.error('Accept invitation error:', error);
        res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
};

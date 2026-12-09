const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { seatLimitFor } = require('../config/plans');
const prisma = new PrismaClient();

// Only company admins manage the team, and they can only hand out company-level roles
// (never SUPER_ADMIN). Returns false after sending the error response.
const ASSIGNABLE_ROLES = ['USER', 'COMPANY_ADMIN'];
const requireCompanyAdmin = (req, res) => {
    if (req.user.role === 'COMPANY_ADMIN' && req.user.companyId) return true;
    res.status(403).json({ error: 'Forbidden', message: 'Only company admins can manage team members.' });
    return false;
};
const validRole = (role) => role === undefined || role === null || role === '' || ASSIGNABLE_ROLES.includes(role);
exports.ASSIGNABLE_ROLES = ASSIGNABLE_ROLES;

// GET /api/team
exports.getTeamMembers = async(req, res) => {
    try {
        const users = await prisma.user.findMany({
            where: { companyId: req.user.companyId },
            select: { id: true, email: true, role: true, createdAt: true },
            orderBy: { createdAt: 'asc' }
        });
        res.status(200).json(users);
    } catch (error) {
        console.error("Fetch Team Error:", error);
        res.status(500).json({ error: "Failed to fetch team members" });
    }
};

// POST /api/team
exports.addTeamMember = async(req, res) => {
    const { email, password, role } = req.body;
    const companyId = req.user.companyId;

    if (!requireCompanyAdmin(req, res)) return;
    if (!validRole(role)) return res.status(400).json({ error: 'Invalid role', message: 'Role must be USER or COMPANY_ADMIN.' });
    if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required" });
    }

    try {
        const company = await prisma.company.findUnique({ where: { id: companyId } });
        const limit = seatLimitFor(company);
        const pendingInvites = await prisma.invitation.count({ where: { companyId, acceptedAt: null, expiresAt: { gt: new Date() } } });
        const userCount = await prisma.user.count({ where: { companyId } });
        if (userCount + pendingInvites >= limit) {
            return res.status(403).json({
                error: "Limit Reached",
                message: `Your company has reached its limit of ${limit} users. Please upgrade your plan to add more.`
            });
        }

        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.status(400).json({ error: "Email taken", message: "A user with this email already exists." });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const newUser = await prisma.user.create({
            data: {
                email,
                passwordHash,
                role: role || 'USER',
                companyId: companyId,
                emailVerifiedAt: new Date() // added directly by their company admin
            },
            select: { id: true, email: true, role: true, createdAt: true }
        });

        res.status(201).json({ message: "Team member added successfully", user: newUser });
    } catch (error) {
        console.error("Add Team Member Error:", error);
        res.status(500).json({ error: "Failed to add team member" });
    }
};

// 🔥 NEW: UPDATE /api/team/:id
exports.updateTeamMember = async(req, res) => {
    const { id } = req.params;
    const { email, role, password } = req.body;
    const companyId = req.user.companyId;

    if (!requireCompanyAdmin(req, res)) return;
    if (!validRole(role)) return res.status(400).json({ error: 'Invalid role', message: 'Role must be USER or COMPANY_ADMIN.' });

    try {
        // Ensure the user being edited belongs to the requester's company
        const targetUser = await prisma.user.findFirst({
            where: { id: id, companyId: companyId }
        });

        if (!targetUser) {
            return res.status(404).json({ error: "User not found in your company" });
        }

        const updateData = { email };
        if (role) updateData.role = role;

        // If a new password was provided, hash it
        if (password && password.trim() !== "") {
            updateData.passwordHash = await bcrypt.hash(password, 12);
        }

        const updatedUser = await prisma.user.update({
            where: { id: id },
            data: updateData,
            select: { id: true, email: true, role: true }
        });

        res.status(200).json({ message: "User updated successfully", user: updatedUser });
    } catch (error) {
        console.error("Update Team Error:", error);
        res.status(500).json({ error: "Failed to update team member" });
    }
};

// 🔥 NEW: DELETE /api/team/:id
exports.deleteTeamMember = async(req, res) => {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const requesterId = req.user.userId; // From verifyToken middleware

    if (!requireCompanyAdmin(req, res)) return;

    try {
        // 1. Prevent self-deletion
        if (id === requesterId) {
            return res.status(400).json({ error: "Self-deletion blocked", message: "You cannot delete your own account." });
        }

        // 2. Ensure the user belongs to the company
        const targetUser = await prisma.user.findFirst({
            where: { id: id, companyId: companyId }
        });

        if (!targetUser) {
            return res.status(404).json({ error: "User not found" });
        }

        // 3. Delete
        await prisma.user.delete({
            where: { id: id }
        });

        res.status(200).json({ message: "User removed successfully" });
    } catch (error) {
        console.error("Delete Team Error:", error);
        res.status(500).json({ error: "Failed to delete team member" });
    }
};
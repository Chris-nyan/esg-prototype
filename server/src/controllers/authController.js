const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

exports.register = async(req, res) => {
    const { email, password, role, companyId } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters long.' });

    try {
        const existingUser = await prisma.user.findUnique({ where: { email } });
        if (existingUser) return res.status(400).json({ message: 'User with this email already exists.' });

        const passwordHash = await bcrypt.hash(password, 12);
        const user = await prisma.user.create({
            data: { email, passwordHash, role: role || 'USER', companyId: companyId || null },
        });

        res.status(201).json({ message: 'User created successfully!', userId: user.id });
    } catch (error) {
        res.status(500).json({ message: 'Something went wrong.', error: error.message });
    }
};

exports.login = async(req, res) => {
    const { email, password } = req.body;
    try {
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return res.status(401).json({ message: 'Invalid credentials.' });

        const isPasswordCorrect = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordCorrect) return res.status(401).json({ message: 'Invalid credentials.' });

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

        const token = jwt.sign({ userId: user.id, email: user.email, role: user.role, companyId: user.companyId },
            process.env.JWT_SECRET, { expiresIn: '1d' }
        );

        res.status(200).json({ token, userId: user.id, role: user.role, companyId: user.companyId });
    } catch (error) {
        res.status(500).json({ message: 'Something went wrong.', error: error.message });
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
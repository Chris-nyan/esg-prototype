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
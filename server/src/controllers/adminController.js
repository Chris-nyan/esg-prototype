// src/controllers/adminController.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

// GET /api/admin/dashboard
exports.getDashboardStats = async(req, res) => {
        try {
            const totalCompanies = await prisma.company.count();
            const totalUsers = await prisma.user.count();
            const totalReports = await prisma.report.count();

            // Fetch recent activity (last 5 users created)
            const recentUsers = await prisma.user.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: { company: true }
            });

            const recentActivity = recentUsers.map(u => ({
                            msg: `New user ${u.email} registered ${u.company ? `under ${u.company.name}` : ''}`,
            time: new Date(u.createdAt).toLocaleDateString()
        }));

        res.status(200).json({
            stats: {
                companies: totalCompanies,
                users: totalUsers,
                reports: totalReports,
                usage: "Active" // Placeholder for platform usage
            },
            recentActivity
        });
    } catch (error) {
        console.error("Dashboard Error:", error);
        res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
};

// GET /api/admin/companies
exports.getCompanies = async (req, res) => {
    try {
        const companies = await prisma.company.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: { users: true } // Counts how many users each company has
                }
            }
        });

        // Format for frontend
        const formattedCompanies = companies.map(c => ({
            id: c.id,
            name: c.name,
            plan: c.plan || 'Standard',
            users: c._count.users,
            status: c.subscriptionStatus || 'none', // Stripe subscription status
            currentPeriodEnd: c.currentPeriodEnd,
            joined: new Date(c.createdAt).toLocaleDateString()
        }));

        res.status(200).json(formattedCompanies);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch companies' });
    }
};

// GET /api/admin/users
exports.getUsers = async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            orderBy: { createdAt: 'desc' },
            include: { company: true } // Fetch the company name alongside the user
        });

        // Format for frontend
        const formattedUsers = users.map(u => ({
            id: u.id,
            email: u.email,
            role: u.role,
            company: u.company ? u.company.name : "RecyGlo Admin",
            status: "Active"
        }));

        res.status(200).json(formattedUsers);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch users' });
    }
};

// POST /api/admin/companies
exports.createCompany = async (req, res) => {
    const { companyName, plan, adminEmail, adminPassword } = req.body;

    if (!companyName || !adminEmail || !adminPassword) {
        return res.status(400).json({ error: "Missing required fields" });
    }

    try {
        // 1. Check if the email is already taken
        const existingUser = await prisma.user.findUnique({ where: { email: adminEmail } });
        if (existingUser) {
            return res.status(400).json({ error: "User with this email already exists" });
        }

        // 2. Hash the password for the new client
        const hashedPassword = await bcrypt.hash(adminPassword, 12);

        // 3. Create the Company AND the User at the exact same time using Prisma nested writes
        const newCompany = await prisma.company.create({
            data: {
                name: companyName,
                plan: plan || 'standard',
                users: {
                    create: {
                        email: adminEmail,
                        passwordHash: hashedPassword,
                        role: 'COMPANY_ADMIN', // They are the boss of their own company
                        emailVerifiedAt: new Date() // created by RecyGlo staff: no email verification step
                    }
                }
            },
            include: {
                _count: { select: { users: true } }
            }
        });

        // 4. Format the response for the React table
        const formattedCompany = {
            id: newCompany.id,
            name: newCompany.name,
            plan: newCompany.plan,
            users: newCompany._count.users,
            status: "Active", 
            joined: new Date(newCompany.createdAt).toLocaleDateString()
        };

        res.status(201).json({ message: "Company created successfully!", company: formattedCompany });
    } catch (error) {
        console.error("Create Company Error:", error);
        res.status(500).json({ error: "Failed to create company" });
    }
};

// PUT /api/admin/companies/:id
exports.updateCompany = async (req, res) => {
    const { id } = req.params;
    const { name, plan } = req.body;

    try {
        const updatedCompany = await prisma.company.update({
            where: { id },
            data: { 
                name: name,
                plan: plan
            }
        });

        res.status(200).json({ 
            message: "Company updated successfully!", 
            company: updatedCompany 
        });
    } catch (error) {
        console.error("Update Company Error:", error);
        res.status(500).json({ error: "Failed to update company" });
    }
};

// DELETE /api/admin/companies/:id
exports.deleteCompany = async (req, res) => {
    const { id } = req.params;

    try {
        // 🔥 SAFE DELETE: We use a transaction to clean up everything owned by this company
        // so Prisma doesn't throw a Foreign Key constraint crash!
        await prisma.$transaction([
            prisma.esgMetric.deleteMany({ where: { companyId: id } }),
            
            // Delete all the users associated with this company
            prisma.user.deleteMany({ where: { companyId: id } }),
            
            // Note: If you want to permanently delete all their Surveys and Reports too, 
            // you would add those deleteMany commands here. But keeping them around 
            // without a companyId might be safer for your records!

            // Finally, delete the company itself
            prisma.company.delete({ where: { id } })
        ]);

        res.status(200).json({ message: "Company deleted successfully!" });
    } catch (error) {
        console.error("Delete Company Error:", error);
        res.status(500).json({ error: "Failed to delete company. It may still be linked to existing surveys or reports." });
    }
};

// GET /api/admin/companies/:id
exports.getCompanyDetails = async (req, res) => {
    const { id } = req.params;
    
    try {
        const company = await prisma.company.findUnique({
            where: { id },
            include: {
                users: {
                    select: { id: true, email: true, role: true, createdAt: true }
                },
                reports: {
                    orderBy: { createdAt: 'desc' },
                    select: { id: true, name: true, framework: true, status: true, createdAt: true }
                },
                surveys: {
                    select: { id: true }
                }
            }
        });

        if (!company) return res.status(404).json({ error: "Company not found" });

        // Figure out which frameworks they use
        const frameworksUsed = [...new Set(company.reports.map(r => r.framework.toUpperCase()))];

        res.status(200).json({
            ...company,
            frameworksUsed,
            totalSurveys: company.surveys.length,
            aiUsage: `${company.aiUsageCount || 0} Generations`
        });
    } catch (error) {
        console.error("Company Details Error:", error);
        res.status(500).json({ error: "Failed to fetch company details" });
    }
};
// backend/controllers/dashboardController.js
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.getDashboardSummary = async(req, res) => {
    try {
        // 1. STAKEHOLDER ENGAGEMENT
        const respondedRecipients = await prisma.surveyRecipient.count({ where: { isSubmitted: true } });
        const pendingRecipients = await prisma.surveyRecipient.count({ where: { isSubmitted: false } });

        // 2. ACTIVE REPORTS & PROGRESS
        const reportsRaw = await prisma.report.findMany({
            orderBy: { createdAt: 'desc' },
            take: 5,
            include: { responses: true }
        });

        let griCompleted = 0;
        let griTotal = 0;
        let sasbCompleted = 0;
        let sasbTotal = 0;

        // Calculate Real Chart Data (Last 6 Months)
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const currentMonth = new Date().getMonth();
        const trendData = [];

        for (let i = 5; i >= 0; i--) {
            let m = currentMonth - i;
            if (m < 0) m += 12;
            trendData.push({ name: monthNames[m], gri: 0, sasb: 0, monthIndex: m });
        }

        const activeReports = reportsRaw.map(report => {
            const total = report.responses.length;
            const completed = report.responses.filter(r => r.isCompleted || r.isOmitted).length;
            const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

            // 🔥 FIXED: Using a safe ternary operator instead of optional chaining
            const fw = report.framework ? report.framework.toLowerCase() : '';

            if (fw === 'gri') {
                griTotal += total;
                griCompleted += completed;
            } else if (fw === 'sasb') {
                sasbTotal += total;
                sasbCompleted += completed;
            }

            const reportMonth = new Date(report.createdAt).getMonth();
            const trendItem = trendData.find(t => t.monthIndex === reportMonth);
            if (trendItem) {
                if (fw === 'gri') trendItem.gri += total;
                if (fw === 'sasb') trendItem.sasb += total;
            }

            return {
                id: report.id,
                name: report.name,
                // 🔥 FIXED: Using a safe ternary operator instead of optional chaining
                framework: report.framework ? report.framework.toUpperCase() : "N/A",
                progress,
                compliance: report.complianceLevel || "Pending",
                status: report.status === 'completed' ? 'Completed' : report.status === 'in_review' ? 'In Review' : 'Data Collection'
            };
        });

        // 3. TOP KPIs (Safely checking if esgMetric exists)
        const activeReportsCount = await prisma.report.count({ where: { status: { not: 'completed' } } });
        const dataPointsExtracted = prisma.esgMetric ? await prisma.esgMetric.count() : 0;

        // 4. RECENT ACTIVITY
        const recentReports = await prisma.report.findMany({ orderBy: { createdAt: 'desc' }, take: 2 });
        const recentSurveys = await prisma.survey.findMany({ orderBy: { createdAt: 'desc' }, take: 2 });

        const activityFeed = [
            ...recentReports.map(r => ({
                id: `rep-${r.id}`,
                user: "Admin",
                action: `created the "${r.name}" report`,
                time: r.createdAt,
                type: "report"
            })),
            ...recentSurveys.map(s => ({
                id: `sur-${s.id}`,
                user: "Admin",
                action: `launched Materiality Survey "${s.title}"`,
                time: s.createdAt,
                type: "survey"
            }))
        ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 4);

        const formattedActivity = activityFeed.map(act => ({
            ...act,
            time: new Date(act.time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        }));

        res.json({
            stats: {
                activeReports: activeReportsCount,
                dataPoints: dataPointsExtracted,
                complianceScore: "92%",
                pendingSurveys: pendingRecipients
            },
            stakeholderData: [
                { name: 'Responded', value: respondedRecipients },
                { name: 'Pending', value: pendingRecipients }
            ],
            frameworkProgress: {
                gri: { completed: griCompleted, total: griTotal, percentage: griTotal ? Math.round((griCompleted / griTotal) * 100) : 0 },
                sasb: { completed: sasbCompleted, total: sasbTotal, percentage: sasbTotal ? Math.round((sasbCompleted / sasbTotal) * 100) : 0 }
            },
            activeReports,
            recentActivity: formattedActivity,
            trendData
        });

    } catch (error) {
        console.error("Dashboard Error:", error);
        res.status(500).json({ error: "Failed to fetch dashboard data" });
    }
};
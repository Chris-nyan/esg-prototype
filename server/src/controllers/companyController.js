const { PrismaClient } = require('@prisma/client');
const { Storage } = require('@google-cloud/storage');
const { getMyCompanyUsage } = require('./authController');

const prisma = new PrismaClient();

// Same bucket + key as report evidence uploads (bucket is public-read; CORS allows the Firebase site).
const BUCKET = 'esg-report-uploads-2026';
const LOGO_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'image/webp': 'webp' };

let bucket;
const getBucket = () => {
    if (!bucket) bucket = new Storage({ keyFilename: 'gcp-key.json' }).bucket(BUCKET);
    return bucket;
};

const publicPrefix = () => `https://storage.googleapis.com/${BUCKET}/companies/`;

// Signed PUT URL for a company logo. The browser uploads straight to GCS, then calls saveLogo.
const createLogoUpload = async(companyId, fileType) => {
    const ext = LOGO_TYPES[fileType];
    if (!ext) {
        const err = new Error('Logo must be a PNG, JPG, SVG or WebP image.');
        err.status = 400;
        throw err;
    }
    const file = getBucket().file(`companies/${companyId}/logo-${Date.now()}.${ext}`);
    const [uploadUrl] = await file.getSignedUrl({
        version: 'v4',
        action: 'write',
        expires: Date.now() + 10 * 60 * 1000,
        contentType: fileType,
    });
    return { uploadUrl, publicUrl: `https://storage.googleapis.com/${BUCKET}/${file.name}` };
};

// Only accept logo URLs that point at this company's folder in our bucket (or null to remove).
const saveLogo = async(companyId, logoUrl) => {
    if (logoUrl !== null && (typeof logoUrl !== 'string' || !logoUrl.startsWith(`${publicPrefix()}${companyId}/`))) {
        const err = new Error('Invalid logo URL.');
        err.status = 400;
        throw err;
    }
    return prisma.company.update({ where: { id: companyId }, data: { logoUrl }, select: { id: true, logoUrl: true } });
};

const handle = (fn) => async(req, res) => {
    try {
        await fn(req, res);
    } catch (error) {
        if (!error.status) console.error('Company logo error:', error);
        res.status(error.status || 500).json({ error: error.status ? error.message : 'Something went wrong.' });
    }
};

const requireCompanyAdmin = (req, res) => {
    if (req.user.role === 'COMPANY_ADMIN' && req.user.companyId) return true;
    res.status(403).json({ error: 'Only company admins can change the company logo.' });
    return false;
};

// --- Company admin (own company): /api/company ---
exports.getMyCompanyUsage = getMyCompanyUsage;

exports.getMyLogoUploadUrl = handle(async(req, res) => {
    if (!requireCompanyAdmin(req, res)) return;
    res.json(await createLogoUpload(req.user.companyId, req.query.fileType));
});

exports.updateMyLogo = handle(async(req, res) => {
    if (!requireCompanyAdmin(req, res)) return;
    res.json(await saveLogo(req.user.companyId, req.body.logoUrl === undefined ? null : req.body.logoUrl));
});

// --- Super admin (any company): /api/admin/companies/:id ---
exports.getCompanyLogoUploadUrl = handle(async(req, res) => {
    const company = await prisma.company.findUnique({ where: { id: req.params.id }, select: { id: true } });
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    res.json(await createLogoUpload(company.id, req.query.fileType));
});

exports.updateCompanyLogo = handle(async(req, res) => {
    const company = await prisma.company.findUnique({ where: { id: req.params.id }, select: { id: true } });
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    res.json(await saveLogo(company.id, req.body.logoUrl === undefined ? null : req.body.logoUrl));
});

// --- Onboarding (company admin, own company) ---

// PATCH /api/company/profile  { name?, industry?, country? }
exports.updateMyProfile = handle(async(req, res) => {
    if (!requireCompanyAdmin(req, res)) return;
    const data = {};
    if (typeof req.body.name === 'string' && req.body.name.trim()) data.name = req.body.name.trim().slice(0, 160);
    if (typeof req.body.industry === 'string') data.industry = req.body.industry.trim().slice(0, 120) || null;
    if (typeof req.body.country === 'string') data.country = req.body.country.trim().slice(0, 80) || null;
    const company = await prisma.company.update({
        where: { id: req.user.companyId },
        data,
        select: { id: true, name: true, industry: true, country: true, logoUrl: true, onboardedAt: true },
    });
    res.json(company);
});

// GET /api/company/profile
exports.getMyProfile = handle(async(req, res) => {
    if (!req.user.companyId) return res.status(404).json({ error: 'No company for this account.' });
    const company = await prisma.company.findUnique({
        where: { id: req.user.companyId },
        select: { id: true, name: true, industry: true, country: true, logoUrl: true, onboardedAt: true, signupSource: true },
    });
    res.json(company);
});

// POST /api/company/onboarding/complete  (finish or skip)
exports.completeOnboarding = handle(async(req, res) => {
    if (!requireCompanyAdmin(req, res)) return;
    await prisma.company.update({ where: { id: req.user.companyId }, data: { onboardedAt: new Date() } });
    res.json({ ok: true });
});

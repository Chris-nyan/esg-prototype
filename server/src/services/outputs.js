// Server-side output builder. Every paid file (report PDF/PowerPoint, carbon PDF/Excel,
// survey and ESG data Excel) is produced here, after the price check and before the charge,
// so a file can't be obtained without paying for it. The builders are generated from the
// client sources into src/renderers (see client/scripts/build-renderers.mjs).
const { PrismaClient } = require('@prisma/client');
const R = require('../renderers/renderers.cjs');
const disclosureMap = require('../renderers/disclosures.json');
const reportController = require('../controllers/reportController');
const carbon = require('../modules/carbon/controller');
const { enabledFor } = require('../modules/carbon/access');

const prisma = new PrismaClient();

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const PDF = 'application/pdf';

// Run an existing route handler and capture its JSON (same data the app shows on screen).
const callHandler = (fn, req) => new Promise((resolve, reject) => {
    const res = {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(data) {
            if (this.statusCode >= 400) { const e = new Error((data && data.error) || 'Request failed'); e.status = this.statusCode; reject(e); } else resolve(data);
        },
        setHeader() {},
    };
    Promise.resolve(fn(req, res, (err) => reject(err || new Error('Unexpected next()')))).catch(reject);
});

const safeName = (s, fallback) => (String(s || fallback).replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().replace(/\s+/g, '_').slice(0, 80) || fallback);
const LANGS = ['en', 'th', 'vi', 'ko', 'my', 'ms'];

// Build the file for { refType, refId, format, options }. Returns { buffer, contentType, filename }.
const buildOutput = async(user, { refType, refId, format, options = {} }) => {
    const base = { user, query: {}, body: {} };

    if (refType === 'report') {
        const report = await callHandler(reportController.getFullReport, { ...base, params: { id: refId } });
        if (format === 'pdf') {
            return { buffer: await R.renderReportPdf({ report, disclosureMap }), contentType: PDF, filename: `${safeName(report.name, 'Report')}.pdf` };
        }
        if (format === 'pptx') {
            const audience = ['internal', 'compliance', 'external'].includes(options.audience) ? options.audience : 'compliance';
            const pptxLayout = ['corporate', 'modern', 'minimalist'].includes(options.pptxLayout) ? options.pptxLayout : 'corporate';
            return { buffer: await R.renderReportPptx({ report, disclosureMap, audience, pptxLayout }), contentType: PPTX, filename: `${safeName(report.name, 'ESG_Report')}.pptx` };
        }
    }

    if (refType === 'carbon_inventory') {
        const company = await prisma.company.findUnique({ where: { id: user.companyId } });
        if (user.role !== 'SUPER_ADMIN' && !enabledFor(company).enabled) {
            const e = new Error('The carbon footprint module is not included in your plan.'); e.status = 403; e.code = 'CARBON_NOT_IN_PLAN'; throw e;
        }
        const req = { ...base, params: { invId: refId } };
        const [inventory, sites, entities, checks] = await Promise.all([
            callHandler(carbon.getInventory, req), callHandler(carbon.listSites, req), callHandler(carbon.listEntities, req), callHandler(carbon.checks, req),
        ]);
        const lang = LANGS.includes(options.lang) ? options.lang : 'en';
        if (format === 'pdf') {
            const buffer = await R.renderCarbonPdf({ lang, companyName: company.name, inventory, sites, entities, checks });
            return { buffer, contentType: PDF, filename: `GHG-inventory-${inventory.year}-${lang}.pdf` };
        }
        if (format === 'xlsx') {
            const [acts, changes] = await Promise.all([callHandler(carbon.listActivities, req), callHandler(carbon.changes, req)]);
            const buffer = R.renderCarbonXlsx({ lang, inventory, companyName: company.name, acts, sites, checks, changes });
            return { buffer, contentType: XLSX, filename: `GHG-inventory-${inventory.year}-auditor.xlsx` };
        }
    }

    if (refType === 'survey' && format === 'xlsx') {
        const recipients = await prisma.surveyRecipient.findMany({ where: { surveyId: refId }, orderBy: { email: 'asc' } });
        return { buffer: R.renderSurveyXlsx({ recipients }), contentType: XLSX, filename: 'survey_responses.xlsx' };
    }

    if (refType === 'data_hub' && format === 'xlsx') {
        const metrics = await prisma.esgMetric.findMany({ where: { companyId: user.companyId }, orderBy: { createdAt: 'desc' } });
        return { buffer: R.renderDataHubXlsx({ metrics }), contentType: XLSX, filename: `esg-data-${new Date().toISOString().slice(0, 10)}.xlsx` };
    }

    const e = new Error('Unknown output type.'); e.status = 400; throw e;
};

module.exports = { buildOutput };

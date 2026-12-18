// Paid files are built on the server: every output type downloads as a real file, credits are
// charged once per version, and there is no way to get a file without the charge.
const { PrismaClient } = require('@prisma/client');

const p = new PrismaClient();
const API = process.env.TEST_API;
let pass = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + ' ' + x); } };
const call = async (m, u, b, t) => {
  const r = await fetch(API + u, { method: m, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: b ? JSON.stringify(b) : undefined });
  const ct = r.headers.get('content-type') || '';
  let d = null;
  if (ct.includes('json')) { try { d = await r.json(); } catch { /* empty */ } } else d = Buffer.from(await r.arrayBuffer());
  return { status: r.status, data: d, headers: r.headers };
};
const isPdf = (r) => r.status === 200 && Buffer.isBuffer(r.data) && r.data.slice(0, 5).toString() === '%PDF-';
const isZip = (r) => r.status === 200 && Buffer.isBuffer(r.data) && r.data.slice(0, 2).toString() === 'PK'; // xlsx and pptx are zip files
const charged = (r) => Number(r.headers.get('x-credits-charged'));
const output = (tok, refType, refId, format, options) => call('POST', '/api/credits/output', { refType, refId, format, options }, tok);

(async () => {
  const tok = (await call('POST', '/api/auth/login', { email: 'chris@recyglo.com', password: 'password123' })).data.token;
  const me = await p.user.findUnique({ where: { email: 'chris@recyglo.com' } });
  const co = me.companyId;
  const balance = async () => (await call('GET', '/api/credits', null, tok)).data.balance;
  const start = await balance();
  check('company on Pro with 60,000 credits', start === 60000, String(start));

  console.log('ESG report');
  const ind = await p.industry.upsert({ where: { name: 'Outputs test' }, update: {}, create: { name: 'Outputs test' } });
  const sv = await p.survey.create({ data: { userId: me.id, companyId: co, industryId: ind.id } });
  const rep = await p.report.create({ data: { surveyId: sv.id, companyId: co, framework: 'gri', type: 'standard', name: 'Outputs Report', periodFrom: new Date('2026-01-01'), periodTo: new Date('2026-12-31') } });
  await p.disclosureResponse.create({ data: { reportId: rep.id, disclosureId: '2-1', answer: 'Acme Co\n\nPublic company\n\nBangkok', isCompleted: true } });
  let r = await output(tok, 'report', rep.id, 'pdf');
  check('report PDF built on the server', isPdf(r), String(r.status));
  check('report PDF charged 1,000', charged(r) === 1000 && (await balance()) === start - 1000);
  check('file name from the report', /Outputs_Report\.pdf/.test(r.headers.get('content-disposition') || ''));
  r = await output(tok, 'report', rep.id, 'pdf');
  check('re-download of the same version is free', isPdf(r) && charged(r) === 0);
  r = await output(tok, 'report', rep.id, 'pptx', { audience: 'external', pptxLayout: 'modern' });
  check('report PowerPoint built on the server (charged separately)', isZip(r) && charged(r) === 1000);
  await p.report.update({ where: { id: rep.id }, data: { name: 'รายงานความยั่งยืน', language: 'th' } });
  r = await output(tok, 'report', rep.id, 'pdf');
  check('changed report (Thai) is a new version: built and charged', isPdf(r) && charged(r) === 1000);

  console.log('Survey and ESG data');
  await p.surveyRecipient.createMany({ data: [{ surveyId: sv.id, email: 'a@x.test', name: 'A', isSubmitted: true, submittedAt: new Date() }, { surveyId: sv.id, email: 'b@x.test' }] });
  r = await output(tok, 'survey', sv.id, 'xlsx');
  check('survey Excel built on the server', isZip(r) && charged(r) === 500);
  await p.esgMetric.create({ data: { userId: me.id, companyId: co, metricKey: 'Electricity', value: '1200', unit: 'MWh', year: 2026 } });
  r = await output(tok, 'data_hub', null, 'xlsx');
  check('ESG data Excel built on the server', isZip(r) && charged(r) === 500);

  console.log('Carbon inventory');
  const site = (await call('POST', '/api/carbon/sites', { name: 'Bangkok HQ', country: 'TH', siteType: 'office' }, tok)).data;
  const inv = (await call('POST', '/api/carbon/inventories', { year: 2026, baseYear: 2026 }, tok)).data;
  await call('POST', `/api/carbon/inventories/${inv.id}/activities`, { siteId: site.id, month: 1, sourceType: 'electricity', quantity: 20000, unit: 'kWh' }, tok);
  await call('POST', `/api/carbon/inventories/${inv.id}/activities`, { siteId: site.id, month: 2, sourceType: 'stationary_fuel', itemKey: 'diesel', quantity: 1000, unit: 'L' }, tok);
  r = await output(tok, 'carbon_inventory', inv.id, 'pdf', { lang: 'th' });
  check('carbon PDF (Thai) built on the server', isPdf(r) && charged(r) === 1000, r.status === 200 ? '' : JSON.stringify(r.data));
  r = await output(tok, 'carbon_inventory', inv.id, 'xlsx', { lang: 'en' });
  check('carbon auditor Excel built on the server', isZip(r) && charged(r) === 500, r.status === 200 ? '' : JSON.stringify(r.data));

  console.log('No file without paying');
  check('old charge-only endpoint is gone', (await call('POST', '/api/credits/charge', { refType: 'report', refId: rep.id, format: 'pdf' }, tok)).status === 404);
  check('no token -> 401', (await call('POST', '/api/credits/output', { refType: 'report', refId: rep.id, format: 'pdf' })).status === 401);
  const other = await p.company.create({ data: { name: 'Other Co', users: { create: { email: `other${Date.now()}@x.test`, passwordHash: me.passwordHash, role: 'COMPANY_ADMIN', emailVerifiedAt: new Date() } } }, include: { users: true } });
  const otherTok = (await call('POST', '/api/auth/login', { email: other.users[0].email, password: 'password123' })).data.token;
  check("another company can't download my report (404)", (await output(otherTok, 'report', rep.id, 'pdf')).status === 404);
  check("another company can't download my carbon inventory (404)", (await output(otherTok, 'carbon_inventory', inv.id, 'pdf')).status === 404);
  await p.company.update({ where: { id: co }, data: { creditBalance: 100 } });
  await p.report.update({ where: { id: rep.id }, data: { name: 'Outputs Report v3' } });
  r = await output(tok, 'report', rep.id, 'pdf');
  check('not enough credits -> 402 and no file', r.status === 402 && r.data && r.data.code === 'INSUFFICIENT_CREDITS');
  check('balance untouched after a refused download', (await p.company.findUnique({ where: { id: co } })).creditBalance === 100);
  check('unknown format -> 400', (await output(tok, 'report', rep.id, 'docx')).status === 400);

  console.log(`\n${pass} passed, ${fail} failed`);
  await p.$disconnect();
  process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error('CRASH', e); await p.$disconnect(); process.exit(1); });

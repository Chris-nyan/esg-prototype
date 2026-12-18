const path = require('path');
const { PrismaClient } = require('@prisma/client');
const API = process.env.TEST_API; const prisma = new PrismaClient();
let pass = 0, fail = 0;
const check = (n, c, x = '') => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + ' ' + x); } };
const call = async (m, u, b, t) => { const r = await fetch(API + u, { method: m, headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: b ? JSON.stringify(b) : undefined }); let d = null; const ct = r.headers.get('content-type') || ''; if (ct.includes('json')) { try { d = await r.json(); } catch {} } else { d = Buffer.from(await r.arrayBuffer()); } return { status: r.status, data: d, headers: r.headers }; };
(async () => {
  const seedAdmin = await prisma.user.findFirst({ where: { role: 'COMPANY_ADMIN' } }) || await prisma.user.findFirst({ where: { companyId: { not: null } } });
  const A = (await call('POST', '/api/auth/login', { email: seedAdmin.email, password: 'password123' })).data;
  check('company user logs in (' + A.role + ')', !!A.token);
  if (A.role !== 'COMPANY_ADMIN') await prisma.user.update({ where: { id: seedAdmin.id }, data: { role: 'COMPANY_ADMIN' } });
  const tok = (await call('POST', '/api/auth/login', { email: seedAdmin.email, password: 'password123' })).data.token;
  // second company (attacker)
  const other = await prisma.company.create({ data: { name: 'Other Co', users: { create: { email: 'other' + Date.now() + '@x.test', passwordHash: (await prisma.user.findUnique({ where: { id: seedAdmin.id } })).passwordHash, role: 'COMPANY_ADMIN', emailVerifiedAt: new Date() } } }, include: { users: true } });
  const B = (await call('POST', '/api/auth/login', { email: other.users[0].email, password: 'password123' })).data.token;

  console.log('Module access');
  check('status: enabled (CARBON_PLANS default all)', (await call('GET', '/api/carbon/status', null, tok)).data.enabled === true);
  check('no token -> 401', (await call('GET', '/api/carbon/sites')).status === 401);
  const factors = (await call('GET', '/api/carbon/factors', null, tok)).data;
  check('factor library seeded (5 fuels, 8 gases, TH grid)', factors.length === 14, String(factors.length));
  check('TH grid factor flagged for review', factors.find((f) => f.key === 'grid' && f.region === 'TH').needsReview === true);

  console.log('Sites & inventory');
  const s1 = (await call('POST', '/api/carbon/sites', { name: 'Bangkok HQ', country: 'TH' }, tok)).data;
  const s2 = (await call('POST', '/api/carbon/sites', { name: 'Yangon plant', country: 'MM' }, tok)).data;
  check('sites created', !!s1.id && !!s2.id);
  const inv = (await call('POST', '/api/carbon/inventories', { year: 2026, baseYear: 2026, baseYearNote: 'First full year of data', intensityLabel: 'THB million revenue', intensityValue: 250 }, tok)).data;
  check('inventory created', inv.name === 'GHG inventory 2026' && inv.gwpSet === 'AR5');
  check('duplicate year -> 409', (await call('POST', '/api/carbon/inventories', { year: 2026 }, tok)).status === 409);

  console.log('Activities & calculations');
  const add = (b) => call('POST', `/api/carbon/inventories/${inv.id}/activities`, b, tok);
  let r = await add({ siteId: s1.id, month: 1, sourceType: 'stationary_fuel', itemKey: 'diesel', quantity: 1000, unit: 'L' });
  check('diesel 1000 L stationary = 2,685.3 kg CO2e', r.status === 201 && Math.abs(r.data.co2eKg - 2685.3) < 0.1, JSON.stringify(r.data).slice(0, 200));
  r = await add({ siteId: s1.id, month: 1, sourceType: 'electricity', quantity: 20000, unit: 'kWh' });
  check('20,000 kWh TH grid = 9,998 kg, scope 2', r.status === 201 && Math.abs(r.data.co2eKg - 9998) < 0.01 && r.data.scope === 2);
  r = await add({ siteId: s1.id, month: 2, sourceType: 'refrigerant', itemKey: 'R-410A', quantity: 3, unit: 'kg', dataQuality: 'estimated' });
  check('3 kg R-410A = 5,772 kg', r.status === 201 && r.data.co2eKg === 5772);
  r = await add({ siteId: s1.id, month: 2, sourceType: 'mobile_fuel', itemKey: 'gasoline', quantity: 500, unit: 'L' });
  check('500 L gasoline vehicles ≈ 1,165 kg', r.status === 201 && Math.abs(r.data.co2eKg - 1164.97) < 0.5, String(r.data && r.data.co2eKg));
  r = await add({ siteId: s2.id, month: 1, sourceType: 'electricity', quantity: 1000, unit: 'kWh' });
  check('Myanmar site without grid factor -> 400', r.status === 400 && /grid factor/i.test(r.data.error), JSON.stringify(r.data));
  await call('PATCH', `/api/carbon/sites/${s2.id}`, { gridFactor: 0.6, gridFactorSource: 'National grid factor (test)' }, tok);
  r = await add({ siteId: s2.id, month: 1, sourceType: 'electricity', quantity: 1000, unit: 'kWh' });
  check('after site grid factor 0.6 -> 600 kg', r.status === 201 && r.data.co2eKg === 600);
  check('wrong unit rejected', (await add({ siteId: s1.id, month: 3, sourceType: 'stationary_fuel', itemKey: 'diesel', quantity: 5, unit: 'kWh' })).status === 400);
  check('bad month rejected', (await add({ siteId: s1.id, month: 13, sourceType: 'electricity', quantity: 5, unit: 'kWh' })).status === 400);

  const sum = (await call('GET', `/api/carbon/inventories/${inv.id}`, null, tok)).data.summary;
  const s1kg = 2685.3 + 5772 + 1164.97;
  check('scope 1 total', Math.abs(sum.byScope[1] - s1kg) < 1, String(sum.byScope[1]));
  check('scope 2 total = 10,598', Math.abs(sum.byScope[2] - 10598) < 0.01, String(sum.byScope[2]));
  check('completeness grid has both sites', sum.completeness.length === 2 && sum.completeness[0].months[0].hasElectricity === true);
  check('intensity computed', Math.abs(sum.intensity.tPerUnit - (sum.totalKg / 1000 / 250)) < 1e-9);
  check('needsReview flagged (TH grid)', sum.needsReview === true);

  console.log('Isolation & permissions');
  check('other company cannot read inventory', (await call('GET', `/api/carbon/inventories/${inv.id}`, null, B)).status === 404);
  check('other company cannot add activity', (await call('POST', `/api/carbon/inventories/${inv.id}/activities`, { siteId: s1.id, month: 1, sourceType: 'electricity', quantity: 1, unit: 'kWh' }, B)).status === 404);
  check('other company cannot use our site in their inventory', (await (async () => { const bi = (await call('POST', '/api/carbon/inventories', { year: 2026 }, B)).data; return (await call('POST', `/api/carbon/inventories/${bi.id}/activities`, { siteId: s1.id, month: 1, sourceType: 'electricity', quantity: 1, unit: 'kWh' }, B)).status; })()) === 400);
  check('other company sees no sites of ours', (await call('GET', '/api/carbon/sites', null, B)).data.length === 0);

  console.log('GRI 305 + lock');
  check('GRI 305 needs a locked inventory (409)', (await call('GET', `/api/carbon/inventories/${inv.id}/gri305`, null, tok)).status === 409);
  check('lock', (await call('POST', `/api/carbon/inventories/${inv.id}/lock`, null, tok)).data.status === 'locked');
  check('locked: adding data -> 409', (await add({ siteId: s1.id, month: 3, sourceType: 'electricity', quantity: 5, unit: 'kWh' })).status === 409);
  const g = (await call('GET', `/api/carbon/inventories/${inv.id}/gri305`, null, tok)).data;
  const A305 = g.answers;
  check('305-1 Scope 1 answer', /^11,622\.27 tCO2e|^11,622\.\d\d tCO2e/.test(A305['Gross direct (Scope 1) GHG emissions in metric tons of CO2 equivalent']) || A305['Gross direct (Scope 1) GHG emissions in metric tons of CO2 equivalent'].startsWith((s1kg / 1000).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')), A305['Gross direct (Scope 1) GHG emissions in metric tons of CO2 equivalent']);
  check('305-2 Scope 2 answer', A305['Gross location-based energy indirect (Scope 2) GHG emissions in metric tons of CO2 equivalent'].startsWith('10.60 tCO2e'), A305['Gross location-based energy indirect (Scope 2) GHG emissions in metric tons of CO2 equivalent']);
  check('gases incl. HFCs', A305['Gases included in the calculation whether CO2, CH4, N2O, HFCs, PFCs, sf6, nf3, or all'] === 'CO2, CH4, N2O, HFCs.');
  check('base year filled', A305['Base year for the calculation, if applicable, including:'] === '2026.');
  check('intensity filled', /tCO2e per THB million revenue/.test(A305['GHG emissions intensity ratio for the organization']));
  check('no blank lines inside answers', Object.values(A305).every((v) => !/\n\n/.test(v)));
  check('unlock', (await call('POST', `/api/carbon/inventories/${inv.id}/unlock`, { reason: 'test correction' }, tok)).data.status === 'draft');

  console.log('Roles');
  const userEmail = 'member' + Date.now() + '@x.test';
  await prisma.user.create({ data: { email: userEmail, passwordHash: (await prisma.user.findUnique({ where: { id: seedAdmin.id } })).passwordHash, role: 'USER', companyId: seedAdmin.companyId, emailVerifiedAt: new Date() } });
  const U = (await call('POST', '/api/auth/login', { email: userEmail, password: 'password123' })).data.token;
  check('member can add data', (await call('POST', `/api/carbon/inventories/${inv.id}/activities`, { siteId: s1.id, month: 4, sourceType: 'electricity', quantity: 100, unit: 'kWh' }, U)).status === 201);
  check('member cannot lock', (await call('POST', `/api/carbon/inventories/${inv.id}/lock`, null, U)).status === 403);
  check('member cannot create sites', (await call('POST', '/api/carbon/sites', { name: 'x' }, U)).status === 403);

  console.log('Plan gating');
  const co = await prisma.company.findUnique({ where: { id: seedAdmin.companyId } });
  check('site with data cannot be deleted (409)', (await call('DELETE', `/api/carbon/sites/${s1.id}`, null, tok)).status === 409);
  check('company delete cascades carbon data', await (async () => { const c = await prisma.company.create({ data: { name: 'Temp' } }); const st = await prisma.carbonSite.create({ data: { companyId: c.id, name: 'T' } }); const iv = await prisma.carbonInventory.create({ data: { companyId: c.id, name: 'x', periodStart: new Date(), periodEnd: new Date() } }); await prisma.carbonActivity.create({ data: { inventoryId: iv.id, companyId: c.id, siteId: st.id, month: 1, sourceType: 'electricity', itemKey: 'grid', quantity: 1, unit: 'kWh', scope: 2, co2eKg: 1, calc: {} } }); await prisma.company.delete({ where: { id: c.id } }); return (await prisma.carbonSite.count({ where: { companyId: c.id } })) === 0; })());
  console.log(`\n${pass} passed, ${fail} failed`); await prisma.$disconnect(); process.exit(fail ? 1 : 0);
})().catch(async (e) => { console.error('CRASH', e); await prisma.$disconnect(); process.exit(1); });

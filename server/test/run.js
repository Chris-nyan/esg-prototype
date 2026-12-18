#!/usr/bin/env node
// End-to-end test runner: for each suite, reset a throwaway Postgres database, seed it, start the
// API server and run the suite against it over HTTP.
//
//   TEST_DATABASE_URL=postgresql://user@127.0.0.1:5432/esg_test npm test
//   npm test -- outputs credits        (run only some suites)
//
// Safety: refuses any database that isn't on localhost (or the CI service host "postgres"), and
// overrides every setting from server/.env so a test can never reach production, Stripe or Gemini.
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DB = process.env.TEST_DATABASE_URL;
if (!DB) { console.error('Set TEST_DATABASE_URL to a throwaway local Postgres database.'); process.exit(2); }
const host = (() => { try { return new URL(DB).hostname; } catch { return ''; } })();
if (!['localhost', '127.0.0.1', 'postgres'].includes(host)) {
    console.error(`Refusing to run: TEST_DATABASE_URL host "${host}" is not local. Tests wipe the database.`);
    process.exit(2);
}

const PORT = Number(process.env.TEST_PORT || 8099);
const SMTP_PORT = Number(process.env.TEST_SMTP_PORT || 2526);
const MAIL_LOG = path.join(os.tmpdir(), `esg-test-mail-${process.pid}.log`);

// Every key the app reads from .env, with a safe test value (dotenv never overrides set vars).
const BASE_ENV = {
    DATABASE_URL: DB,
    PORT: String(PORT),
    JWT_SECRET: 'test-only-secret',
    EMAIL_HOST: '127.0.0.1', EMAIL_PORT: String(SMTP_PORT), EMAIL_USER: 'test', EMAIL_PASS: 'test', EMAIL_FROM: 'test@example.test',
    CLIENT_URL: 'http://localhost:5173',
    GEMINI_API_KEY: '',
    STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '',
    STRIPE_PRICE_STANDARD: 'price_test_standard', STRIPE_PRICE_PRO: 'price_test_pro', STRIPE_LEGACY_PRICE_MAP: '',
    BILLING_ENFORCED: '', CRON_SECRET: 'test-cron', TRIAL_DAYS: '14', CARBON_PLANS: '', GCS_BUCKET: 'test-bucket-not-used',
};
// Blank anything else that exists in a local server/.env, so it can't leak into tests.
try {
    for (const line of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split('\n')) {
        const m = /^([A-Z0-9_]+)=/.exec(line);
        if (m && !(m[1] in BASE_ENV)) BASE_ENV[m[1]] = '';
    }
} catch { /* no local .env (CI) */ }

const giveCompanyPro = `
  const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient();
  (async () => { const u = await p.user.findUnique({ where: { email: 'chris@recyglo.com' } });
    await p.company.update({ where: { id: u.companyId }, data: { compPlanKey: 'pro', compPlanUntil: new Date(Date.now() + 30 * 864e5) } });
    await p.$disconnect(); })();`;

const SUITES = [
    { name: 'credits', file: 'e2e/credits.test.js', setup: giveCompanyPro },
    { name: 'carbon', file: 'e2e/carbon.test.js', setup: giveCompanyPro, env: { CARBON_PLANS: 'all' } },
    { name: 'phase-a', file: 'e2e/phase-a.test.js', setup: giveCompanyPro },
    { name: 'outputs', file: 'e2e/outputs.test.js', setup: giveCompanyPro },
];

const childEnv = (extra = {}) => ({ ...process.env, ...BASE_ENV, ...extra, TEST_API: `http://127.0.0.1:${PORT}`, TEST_MAIL_LOG: MAIL_LOG });
const run = (cmd, args, env) => execFileSync(cmd, args, { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });

const startServer = (env) => new Promise((resolve, reject) => {
    const srv = spawn(process.execPath, ['src/server.js'], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '';
    const timer = setTimeout(() => { srv.kill(); reject(new Error(`server did not start:\n${log}`)); }, 30000);
    const onData = (d) => { log += d; if (/Server running/i.test(log)) { clearTimeout(timer); resolve(srv); } };
    srv.stdout.on('data', onData);
    srv.stderr.on('data', onData);
    srv.on('exit', (code) => { clearTimeout(timer); reject(new Error(`server exited (${code}):\n${log}`)); });
});

(async () => {
    const only = process.argv.slice(2);
    const suites = only.length ? SUITES.filter((s) => only.includes(s.name)) : SUITES;
    fs.writeFileSync(MAIL_LOG, '');
    const sink = spawn(process.execPath, [path.join(__dirname, 'smtp-sink.js'), MAIL_LOG, String(SMTP_PORT)], { stdio: 'ignore' });
    const results = [];
    try {
        for (const suite of suites) {
            const env = childEnv(suite.env);
            process.stdout.write(`\n=== ${suite.name}: resetting database… `);
            run('npx', ['prisma', 'migrate', 'reset', '--force', '--skip-seed', '--skip-generate'], env);
            run(process.execPath, ['prisma/seed.js'], env);
            if (suite.setup) run(process.execPath, ['-e', suite.setup], env);
            console.log('ok');
            const srv = await startServer(env);
            const code = await new Promise((resolve) => {
                const t = spawn(process.execPath, [path.join(__dirname, suite.file)], { cwd: ROOT, env, stdio: 'inherit' });
                t.on('exit', resolve);
            });
            srv.removeAllListeners('exit');
            srv.kill();
            results.push([suite.name, code === 0]);
        }
    } finally {
        sink.kill();
        fs.rmSync(MAIL_LOG, { force: true });
    }
    console.log('\nSummary');
    for (const [name, ok] of results) console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${name}`);
    process.exit(results.every(([, ok]) => ok) ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });

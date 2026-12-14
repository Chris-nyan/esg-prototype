const nodemailer = require('nodemailer');
const { STRINGS, pickLang, fill } = require('./emailStrings');

// Shared SMTP transport (same EMAIL_* settings the survey and report emails use).
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: Number(process.env.EMAIL_PORT) === 465,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
});

const clientUrl = () => (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

const escapeHtml = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

// Simple branded layout: heading, paragraphs, one button, fallback link. Text comes from emailStrings.
const layout = ({ lang, brand, heading, paragraphs = [], buttonText, buttonUrl, fallback, footer }) => `<!doctype html>
<html lang="${escapeHtml(lang)}"><body style="margin:0;background:#f3f7f4;font-family:Arial,Helvetica,'Noto Sans Thai','Noto Sans Myanmar','Malgun Gothic',sans-serif;color:#13261e">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f7f4;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
        <tr><td style="background:#1F4335;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold">${escapeHtml(brand)}</td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 16px;font-size:22px;line-height:1.35;color:#13261e">${escapeHtml(heading)}</h1>
          ${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#33463d">${escapeHtml(p)}</p>`).join('')}
          ${buttonUrl ? `<p style="margin:24px 0"><a href="${escapeHtml(buttonUrl)}" style="display:inline-block;background:#1F4335;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:10px">${escapeHtml(buttonText)}</a></p>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#6b7c74">${escapeHtml(fallback)}<br><span style="word-break:break-all">${escapeHtml(buttonUrl)}</span></p>` : ''}
        </td></tr>
        <tr><td style="padding:16px 28px;border-top:1px solid #e3ebe6;font-size:12px;color:#6b7c74">${escapeHtml(footer)}</td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

const send = async({ to, lang, subject, ...content }) => {
    const L = STRINGS[pickLang(lang)];
    const full = { lang: pickLang(lang), brand: L.brand, fallback: L.fallback, footer: L.footer, ...content };
    const text = [full.heading, ...(full.paragraphs || []), full.buttonUrl ? `${full.buttonText}: ${full.buttonUrl}` : '', full.footer]
        .filter(Boolean).join('\n\n');
    return transporter.sendMail({ from: process.env.EMAIL_FROM, to, subject, text, html: layout(full) });
};

// Each email takes `lang` (en/th/vi/ko/my/ms; anything else falls back to English).
const emails = {
    verifyEmail: ({ to, name, token, lang }) => {
        const T = STRINGS[pickLang(lang)].verify;
        return send({
            to, lang,
            subject: T.subject,
            heading: name ? fill(T.heading, { name }) : T.headingNoName,
            paragraphs: T.body,
            buttonText: T.button,
            buttonUrl: `${clientUrl()}/verify-email/${token}`,
        });
    },
    resetPassword: ({ to, token, lang }) => {
        const T = STRINGS[pickLang(lang)].reset;
        return send({
            to, lang,
            subject: T.subject,
            heading: T.heading,
            paragraphs: T.body,
            buttonText: T.button,
            buttonUrl: `${clientUrl()}/reset-password/${token}`,
        });
    },
    invitation: ({ to, companyName, inviterEmail, role, token, lang }) => {
        const T = STRINGS[pickLang(lang)].invite;
        const vars = { company: companyName, inviter: inviterEmail || T.colleague };
        return send({
            to, lang,
            subject: fill(T.subject, vars),
            heading: fill(T.heading, vars),
            paragraphs: [fill(role === 'COMPANY_ADMIN' ? T.bodyAdmin : T.bodyMember, vars), T.expires],
            buttonText: T.button,
            buttonUrl: `${clientUrl()}/accept-invite/${token}`,
        });
    },
    trialReminder: ({ to, companyName, daysLeft, lang }) => {
        const T = STRINGS[pickLang(lang)].trial;
        const vars = { company: companyName, days: daysLeft };
        const kind = daysLeft <= 0 ? 'Ended' : daysLeft === 1 ? 'LeftOne' : 'Left';
        return send({
            to, lang,
            subject: fill(T[`subject${kind}`], vars),
            heading: fill(T[`heading${kind}`], vars),
            paragraphs: T[`body${kind}`].map((p) => fill(p, vars)),
            buttonText: T.button,
            buttonUrl: `${clientUrl()}/app/billing`,
        });
    },
};

module.exports = { emails, clientUrl };

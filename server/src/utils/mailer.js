const nodemailer = require('nodemailer');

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

// Simple branded layout: heading, paragraphs, one button, fallback link.
const layout = ({ heading, paragraphs = [], buttonText, buttonUrl, footer }) => `<!doctype html>
<html><body style="margin:0;background:#f3f7f4;font-family:Arial,Helvetica,sans-serif;color:#13261e">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f7f4;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
        <tr><td style="background:#1F4335;padding:20px 28px;color:#ffffff;font-size:18px;font-weight:bold">RecyGlo ESG Platform</td></tr>
        <tr><td style="padding:28px">
          <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#13261e">${escapeHtml(heading)}</h1>
          ${paragraphs.map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#33463d">${escapeHtml(p)}</p>`).join('')}
          ${buttonUrl ? `<p style="margin:24px 0"><a href="${escapeHtml(buttonUrl)}" style="display:inline-block;background:#1F4335;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:10px">${escapeHtml(buttonText)}</a></p>
          <p style="margin:0;font-size:12px;line-height:1.5;color:#6b7c74">If the button doesn't work, copy this link into your browser:<br><span style="word-break:break-all">${escapeHtml(buttonUrl)}</span></p>` : ''}
        </td></tr>
        <tr><td style="padding:16px 28px;border-top:1px solid #e3ebe6;font-size:12px;color:#6b7c74">${escapeHtml(footer || "You're receiving this because of activity on your RecyGlo ESG Platform account.")}</td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;

const send = async({ to, subject, ...content }) => {
    const text = [content.heading, ...(content.paragraphs || []), content.buttonUrl ? `${content.buttonText}: ${content.buttonUrl}` : '']
        .filter(Boolean).join('\n\n');
    return transporter.sendMail({ from: process.env.EMAIL_FROM, to, subject, text, html: layout(content) });
};

const emails = {
    verifyEmail: ({ to, name, token }) => send({
        to,
        subject: 'Confirm your email for RecyGlo ESG Platform',
        heading: `Welcome${name ? `, ${name}` : ''}!`,
        paragraphs: ['Please confirm your email address to activate your ESG workspace and start your free trial.', 'This link expires in 24 hours.'],
        buttonText: 'Confirm email',
        buttonUrl: `${clientUrl()}/verify-email/${token}`,
    }),
    resetPassword: ({ to, token }) => send({
        to,
        subject: 'Reset your RecyGlo ESG Platform password',
        heading: 'Reset your password',
        paragraphs: ['We received a request to reset your password. Choose a new one with the button below.', "This link expires in 1 hour. If you didn't ask for this, you can ignore this email."],
        buttonText: 'Choose a new password',
        buttonUrl: `${clientUrl()}/reset-password/${token}`,
    }),
    invitation: ({ to, companyName, inviterEmail, role, token }) => send({
        to,
        subject: `You're invited to ${companyName} on RecyGlo ESG Platform`,
        heading: `Join ${companyName}`,
        paragraphs: [`${inviterEmail || 'Your colleague'} invited you to join ${companyName}'s ESG workspace as ${role === 'COMPANY_ADMIN' ? 'an admin' : 'a team member'}.`, 'This invitation expires in 7 days.'],
        buttonText: 'Accept invitation',
        buttonUrl: `${clientUrl()}/accept-invite/${token}`,
    }),
    trialReminder: ({ to, companyName, daysLeft }) => send({
        to,
        subject: daysLeft > 0 ? `Your RecyGlo trial ends in ${daysLeft} day${daysLeft === 1 ? '' : 's'}` : 'Your RecyGlo trial has ended',
        heading: daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? '' : 's'} left in your trial` : 'Your free trial has ended',
        paragraphs: daysLeft > 0 ?
            [`${companyName}'s free trial of the RecyGlo ESG Platform ends in ${daysLeft} day${daysLeft === 1 ? '' : 's'}.`, 'Choose a plan to keep creating reports and surveys. You can pay by card, or by invoice with PromptPay.'] :
            [`${companyName}'s free trial has ended, so the workspace is now read-only. Your data is safe.`, 'Choose a plan to continue where you left off.'],
        buttonText: 'Choose a plan',
        buttonUrl: `${clientUrl()}/app/billing`,
    }),
};

module.exports = { emails, clientUrl };

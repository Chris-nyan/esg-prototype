const rateLimit = require('express-rate-limit');

// Per-IP limits for public auth endpoints (in-memory per instance; blunts brute force and email spam).
// Each export is a factory so every route gets its OWN counter (a shared limiter would let e.g.
// clicking an invite link use up the password-reset allowance).
const make = (windowMinutes, limit, message) => () => rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: message },
});

const TOO_MANY = 'Too many requests. Please wait a few minutes before trying again.';

module.exports = {
    loginLimiter: make(15, 20, 'Too many sign-in attempts. Please wait a few minutes and try again.'),
    signupLimiter: make(60, 10, 'Too many sign-ups from this network. Please try again later.'),
    // Endpoints that SEND email: tight, to stop inbox spamming.
    emailSendLimiter: make(15, 5, TOO_MANY),
    // Endpoints that USE an emailed token (verify, reset, invitations): looser; tokens are 256-bit random.
    tokenLimiter: make(15, 30, TOO_MANY),
};

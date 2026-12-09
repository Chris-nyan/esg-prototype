const Stripe = require('stripe');

// Null when STRIPE_SECRET_KEY is not configured, so the rest of the app still boots.
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

module.exports = stripe;

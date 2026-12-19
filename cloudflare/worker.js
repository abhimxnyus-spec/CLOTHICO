// Single source of truth: re-export the production Cloudflare Pages/Workers entrypoint.
// All API routes, auth, Razorpay, WhatsApp, D1, and R2 logic live in ../public/_worker.js.
export { default } from '../public/_worker.js';

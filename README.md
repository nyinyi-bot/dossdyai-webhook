# dossdyai-webhook

Stripe webhook for auto-delivering The OpenClaw Blueprint PDFs on purchase.

## Flow
`checkout.session.completed` → Resend API → buyer receives email with EN + TH PDF links

## Env Variables (set in Vercel dashboard)
- `STRIPE_SECRET_KEY` — Stripe secret key (test or live)
- `STRIPE_WEBHOOK_SECRET` — from Stripe webhook settings (whsec_...)
- `RESEND_API_KEY` — from resend.com (free tier: 3000 emails/month)

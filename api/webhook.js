// Stripe Webhook — dossdyai Blueprint Auto-Delivery
// Triggers on: checkout.session.completed
// Action: sends buyer an email with EN + TH PDF download links

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

const EN_PDF = 'https://nyinyi-bot.github.io/dossdyai-blueprint/openclaw-blueprint-en.pdf';
const TH_PDF = 'https://nyinyi-bot.github.io/dossdyai-blueprint/openclaw-blueprint-th.pdf';
const THANK_YOU_PAGE = 'https://nyinyi-bot.github.io/dossdyai-blueprint/thank-you.html';

async function sendDeliveryEmail(customerEmail, customerName) {
  const displayName = customerName || 'there';

  const emailHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#f9fafb; margin:0; padding:40px 20px; }
    .card { background:white; max-width:560px; margin:0 auto; border-radius:16px; overflow:hidden; box-shadow:0 2px 12px rgba(0,0,0,0.08); }
    .header { background:#0a0a0a; padding:36px 40px; text-align:center; }
    .header h1 { color:white; margin:0; font-size:22px; font-weight:800; letter-spacing:-0.5px; }
    .header p { color:#a78bfa; margin:8px 0 0; font-size:13px; }
    .body { padding:36px 40px; }
    .body h2 { font-size:18px; font-weight:700; margin:0 0 12px; color:#111; }
    .body p { color:#6b7280; font-size:14px; line-height:1.6; margin:0 0 24px; }
    .btn { display:block; padding:14px 28px; border-radius:10px; text-decoration:none; font-weight:700; font-size:14px; text-align:center; margin-bottom:12px; }
    .btn-en { background:#7c3aed; color:white; }
    .btn-th { background:#f3f4f6; color:#111; border:1px solid #e5e7eb; }
    .footer { padding:20px 40px; text-align:center; border-top:1px solid #f3f4f6; }
    .footer p { color:#9ca3af; font-size:12px; margin:0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>The OpenClaw Blueprint</h1>
      <p>by dossdyai</p>
    </div>
    <div class="body">
      <h2>Hey ${displayName}, your guide is ready! 🎉</h2>
      <p>
        Thank you for purchasing <strong>The OpenClaw Blueprint</strong>.
        Your download links are below — both English and Thai versions are included.
        These links are permanent, so bookmark this email.
      </p>
      <a href="${EN_PDF}" class="btn btn-en">🇬🇧 Download English PDF</a>
      <a href="${TH_PDF}" class="btn btn-th">🇹🇭 Download Thai PDF (ภาษาไทย)</a>
      <p style="margin-top:24px; font-size:13px;">
        You can also visit your
        <a href="${THANK_YOU_PAGE}" style="color:#7c3aed;">download page</a>
        anytime.
      </p>
      <p style="font-size:13px; margin-bottom:0;">
        Questions? Reply to this email or reach out on Telegram
        <a href="https://t.me/dossdy" style="color:#7c3aed;">@dossdy</a>
      </p>
    </div>
    <div class="footer">
      <p>© 2026 dossdyai · You're receiving this because you purchased The OpenClaw Blueprint</p>
    </div>
  </div>
</body>
</html>
  `;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: 'dossdyai <delivery@dossdyai.com>',
      to: [customerEmail],
      subject: '🎉 Your OpenClaw Blueprint is ready to download',
      html: emailHtml,
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(`Resend error: ${JSON.stringify(data)}`);
  return data;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const sig = req.headers['stripe-signature'];
  let event;

  try {
    // Get raw body for signature verification
    const rawBody = await getRawBody(req);
    event = stripe.webhooks.constructEvent(rawBody, sig, WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature failed:', err.message);
    return res.status(400).json({ error: `Webhook Error: ${err.message}` });
  }

  // Handle checkout completed
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const customerEmail = session.customer_details?.email;
    const customerName = session.customer_details?.name;

    console.log(`Payment confirmed: ${customerEmail} — $${session.amount_total / 100}`);

    if (customerEmail) {
      try {
        await sendDeliveryEmail(customerEmail, customerName);
        console.log(`Delivery email sent to: ${customerEmail}`);
      } catch (emailErr) {
        console.error('Email send failed:', emailErr.message);
        // Don't fail the webhook — payment was real
      }
    }
  }

  return res.status(200).json({ received: true });
}

// Helper: read raw body for Stripe signature verification
async function getRawBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

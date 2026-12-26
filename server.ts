import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { INITIAL_SERVICES } from './src/data/initialSalonData.ts';
import { createBrevoProviderFromEnv } from './src/lib/brevo-provider.ts';
import {
  NEWSLETTER_CAMPAIGN_CATEGORIES,
  validateNewsletterInput,
  validateUnsubscribeEmail,
} from './src/lib/newsletter.ts';
import {
  getNewsletterTemplatePreset,
  renderNewsletterEmailHtml,
} from './src/lib/newsletter-template.ts';
import { SlidingWindowRateLimiter } from './src/lib/rate-limit.ts';
import type { NewsletterCategory } from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Free-plan newsletter provider (Brevo) & server-side rate limiters
const newsletterProvider = createBrevoProviderFromEnv();
const subscribeLimiter = new SlidingWindowRateLimiter(10, 60_000);
const unsubscribeLimiter = new SlidingWindowRateLimiter(10, 60_000);
const otpRequestLimiter = new SlidingWindowRateLimiter(5, 10 * 60_000);
const otpVerifyLimiter = new SlidingWindowRateLimiter(10, 10 * 60_000);

// In-memory OTP challenge store (hashed only, 5-min expiry, max 5 attempts)
const OTP_SECRET = process.env.OTP_HMAC_SECRET || crypto.randomBytes(32).toString('hex');
interface OtpChallenge {
  purpose: 'booking' | 'rewards';
  destination: string;
  codeHash: string;
  expiresAt: number;
  attempts: number;
}
const otpChallenges = new Map<string, OtpChallenge>();

function hashOtpCode(challengeId: string, code: string): string {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${challengeId}:${code}`)
    .digest('hex');
}

function purgeExpiredOtps() {
  const now = Date.now();
  for (const [id, entry] of otpChallenges.entries()) {
    if (entry.expiresAt <= now) {
      otpChallenges.delete(id);
    }
  }
}

const ALLOWED_TEMPLATE_CATEGORIES = new Set<string>([
  'Welcome',
  ...NEWSLETTER_CAMPAIGN_CATEGORIES,
]);

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim().slice(0, 80);
  }
  return String(req.ip || req.socket.remoteAddress || 'unknown').slice(0, 80);
}

// ============================================================================
// NEWSLETTER API ROUTES (BREVO FREE PLAN — NO SECRETS EXPOSED TO CLIENT)
// ============================================================================

app.get('/api/newsletter/status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(newsletterProvider.getStatus());
});

app.get('/api/newsletter/template', (req, res) => {
  const rawCategory =
    typeof req.query.category === 'string' ? req.query.category.trim() : 'Welcome';
  const category = ALLOWED_TEMPLATE_CATEGORIES.has(rawCategory)
    ? (rawCategory as Exclude<NewsletterCategory, 'All Updates'> | 'Welcome')
    : 'Welcome';
  const rawName =
    typeof req.query.name === 'string'
      ? req.query.name.trim().slice(0, 80)
      : undefined;
  const siteUrl = (
    process.env.APP_URL ||
    `${req.protocol}://${req.get('host') || 'localhost:3000'}`
  ).replace(/\/$/, '');

  const preset = getNewsletterTemplatePreset(category, {
    siteUrl,
    recipientName: rawName || 'Valued Guest',
    unsubscribeUrl: `${siteUrl}/newsletter/unsubscribe`,
  });
  const html = renderNewsletterEmailHtml(preset);

  if (req.query.format === 'html') {
    res.setHeader('Content-Security-Policy', 'sandbox');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.type('text/html; charset=utf-8').send(html);
    return;
  }

  res.json({
    category,
    preheader: preset.preheader,
    headline: preset.headline,
    html,
  });
});

app.post('/api/newsletter/subscribe', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const status = newsletterProvider.getStatus();
  const limitResult = subscribeLimiter.check(`sub:${getClientIp(req)}`);
  if (!limitResult.allowed) {
    res.setHeader('Retry-After', String(limitResult.retryAfterSeconds));
    res.status(429).json({
      ok: false,
      configured: status.configured,
      code: 'RATE_LIMITED',
      provider: status.provider,
      message: `Too many requests. Please wait ${limitResult.retryAfterSeconds} seconds and try again.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;

  // Honeypot anti-spam check
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    res.status(400).json({
      ok: false,
      configured: status.configured,
      code: 'SPAM_DETECTED',
      provider: status.provider,
      message: 'Subscription request could not be accepted.',
    });
    return;
  }

  let validated;
  try {
    validated = validateNewsletterInput({
      email: typeof body.email === 'string' ? body.email : '',
      fullName: typeof body.fullName === 'string' ? body.fullName : null,
      birthday: typeof body.birthday === 'string' ? body.birthday : null,
      marketingConsent: body.marketingConsent === true,
      interest: typeof body.interest === 'string' ? body.interest : null,
      source: typeof body.source === 'string' ? body.source : null,
    });
  } catch (err) {
    res.status(400).json({
      ok: false,
      configured: status.configured,
      code: 'INVALID_INPUT',
      provider: status.provider,
      message:
        err instanceof Error
          ? err.message
          : 'Please check your subscription details and try again.',
    });
    return;
  }

  const siteUrl = (
    process.env.APP_URL ||
    `${req.protocol}://${req.get('host') || 'localhost:3000'}`
  ).replace(/\/$/, '');

  const result = await newsletterProvider.subscribe(validated, { siteUrl });
  if (!result.ok) {
    res.status(result.httpStatus).json({
      ok: false,
      configured: result.code !== 'NOT_CONFIGURED',
      code: result.code,
      provider: result.provider,
      message: result.message,
    });
    return;
  }

  res.status(result.status === 'already_subscribed' ? 200 : 201).json({
    ok: true,
    configured: true,
    status: result.status,
    provider: result.provider,
    email: result.email,
    listName: result.listName,
    welcomeEmailSent: result.welcomeEmailSent,
    message: result.message,
  });
});

app.post('/api/newsletter/unsubscribe', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const status = newsletterProvider.getStatus();
  const limitResult = unsubscribeLimiter.check(`unsub:${getClientIp(req)}`);
  if (!limitResult.allowed) {
    res.setHeader('Retry-After', String(limitResult.retryAfterSeconds));
    res.status(429).json({
      ok: false,
      configured: status.configured,
      code: 'RATE_LIMITED',
      provider: status.provider,
      message: `Too many requests. Please wait ${limitResult.retryAfterSeconds} seconds and try again.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;

  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    res.status(400).json({
      ok: false,
      configured: status.configured,
      code: 'SPAM_DETECTED',
      provider: status.provider,
      message: 'Unsubscribe request could not be accepted.',
    });
    return;
  }

  let email: string;
  try {
    email = validateUnsubscribeEmail(
      typeof body.email === 'string' ? body.email : '',
    );
  } catch (err) {
    res.status(400).json({
      ok: false,
      configured: status.configured,
      code: 'INVALID_INPUT',
      provider: status.provider,
      message:
        err instanceof Error
          ? err.message
          : 'Please enter a valid email address.',
    });
    return;
  }

  const result = await newsletterProvider.unsubscribe(email);
  if (!result.ok) {
    res.status(result.httpStatus).json({
      ok: false,
      configured: result.code !== 'NOT_CONFIGURED',
      code: result.code,
      provider: result.provider,
      message: result.message,
    });
    return;
  }

  res.status(200).json({
    ok: true,
    configured: true,
    status: result.status,
    provider: result.provider,
    email: result.email,
    message: result.message,
  });
});

// ============================================================================
// ONE-TIME CODE (OTP) ENDPOINTS FOR PRIVACY-SAFE BOOKING & REWARDS LOOKUP
// ============================================================================

app.get('/api/otp/status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const brevoReady = newsletterProvider.getStatus().configured;
  res.json({
    emailOtpAvailable: brevoReady,
    smsOtpAvailable: false,
  });
});

app.post('/api/otp/request', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  purgeExpiredOtps();

  const limitResult = otpRequestLimiter.check(`otp-req:${getClientIp(req)}`);
  if (!limitResult.allowed) {
    res.setHeader('Retry-After', String(limitResult.retryAfterSeconds));
    res.status(429).json({
      ok: false,
      code: 'RATE_LIMITED',
      message: `Too many verification requests. Please wait ${limitResult.retryAfterSeconds} seconds and try again.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;
  const purpose: 'booking' | 'rewards' =
    body.purpose === 'rewards' ? 'rewards' : 'booking';
  const destination =
    typeof body.destination === 'string'
      ? body.destination.trim().slice(0, 180)
      : '';

  if (!destination) {
    res.status(400).json({
      ok: false,
      code: 'INVALID_DESTINATION',
      message: 'Please enter a valid email address or mobile number.',
    });
    return;
  }

  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destination);
  const brevoApiKey = process.env.BREVO_API_KEY?.trim();
  const brevoSender = process.env.BREVO_SENDER_EMAIL?.trim();

  if (!isEmail || !brevoApiKey || !brevoSender) {
    res.status(503).json({
      ok: false,
      code: 'OTP_UNAVAILABLE',
      message: isEmail
        ? 'Email one-time code delivery is not turned on yet. Please message our G-10 or F-6 branch on WhatsApp so our team can verify you safely.'
        : 'SMS one-time code delivery is not turned on yet. Please message our G-10 or F-6 branch on WhatsApp so our team can verify you safely.',
    });
    return;
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const challengeId = crypto.randomBytes(16).toString('hex');
  otpChallenges.set(challengeId, {
    purpose,
    destination: destination.toLowerCase(),
    codeHash: hashOtpCode(challengeId, code),
    expiresAt: Date.now() + 5 * 60_000,
    attempts: 0,
  });

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': brevoApiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: process.env.BREVO_SENDER_NAME?.trim() || 'Irum Khan Salon & Academy',
          email: brevoSender,
        },
        to: [{ email: destination.toLowerCase() }],
        subject: 'Your Irum Khan Salon verification code',
        textContent: `Your one-time verification code is ${code}. It expires in 5 minutes. If you did not request this code, please ignore this email.`,
      }),
    });

    if (!response.ok) {
      otpChallenges.delete(challengeId);
      res.status(502).json({
        ok: false,
        code: 'OTP_SEND_FAILED',
        message:
          'We could not send your verification code right now. Please message our G-10 or F-6 branch on WhatsApp.',
      });
      return;
    }
  } catch {
    otpChallenges.delete(challengeId);
    res.status(502).json({
      ok: false,
      code: 'OTP_SEND_FAILED',
      message:
        'We could not send your verification code right now. Please message our G-10 or F-6 branch on WhatsApp.',
    });
    return;
  }

  res.status(200).json({
    ok: true,
    challengeId,
    expiresInSeconds: 300,
    message:
      'If this email is on file, a 6-digit verification code has been sent. It expires in 5 minutes.',
  });
});

app.post('/api/otp/verify', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  purgeExpiredOtps();

  const limitResult = otpVerifyLimiter.check(`otp-ver:${getClientIp(req)}`);
  if (!limitResult.allowed) {
    res.setHeader('Retry-After', String(limitResult.retryAfterSeconds));
    res.status(429).json({
      ok: false,
      code: 'RATE_LIMITED',
      message: `Too many attempts. Please wait ${limitResult.retryAfterSeconds} seconds and try again.`,
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
    string,
    unknown
  >;
  const challengeId =
    typeof body.challengeId === 'string' ? body.challengeId.trim() : '';
  const code = typeof body.code === 'string' ? body.code.trim() : '';

  if (!challengeId || !/^[0-9]{6}$/.test(code)) {
    res.status(400).json({
      ok: false,
      code: 'INVALID_CODE',
      message: 'Please enter the 6-digit verification code.',
    });
    return;
  }

  const challenge = otpChallenges.get(challengeId);
  if (!challenge || challenge.expiresAt <= Date.now()) {
    otpChallenges.delete(challengeId);
    res.status(400).json({
      ok: false,
      code: 'EXPIRED_CODE',
      message: 'That verification code has expired. Please request a new one.',
    });
    return;
  }

  if (challenge.attempts >= 5) {
    otpChallenges.delete(challengeId);
    res.status(429).json({
      ok: false,
      code: 'TOO_MANY_ATTEMPTS',
      message: 'Too many wrong codes entered. Please request a new code.',
    });
    return;
  }

  challenge.attempts += 1;
  const expected = Buffer.from(challenge.codeHash, 'hex');
  const actual = Buffer.from(hashOtpCode(challengeId, code), 'hex');
  const match =
    expected.length === actual.length && crypto.timingSafeEqual(expected, actual);

  if (!match) {
    res.status(400).json({
      ok: false,
      code: 'WRONG_CODE',
      message: 'Incorrect code. Please check your email and try again.',
    });
    return;
  }

  otpChallenges.delete(challengeId);
  res.status(200).json({
    ok: true,
    verified: true,
    purpose: challenge.purpose,
    message:
      'Verification successful. To protect client privacy, please share this confirmation on WhatsApp with our G-10 or F-6 team to view or update your record.',
  });
});

// SEO endpoints
app.get('/robots.txt', (_req, res) => {
  const baseUrl = process.env.APP_URL || '';
  res.type('text/plain');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/',
      baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = (
    process.env.APP_URL ||
    `${req.protocol}://${req.get('host') || 'localhost:3000'}`
  ).replace(/\/$/, '');
  const staticPaths = [
    '/',
    '/about',
    '/meet-irum-khan',
    '/services',
    '/academy',
    '/gifts',
    '/rewards',
    '/gallery',
    '/newsletter',
    '/book',
    '/contact',
    '/privacy-policy',
    '/booking-terms',
  ];
  const urls = [
    ...staticPaths,
    ...INITIAL_SERVICES.filter((s) => s.active).map(
      (s) => `/services/${s.slug}`,
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${baseUrl}${u}</loc></url>`).join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Irum Khan Salon server listening on port ${PORT}`);
  });
}

startServer();

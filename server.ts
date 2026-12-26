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
    `${req.protocol}://${req.get('host') || 'irumkhan.com'}`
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
    `${req.protocol}://${req.get('host') || 'irumkhan.com'}`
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

app.get('/sitemap.xml', (_req, res) => {
  const baseUrl = (process.env.APP_URL || 'https://irumkhan.com').replace(
    /\/$/,
    '',
  );
  const staticPaths = [
    '/',
    '/about',
    '/services',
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

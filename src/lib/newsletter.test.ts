import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNewsletterCsv,
  computeNewsletterKey,
  formatNewsletterBccList,
  NEWSLETTER_BRAND,
  NEWSLETTER_CAMPAIGN_CATEGORIES,
  normalizeNewsletterBirthday,
  normalizeNewsletterEmail,
  validateNewsletterInput,
  validateUnsubscribeEmail,
} from './newsletter';
import {
  escapeHtml,
  getNewsletterTemplatePreset,
  renderNewsletterEmailHtml,
  sanitizeEmailUrl,
} from './newsletter-template';
import { SlidingWindowRateLimiter } from './rate-limit';
import type { NewsletterSubscriber } from '../types';

test('newsletter branding and 8 campaign categories are configured', () => {
  assert.equal(NEWSLETTER_BRAND.name, 'The Beauty Edit by Irum Khan');
  assert.equal(
    NEWSLETTER_BRAND.listName,
    'Irum Khan Salon – Newsletter Subscribers',
  );
  assert.equal(NEWSLETTER_CAMPAIGN_CATEGORIES.length, 8);
  assert.equal(NEWSLETTER_BRAND.freePlanDailySendLimit, 300);
});

test('normalizeNewsletterEmail trims, lowercases, and bounds length', () => {
  assert.equal(
    normalizeNewsletterEmail('  Ayesha.Khan@Example.COM  '),
    'ayesha.khan@example.com',
  );
});

test('normalizeNewsletterBirthday validates optional YYYY-MM-DD and MM-DD dates', () => {
  assert.equal(normalizeNewsletterBirthday(''), null);
  assert.equal(normalizeNewsletterBirthday(null), null);
  assert.equal(normalizeNewsletterBirthday('1994-05-18'), '1994-05-18');
  assert.equal(normalizeNewsletterBirthday('02-29'), '02-29');
  assert.throws(() => normalizeNewsletterBirthday('2023-02-29'), /valid/i);
  assert.throws(() => normalizeNewsletterBirthday('13-01'), /valid/i);
  assert.throws(() => normalizeNewsletterBirthday('not-a-date'), /valid/i);
});

test('validateNewsletterInput enforces name, email, optional birthday, and explicit marketing consent', () => {
  const result = validateNewsletterInput({
    email: '  Sana.Tariq@SalonGuest.pk ',
    fullName: '  Sana   Tariq ',
    birthday: '1995-08-14',
    marketingConsent: true,
    interest: 'Seasonal Beauty Offers',
    source: 'newsletter_page',
  });

  assert.equal(result.email, 'sana.tariq@salonguest.pk');
  assert.equal(result.fullName, 'Sana Tariq');
  assert.equal(result.birthday, '1995-08-14');
  assert.equal(result.marketingConsent, true);
  assert.equal(result.interest, 'Seasonal Beauty Offers');
  assert.equal(result.source, 'newsletter_page');

  // Empty name rejected
  assert.throws(
    () =>
      validateNewsletterInput({
        email: 'guest@example.com',
        fullName: '   ',
        marketingConsent: true,
      }),
    /name/i,
  );

  // Missing consent rejected
  assert.throws(
    () =>
      validateNewsletterInput({
        email: 'guest@example.com',
        fullName: 'Sana',
        marketingConsent: false,
      }),
    /consent/i,
  );

  // Invalid email rejected
  assert.throws(
    () =>
      validateNewsletterInput({
        email: 'bad@email',
        fullName: 'Sana',
        marketingConsent: true,
      }),
    /valid email/i,
  );

  // Invalid unsubscribe email rejected
  assert.throws(() => validateUnsubscribeEmail('invalid'), /valid email/i);
  assert.equal(
    validateUnsubscribeEmail(' Guest@Example.COM '),
    'guest@example.com',
  );
});

test('computeNewsletterKey returns deterministic 64-char hex hash', async () => {
  const k1 = await computeNewsletterKey('Bride@Example.com');
  const k2 = await computeNewsletterKey('  bride@example.com  ');
  const k3 = await computeNewsletterKey('other@example.com');

  assert.equal(k1.length, 64);
  assert.match(k1, /^[a-f0-9]{64}$/);
  assert.equal(k1, k2);
  assert.notEqual(k1, k3);
});

test('buildNewsletterCsv and formatNewsletterBccList respect consent and Brevo attributes', () => {
  const sample: NewsletterSubscriber[] = [
    {
      id: 1,
      subscriberKey: 'a'.repeat(64),
      email: 'zara@example.com',
      fullName: 'Zara "Bride", Khan',
      birthday: '1996-11-04',
      marketingConsent: true,
      interest: 'Birthday Offers',
      source: 'home',
      status: 'subscribed',
      createdAt: '2026-12-18T10:00:00.000Z',
      updatedAt: '2026-12-18T10:00:00.000Z',
    },
    {
      id: 2,
      subscriberKey: 'b'.repeat(64),
      email: 'hina@example.com',
      fullName: 'Hina',
      birthday: null,
      marketingConsent: true,
      interest: 'All Updates',
      source: 'footer',
      status: 'unsubscribed',
      createdAt: '2026-12-17T10:00:00.000Z',
      updatedAt: '2026-12-18T09:00:00.000Z',
    },
  ];

  const csv = buildNewsletterCsv(sample);
  const lines = csv.split('\r\n');
  assert.equal(
    lines[0],
    'EMAIL,FIRSTNAME,BIRTHDAY,CONSENT,CATEGORY,STATUS,SOURCE,SUBSCRIBED_AT',
  );
  assert.match(
    lines[1],
    /^zara@example\.com,"Zara ""Bride"", Khan",1996-11-04,YES,Birthday Offers,subscribed,home,2026-12-18$/,
  );

  assert.equal(formatNewsletterBccList(sample), 'zara@example.com');
});

test('renderNewsletterEmailHtml escapes untrusted content and blocks unsafe URLs', () => {
  assert.equal(escapeHtml('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
  assert.equal(sanitizeEmailUrl('javascript:alert(1)'), 'https://irumkhan.com');
  assert.equal(sanitizeEmailUrl('https://irumkhan.com/book'), 'https://irumkhan.com/book');

  const preset = getNewsletterTemplatePreset('Welcome', {
    siteUrl: 'https://irumkhan.com',
    recipientName: '<img src=x onerror=alert(1)>Ayesha',
  });
  const html = renderNewsletterEmailHtml(preset);
  assert.ok(!html.includes('<img src=x onerror=alert(1)>'));
  assert.ok(html.includes('The Beauty Edit by Irum Khan'));
  assert.ok(html.includes('Unsubscribe anytime'));
  assert.ok(html.includes('3C, Centre Power Market'));
});

test('SlidingWindowRateLimiter blocks excessive requests and resets after window', () => {
  const limiter = new SlidingWindowRateLimiter(2, 1000);
  assert.equal(limiter.check('1.2.3.4', 100).allowed, true);
  assert.equal(limiter.check('1.2.3.4', 200).allowed, true);
  const blocked = limiter.check('1.2.3.4', 300);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
  assert.equal(limiter.check('1.2.3.4', 1200).allowed, true);
});

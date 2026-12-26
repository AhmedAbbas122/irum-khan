import type {
  NewsletterCategory,
  NewsletterSource,
  NewsletterSubscriber,
} from '../types';

export const NEWSLETTER_BRAND = {
  name: 'The Beauty Edit by Irum Khan',
  listName: 'Irum Khan Salon – Newsletter Subscribers',
  headline: 'A Little More Beauty in Your Inbox.',
  supportingText:
    'Get the latest beauty tips, salon updates, exclusive offers, seasonal inspiration and special announcements from Irum Khan Salon.',
  freePlanDailySendLimit: 300,
  freePlanContactLimit: 100000,
} as const;

export const NEWSLETTER_CAMPAIGN_CATEGORIES: readonly Exclude<
  NewsletterCategory,
  'All Updates'
>[] = [
  'Beauty Tips & Advice',
  'New Treatments & Services',
  'Salon News & Announcements',
  'Seasonal Beauty Offers',
  'Exclusive Customer Promotions',
  'Birthday Offers',
  'Loyalty Programme Updates',
  'Special Events & Celebrations',
] as const;

export const NEWSLETTER_INTERESTS: readonly NewsletterCategory[] = [
  'All Updates',
  ...NEWSLETTER_CAMPAIGN_CATEGORIES,
] as const;

export const NEWSLETTER_SOURCES: readonly NewsletterSource[] = [
  'home',
  'footer',
  'newsletter_page',
  'popup',
  'website',
] as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FULL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_DAY_PATTERN = /^(\d{2})-(\d{2})$/;

export function normalizeNewsletterEmail(raw: string): string {
  return String(raw || '').trim().toLowerCase().slice(0, 180);
}

export function cleanNewsletterName(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 120);
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Accepts optional birthday in YYYY-MM-DD or MM-DD format and validates real calendar month/day.
 * Returns normalized YYYY-MM-DD or MM-DD string, or null if omitted.
 */
export function normalizeNewsletterBirthday(raw?: string | null): string | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  const fullMatch = FULL_DATE_PATTERN.exec(trimmed);
  if (fullMatch) {
    const year = Number(fullMatch[1]);
    const month = Number(fullMatch[2]);
    const day = Number(fullMatch[3]);
    if (year < 1920 || year > new Date().getUTCFullYear() || month < 1 || month > 12 || day < 1 || day > 31) {
      throw new Error('Please enter a valid birthday date.');
    }
    const probe = new Date(Date.UTC(year, month - 1, day));
    if (
      probe.getUTCFullYear() !== year ||
      probe.getUTCMonth() !== month - 1 ||
      probe.getUTCDate() !== day
    ) {
      throw new Error('Please enter a valid calendar birthday.');
    }
    return trimmed;
  }

  const mdMatch = MONTH_DAY_PATTERN.exec(trimmed);
  if (mdMatch) {
    const month = Number(mdMatch[1]);
    const day = Number(mdMatch[2]);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
      throw new Error('Please enter a valid birthday (MM-DD).');
    }
    // Use leap year 2024 to permit Feb 29
    const probe = new Date(Date.UTC(2024, month - 1, day));
    if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
      throw new Error('Please enter a valid calendar birthday.');
    }
    return trimmed;
  }

  throw new Error('Please select a valid birthday date.');
}

export function resolveNewsletterInterest(
  interest?: string | null,
): NewsletterCategory {
  if (
    interest &&
    (NEWSLETTER_INTERESTS as readonly string[]).includes(interest)
  ) {
    return interest as NewsletterCategory;
  }
  return 'All Updates';
}

export function resolveNewsletterSource(
  source?: string | null,
): NewsletterSource {
  if (source && (NEWSLETTER_SOURCES as readonly string[]).includes(source)) {
    return source as NewsletterSource;
  }
  return 'website';
}

export interface ValidatedNewsletterInput {
  email: string;
  fullName: string;
  birthday: string | null;
  marketingConsent: true;
  interest: NewsletterCategory;
  source: NewsletterSource;
}

export function validateNewsletterInput(input: {
  email?: string;
  fullName?: string | null;
  birthday?: string | null;
  marketingConsent?: boolean;
  interest?: string | null;
  source?: string | null;
}): ValidatedNewsletterInput {
  const fullName = cleanNewsletterName(input.fullName);
  if (!fullName || fullName.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).');
  }

  const email = normalizeNewsletterEmail(input.email || '');
  if (!email || email.length < 5 || email.length > 180 || !EMAIL_PATTERN.test(email)) {
    throw new Error('Please enter a valid email address.');
  }

  const birthday = normalizeNewsletterBirthday(input.birthday);

  if (input.marketingConsent !== true) {
    throw new Error('Please confirm marketing consent to join The Beauty Edit by Irum Khan.');
  }

  return {
    email,
    fullName,
    birthday,
    marketingConsent: true,
    interest: resolveNewsletterInterest(input.interest),
    source: resolveNewsletterSource(input.source),
  };
}

export function validateUnsubscribeEmail(raw?: string): string {
  const email = normalizeNewsletterEmail(raw || '');
  if (!email || email.length < 5 || email.length > 180 || !EMAIL_PATTERN.test(email)) {
    throw new Error('Please enter a valid email address to unsubscribe.');
  }
  return email;
}

export async function computeNewsletterKey(email: string): Promise<string> {
  const normalized = normalizeNewsletterEmail(email);
  const data = new TextEncoder().encode(`IK-NEWSLETTER:${normalized}`);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildNewsletterCsv(subscribers: NewsletterSubscriber[]): string {
  const header = [
    'EMAIL',
    'FIRSTNAME',
    'BIRTHDAY',
    'CONSENT',
    'CATEGORY',
    'STATUS',
    'SOURCE',
    'SUBSCRIBED_AT',
  ].join(',');

  const rows = subscribers.map((sub) =>
    [
      escapeCsvCell(sub.email),
      escapeCsvCell(sub.fullName || ''),
      escapeCsvCell(sub.birthday || ''),
      escapeCsvCell(sub.marketingConsent ? 'YES' : 'NO'),
      escapeCsvCell(sub.interest),
      escapeCsvCell(sub.status),
      escapeCsvCell(sub.source),
      escapeCsvCell(sub.createdAt.slice(0, 10)),
    ].join(','),
  );

  return [header, ...rows].join('\r\n');
}

export function formatNewsletterBccList(
  subscribers: NewsletterSubscriber[],
): string {
  const activeEmails = Array.from(
    new Set(
      subscribers
        .filter(
          (sub) =>
            sub.status === 'subscribed' &&
            sub.marketingConsent !== false &&
            Boolean(sub.email),
        )
        .map((sub) => sub.email.trim().toLowerCase()),
    ),
  );
  return activeEmails.join(', ');
}

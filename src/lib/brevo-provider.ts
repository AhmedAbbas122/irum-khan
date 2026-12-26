import type { NewsletterProviderStatus } from '../types';
import {
  NEWSLETTER_BRAND,
  type ValidatedNewsletterInput,
} from './newsletter';
import {
  getNewsletterTemplatePreset,
  renderNewsletterEmailHtml,
} from './newsletter-template';

export type SubscribeResult =
  | {
      ok: true;
      status: 'subscribed' | 'already_subscribed';
      provider: string;
      email: string;
      listName: string;
      welcomeEmailSent: boolean;
      message: string;
    }
  | {
      ok: false;
      httpStatus: number;
      code:
        | 'NOT_CONFIGURED'
        | 'INVALID_INPUT'
        | 'PROVIDER_ERROR'
        | 'NETWORK_ERROR';
      provider: string;
      message: string;
    };

export type UnsubscribeResult =
  | {
      ok: true;
      status: 'unsubscribed';
      provider: string;
      email: string;
      message: string;
    }
  | {
      ok: false;
      httpStatus: number;
      code: 'NOT_CONFIGURED' | 'PROVIDER_ERROR' | 'NETWORK_ERROR';
      provider: string;
      message: string;
    };

/**
 * Replaceable email-marketing provider adapter interface.
 * Swap BrevoNewsletterProvider for any future provider without changing UI or API routes.
 */
export interface NewsletterProvider {
  readonly name: string;
  getStatus(): NewsletterProviderStatus;
  subscribe(
    input: ValidatedNewsletterInput,
    options?: { siteUrl?: string },
  ): Promise<SubscribeResult>;
  unsubscribe(email: string): Promise<UnsubscribeResult>;
}

export interface BrevoConfig {
  apiKey?: string;
  listId?: number | null;
  listName?: string;
  senderEmail?: string;
  senderName?: string;
  baseUrl?: string;
  dailySendLimit?: number;
  contactStorageLimit?: number;
}

type FetchLike = typeof fetch;

export class BrevoNewsletterProvider implements NewsletterProvider {
  readonly name = 'brevo';
  private readonly apiKey: string;
  private readonly listId: number | null;
  private readonly listName: string;
  private readonly senderEmail: string;
  private readonly senderName: string;
  private readonly baseUrl: string;
  private readonly dailySendLimit: number;
  private readonly contactStorageLimit: number;
  private readonly fetchFn: FetchLike;
  private sentDateKey = '';
  private sentCountToday = 0;

  constructor(config: BrevoConfig, fetchFn: FetchLike = fetch) {
    this.apiKey = (config.apiKey || '').trim();
    this.listId =
      typeof config.listId === 'number' && Number.isInteger(config.listId) && config.listId > 0
        ? config.listId
        : null;
    this.listName = (config.listName || NEWSLETTER_BRAND.listName).trim();
    this.senderEmail = (config.senderEmail || '').trim();
    this.senderName = (config.senderName || NEWSLETTER_BRAND.name).trim();
    this.baseUrl = (config.baseUrl || 'https://api.brevo.com/v3').replace(/\/$/, '');
    this.dailySendLimit = config.dailySendLimit ?? NEWSLETTER_BRAND.freePlanDailySendLimit;
    this.contactStorageLimit =
      config.contactStorageLimit ?? NEWSLETTER_BRAND.freePlanContactLimit;
    this.fetchFn = fetchFn;
  }

  private refreshDailyCounter(now = new Date()): void {
    const key = now.toISOString().slice(0, 10);
    if (this.sentDateKey !== key) {
      this.sentDateKey = key;
      this.sentCountToday = 0;
    }
  }

  getStatus(): NewsletterProviderStatus {
    this.refreshDailyCounter();
    const configured = this.apiKey.length > 0;
    const senderConfigured = this.senderEmail.length > 3 && this.senderEmail.includes('@');
    return {
      provider: this.name,
      configured,
      listName: this.listName,
      listIdConfigured: this.listId !== null,
      senderConfigured,
      welcomeEmailConfigured: configured && senderConfigured,
      planName: 'Brevo Free Plan (PKR 0)',
      dailySendLimit: this.dailySendLimit,
      contactStorageLimit: this.contactStorageLimit,
      sendsRemainingToday: Math.max(0, this.dailySendLimit - this.sentCountToday),
    };
  }

  private getHeaders(): Record<string, string> {
    return {
      'api-key': this.apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
  }

  async subscribe(
    input: ValidatedNewsletterInput,
    options?: { siteUrl?: string },
  ): Promise<SubscribeResult> {
    if (!this.apiKey) {
      return {
        ok: false,
        httpStatus: 503,
        code: 'NOT_CONFIGURED',
        provider: this.name,
        message:
          'Brevo Free API credentials are not configured yet on the server. Your subscription was not saved. Add BREVO_API_KEY (and BREVO_LIST_ID) in server secrets to enable live signups.',
      };
    }

    const attributes: Record<string, string | boolean> = {
      FIRSTNAME: input.fullName,
      MARKETING_CONSENT: input.marketingConsent,
      CONSENT_DATE: new Date().toISOString().slice(0, 10),
      NEWSLETTER_CATEGORY: input.interest,
      SIGNUP_SOURCE: input.source,
    };

    if (input.birthday) {
      attributes.BIRTHDAY = input.birthday;
    }

    const payload: Record<string, unknown> = {
      email: input.email,
      attributes,
      updateEnabled: false,
      emailBlacklisted: false,
    };

    if (this.listId !== null) {
      payload.listIds = [this.listId];
    }

    let response: Response;
    try {
      response = await this.fetchFn(`${this.baseUrl}/contacts`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(payload),
      });
    } catch {
      return {
        ok: false,
        httpStatus: 502,
        code: 'NETWORK_ERROR',
        provider: this.name,
        message:
          'Unable to reach Brevo right now. Please try again in a few moments.',
      };
    }

    if (response.ok) {
      const welcomeEmailSent = await this.trySendFreeWelcomeEmail(
        input,
        options?.siteUrl,
      );
      return {
        ok: true,
        status: 'subscribed',
        provider: this.name,
        email: input.email,
        listName: this.listName,
        welcomeEmailSent,
        message: welcomeEmailSent
          ? `Welcome to ${NEWSLETTER_BRAND.name}! You have been added to ${this.listName}, and a welcome email has been dispatched.`
          : `Welcome to ${NEWSLETTER_BRAND.name}! You have been added to ${this.listName}.`,
      };
    }

    let bodyText = '';
    try {
      bodyText = await response.text();
    } catch {
      bodyText = '';
    }

    let errorCode = '';
    let errorMessage = '';
    try {
      const parsed = JSON.parse(bodyText) as { code?: string; message?: string };
      errorCode = String(parsed.code || '');
      errorMessage = String(parsed.message || '');
    } catch {
      errorMessage = '';
    }

    // Handle duplicate subscription cleanly
    if (
      response.status === 400 &&
      (errorCode === 'duplicate_parameter' ||
        /already exist/i.test(errorMessage))
    ) {
      return {
        ok: true,
        status: 'already_subscribed',
        provider: this.name,
        email: input.email,
        listName: this.listName,
        welcomeEmailSent: false,
        message: `${input.email} is already subscribed to ${NEWSLETTER_BRAND.name}.`,
      };
    }

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        httpStatus: 502,
        code: 'PROVIDER_ERROR',
        provider: this.name,
        message:
          'Brevo rejected the server API credentials. Please verify BREVO_API_KEY in server secrets.',
      };
    }

    if (response.status === 429) {
      return {
        ok: false,
        httpStatus: 429,
        code: 'PROVIDER_ERROR',
        provider: this.name,
        message:
          'The free email service is temporarily rate-limited. Please try again shortly.',
      };
    }

    return {
      ok: false,
      httpStatus: 502,
      code: 'PROVIDER_ERROR',
      provider: this.name,
      message:
        'Could not save your subscription to Brevo right now. Please try again later.',
    };
  }

  private async trySendFreeWelcomeEmail(
    input: ValidatedNewsletterInput,
    siteUrl?: string,
  ): Promise<boolean> {
    this.refreshDailyCounter();
    if (
      !this.senderEmail ||
      !this.senderEmail.includes('@') ||
      this.sentCountToday >= this.dailySendLimit
    ) {
      return false;
    }

    const baseSite = (siteUrl || 'https://irumkhan.com').replace(/\/$/, '');
    const preset = getNewsletterTemplatePreset('Welcome', {
      siteUrl: baseSite,
      recipientName: input.fullName,
      unsubscribeUrl: `${baseSite}/newsletter/unsubscribe?email=${encodeURIComponent(input.email)}`,
    });
    const htmlContent = renderNewsletterEmailHtml(preset);

    try {
      const res = await this.fetchFn(`${this.baseUrl}/smtp/email`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          sender: {
            name: this.senderName,
            email: this.senderEmail,
          },
          to: [
            {
              email: input.email,
              name: input.fullName,
            },
          ],
          subject: `Welcome to ${NEWSLETTER_BRAND.name}`,
          htmlContent,
        }),
      });
      if (res.ok) {
        this.sentCountToday += 1;
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async unsubscribe(email: string): Promise<UnsubscribeResult> {
    if (!this.apiKey) {
      return {
        ok: false,
        httpStatus: 503,
        code: 'NOT_CONFIGURED',
        provider: this.name,
        message:
          'Brevo Free API credentials are not configured yet on the server. Your unsubscribe request could not be processed online.',
      };
    }

    const encodedEmail = encodeURIComponent(email);
    const updateBody: Record<string, unknown> = {
      emailBlacklisted: true,
    };
    if (this.listId !== null) {
      updateBody.unlinkListIds = [this.listId];
    }

    let response: Response;
    try {
      response = await this.fetchFn(`${this.baseUrl}/contacts/${encodedEmail}`, {
        method: 'PUT',
        headers: this.getHeaders(),
        body: JSON.stringify(updateBody),
      });
    } catch {
      return {
        ok: false,
        httpStatus: 502,
        code: 'NETWORK_ERROR',
        provider: this.name,
        message:
          'Unable to reach Brevo right now. Please try again in a few moments.',
      };
    }

    // 204 No Content = updated, 404 = not on list (treat as unsubscribed safely)
    if (response.ok || response.status === 404) {
      return {
        ok: true,
        status: 'unsubscribed',
        provider: this.name,
        email,
        message: `${email} has been unsubscribed from ${NEWSLETTER_BRAND.name}.`,
      };
    }

    return {
      ok: false,
      httpStatus: 502,
      code: 'PROVIDER_ERROR',
      provider: this.name,
      message:
        'Could not process your unsubscribe request with Brevo right now. Please try again later.',
    };
  }
}

export function createBrevoProviderFromEnv(): BrevoNewsletterProvider {
  const parsedListId = process.env.BREVO_LIST_ID
    ? Number(process.env.BREVO_LIST_ID.trim())
    : null;
  return new BrevoNewsletterProvider({
    apiKey: process.env.BREVO_API_KEY,
    listId:
      parsedListId !== null && Number.isInteger(parsedListId) && parsedListId > 0
        ? parsedListId
        : null,
    listName: process.env.BREVO_LIST_NAME || NEWSLETTER_BRAND.listName,
    senderEmail: process.env.BREVO_SENDER_EMAIL,
    senderName: process.env.BREVO_SENDER_NAME || NEWSLETTER_BRAND.name,
  });
}

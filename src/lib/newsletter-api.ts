import type {
  NewsletterCategory,
  NewsletterProviderStatus,
  NewsletterSource,
} from '../types';

export interface NewsletterApiSubscribePayload {
  fullName: string;
  email: string;
  birthday?: string | null;
  marketingConsent: boolean;
  interest: NewsletterCategory;
  source: NewsletterSource;
  website?: string; // honeypot
}

export interface NewsletterApiSubscribeSuccess {
  ok: true;
  configured: true;
  status: 'subscribed' | 'already_subscribed';
  provider: string;
  email: string;
  listName: string;
  welcomeEmailSent: boolean;
  message: string;
}

export interface NewsletterApiUnsubscribeSuccess {
  ok: true;
  configured: true;
  status: 'unsubscribed';
  provider: string;
  email: string;
  message: string;
}

export class NewsletterApiError extends Error {
  readonly code: string;
  readonly configured: boolean;
  readonly httpStatus: number;

  constructor(
    message: string,
    options: { code?: string; configured?: boolean; httpStatus?: number } = {},
  ) {
    super(message);
    this.name = 'NewsletterApiError';
    this.code = options.code || 'UNKNOWN_ERROR';
    this.configured = options.configured ?? true;
    this.httpStatus = options.httpStatus ?? 500;
  }
}

export async function fetchNewsletterProviderStatus(): Promise<NewsletterProviderStatus> {
  const res = await fetch('/api/newsletter/status', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new NewsletterApiError('Unable to check newsletter service status.', {
      code: 'STATUS_ERROR',
      httpStatus: res.status,
    });
  }
  return (await res.json()) as NewsletterProviderStatus;
}

export async function submitNewsletterSubscription(
  payload: NewsletterApiSubscribePayload,
): Promise<NewsletterApiSubscribeSuccess> {
  let res: Response;
  try {
    res = await fetch('/api/newsletter/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new NewsletterApiError(
      'Network error. Please check your connection and try again.',
      { code: 'NETWORK_ERROR', httpStatus: 0 },
    );
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (!res.ok || data.ok !== true) {
    throw new NewsletterApiError(
      typeof data.message === 'string' && data.message
        ? data.message
        : 'Unable to complete your subscription right now. Please try again.',
      {
        code: typeof data.code === 'string' ? data.code : 'PROVIDER_ERROR',
        configured:
          typeof data.configured === 'boolean'
            ? data.configured
            : res.status !== 503,
        httpStatus: res.status,
      },
    );
  }

  return data as unknown as NewsletterApiSubscribeSuccess;
}

export async function submitNewsletterUnsubscribe(
  email: string,
  website?: string,
): Promise<NewsletterApiUnsubscribeSuccess> {
  let res: Response;
  try {
    res = await fetch('/api/newsletter/unsubscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ email, website: website || '' }),
    });
  } catch {
    throw new NewsletterApiError(
      'Network error. Please check your connection and try again.',
      { code: 'NETWORK_ERROR', httpStatus: 0 },
    );
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (!res.ok || data.ok !== true) {
    throw new NewsletterApiError(
      typeof data.message === 'string' && data.message
        ? data.message
        : 'Unable to process your unsubscribe request right now.',
      {
        code: typeof data.code === 'string' ? data.code : 'PROVIDER_ERROR',
        configured:
          typeof data.configured === 'boolean'
            ? data.configured
            : res.status !== 503,
        httpStatus: res.status,
      },
    );
  }

  return data as unknown as NewsletterApiUnsubscribeSuccess;
}

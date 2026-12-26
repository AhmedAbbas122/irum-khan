import test from 'node:test';
import assert from 'node:assert/strict';
import { BrevoNewsletterProvider } from './brevo-provider';
import type { ValidatedNewsletterInput } from './newsletter';

const sampleInput: ValidatedNewsletterInput = {
  email: 'ayesha@example.com',
  fullName: 'Ayesha Khan',
  birthday: '1994-05-18',
  marketingConsent: true,
  interest: 'Beauty Tips & Advice',
  source: 'newsletter_page',
};

test('returns honest NOT_CONFIGURED error when BREVO_API_KEY is missing', async () => {
  const provider = new BrevoNewsletterProvider({});
  const status = provider.getStatus();
  assert.equal(status.configured, false);
  assert.equal(status.dailySendLimit, 300);

  const subRes = await provider.subscribe(sampleInput);
  assert.equal(subRes.ok, false);
  if (!subRes.ok) {
    assert.equal(subRes.code, 'NOT_CONFIGURED');
    assert.equal(subRes.httpStatus, 503);
  }

  const unsubRes = await provider.unsubscribe('ayesha@example.com');
  assert.equal(unsubRes.ok, false);
  if (!unsubRes.ok) {
    assert.equal(unsubRes.code, 'NOT_CONFIGURED');
  }
});

test('creates contact in Brevo and dispatches free welcome email when sender is configured', async () => {
  const calls: Array<{ url: string; method: string; body: Record<string, unknown> }> = [];
  const mockFetch = async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    calls.push({ url, method: init?.method || 'GET', body });
    return new Response(JSON.stringify({ id: 123 }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  };

  const provider = new BrevoNewsletterProvider(
    {
      apiKey: 'test-key-not-real',
      listId: 7,
      senderEmail: 'info@irumkhan.com',
      senderName: 'The Beauty Edit by Irum Khan',
    },
    mockFetch as typeof fetch,
  );

  const res = await provider.subscribe(sampleInput, {
    siteUrl: 'https://irumkhan.com',
  });

  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.status, 'subscribed');
    assert.equal(res.welcomeEmailSent, true);
  }
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, 'https://api.brevo.com/v3/contacts');
  assert.deepEqual(calls[0].body.listIds, [7]);
  assert.equal(
    (calls[0].body.attributes as Record<string, unknown>).FIRSTNAME,
    'Ayesha Khan',
  );
  assert.equal(
    (calls[0].body.attributes as Record<string, unknown>).BIRTHDAY,
    '1994-05-18',
  );
  assert.equal(calls[1].url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(provider.getStatus().sendsRemainingToday, 299);
});

test('handles duplicate Brevo contacts gracefully', async () => {
  const mockFetch = async () =>
    new Response(
      JSON.stringify({
        code: 'duplicate_parameter',
        message: 'Contact already exist',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );

  const provider = new BrevoNewsletterProvider(
    { apiKey: 'test-key-not-real', listId: 7 },
    mockFetch as typeof fetch,
  );

  const res = await provider.subscribe(sampleInput);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.status, 'already_subscribed');
  }
});

test('handles network errors and API rejections honestly', async () => {
  const networkFail = async () => {
    throw new Error('ECONNRESET');
  };
  const providerNet = new BrevoNewsletterProvider(
    { apiKey: 'test-key-not-real' },
    networkFail as typeof fetch,
  );
  const netRes = await providerNet.subscribe(sampleInput);
  assert.equal(netRes.ok, false);
  if (!netRes.ok) {
    assert.equal(netRes.code, 'NETWORK_ERROR');
  }

  const authFail = async () =>
    new Response(JSON.stringify({ message: 'Key not found' }), { status: 401 });
  const providerAuth = new BrevoNewsletterProvider(
    { apiKey: 'bad-key' },
    authFail as typeof fetch,
  );
  const authRes = await providerAuth.subscribe(sampleInput);
  assert.equal(authRes.ok, false);
  if (!authRes.ok) {
    assert.equal(authRes.code, 'PROVIDER_ERROR');
    assert.equal(authRes.httpStatus, 502);
  }
});

test('unsubscribes contact via Brevo PUT emailBlacklisted', async () => {
  let capturedUrl = '';
  let capturedBody: Record<string, unknown> = {};
  const mockFetch = async (input: string | URL | Request, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedBody = init?.body ? JSON.parse(String(init.body)) : {};
    return new Response(null, { status: 204 });
  };

  const provider = new BrevoNewsletterProvider(
    { apiKey: 'test-key-not-real', listId: 7 },
    mockFetch as typeof fetch,
  );

  const res = await provider.unsubscribe('ayesha@example.com');
  assert.equal(res.ok, true);
  assert.equal(
    capturedUrl,
    'https://api.brevo.com/v3/contacts/ayesha%40example.com',
  );
  assert.equal(capturedBody.emailBlacklisted, true);
  assert.deepEqual(capturedBody.unlinkListIds, [7]);
});

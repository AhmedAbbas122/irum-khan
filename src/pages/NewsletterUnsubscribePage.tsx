import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Info,
  Loader2,
  MailX,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { NEWSLETTER_BRAND, validateUnsubscribeEmail } from '../lib/newsletter';
import {
  NewsletterApiError,
  submitNewsletterUnsubscribe,
} from '../lib/newsletter-api';

export function NewsletterUnsubscribePage() {
  const { navigate } = useSalon();
  const [email, setEmail] = useState(() => {
    if (typeof window === 'undefined') return '';
    const param = new URLSearchParams(window.location.search).get('email') || '';
    return param.trim().slice(0, 180);
  });
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unconfiguredMsg, setUnconfiguredMsg] = useState<string | null>(null);
  const [confirmedEmail, setConfirmedEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setUnconfiguredMsg(null);

    let normalizedEmail: string;
    try {
      normalizedEmail = validateUnsubscribeEmail(email);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Please enter a valid email address.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitNewsletterUnsubscribe(
        normalizedEmail,
        websiteHoneypot,
      );
      setConfirmedEmail(res.email);
      setEmail('');
    } catch (err) {
      if (err instanceof NewsletterApiError && err.code === 'NOT_CONFIGURED') {
        setUnconfiguredMsg(err.message);
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to process your request right now.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#F5EFE8] text-[#171513] min-h-screen px-5 sm:px-8 flex items-center justify-center">
      <div className="max-w-lg w-full rounded-3xl bg-white border border-[#171513]/12 p-8 sm:p-10 shadow-[0_20px_50px_-28px_rgba(13,12,11,0.18)] space-y-6">
        <button
          type="button"
          onClick={() => navigate('/newsletter')}
          className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#A99586] hover:text-[#171513] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to {NEWSLETTER_BRAND.name}</span>
        </button>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#9B322C]">
            <MailX className="w-4 h-4" />
            <span>Unsubscribe</span>
          </div>
          <h1 className="font-serif-editorial text-4xl font-normal leading-tight">
            We&apos;re sorry to see you go.
          </h1>
          <p className="text-sm text-[#171513]/75 leading-relaxed">
            Enter your email address below to unsubscribe from{' '}
            {NEWSLETTER_BRAND.name}. We always honour your communication
            preferences.
          </p>
        </div>

        {confirmedEmail ? (
          <div
            role="status"
            data-testid="unsubscribe-confirmation"
            className="p-5 rounded-2xl bg-[#F5EFE8] border border-[#171513]/12 space-y-3"
          >
            <p className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#9B322C] font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>Unsubscribe Confirmed</span>
            </p>
            <p className="text-sm text-[#171513]/80 leading-relaxed">
              <strong>{confirmedEmail}</strong> has been unsubscribed from{' '}
              {NEWSLETTER_BRAND.name}. You can resubscribe anytime.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="unsub-website">Website</label>
              <input
                id="unsub-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHoneypot}
                onChange={(e) => setWebsiteHoneypot(e.target.value)}
              />
            </div>

            {unconfiguredMsg && (
              <div
                role="status"
                data-testid="unsubscribe-unconfigured-notice"
                className="p-4 rounded-xl bg-[#E8D5C4]/45 border border-[#B99A78]/60 flex items-start gap-2.5 text-xs text-[#171513] leading-relaxed"
              >
                <Info className="w-4 h-4 text-[#9B322C] shrink-0 mt-0.5" />
                <span>{unconfiguredMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                data-testid="unsubscribe-error"
                className="p-3.5 rounded-xl bg-[#9B322C]/10 border border-[#9B322C]/25 flex items-start gap-2.5 text-xs text-[#9B322C]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <label className="block space-y-1.5 text-xs">
              <span className="uppercase tracking-[0.14em] text-[#171513]/70 font-medium">
                Email Address *
              </span>
              <input
                type="email"
                required
                maxLength={180}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="your.email@example.com"
                className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 bg-[#F5EFE8]/45 text-sm text-[#171513] placeholder:text-[#A99586] focus:outline-none focus:border-[#9B322C]"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] px-6 py-3 rounded-xl bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium hover:bg-[#9B322C] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>Unsubscribe My Email</span>
              )}
            </button>
          </form>
        )}

        <p className="text-[11px] text-[#A99586] leading-relaxed">
          Need help directly? Message us on WhatsApp at{' '}
          <a
            href="https://wa.me/923334113322?text=Hi%2C%20I%20need%20help%20with%20my%20newsletter%20subscription%20at%20G-10."
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#171513] underline"
          >
            G-10 (0333 4113322)
          </a>{' '}
          or{' '}
          <a
            href="https://wa.me/923314113322?text=Hi%2C%20I%20need%20help%20with%20my%20newsletter%20subscription%20at%20F-6."
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#171513] underline"
          >
            F-6 (0331 4113322)
          </a>
          .
        </p>
      </div>
    </div>
  );
}

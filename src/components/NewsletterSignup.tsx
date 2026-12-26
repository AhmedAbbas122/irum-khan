import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Info,
  Loader2,
  Mail,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  NEWSLETTER_BRAND,
  NEWSLETTER_INTERESTS,
  validateNewsletterInput,
} from '../lib/newsletter';
import {
  NewsletterApiError,
  submitNewsletterSubscription,
} from '../lib/newsletter-api';
import { subscribeToNewsletter } from '../lib/salon-db';
import type { NewsletterCategory, NewsletterSource } from '../types';
import { LiveAmbientBackground, Reveal } from './MotionPrimitives';

interface NewsletterSignupProps {
  variant: 'section' | 'compact' | 'popup';
  source?: NewsletterSource;
  onSuccess?: () => void;
  showPageLink?: boolean;
}

export function NewsletterSignup({
  variant,
  source,
  onSuccess,
  showPageLink = true,
}: NewsletterSignupProps) {
  const { navigate } = useSalon();
  const resolvedSource: NewsletterSource =
    source ||
    (variant === 'section'
      ? 'home'
      : variant === 'popup'
        ? 'popup'
        : 'footer');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [birthday, setBirthday] = useState('');
  const [interest, setInterest] = useState<NewsletterCategory>('All Updates');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unconfiguredMsg, setUnconfiguredMsg] = useState<string | null>(null);
  const [resultStatus, setResultStatus] = useState<
    'subscribed' | 'already_subscribed' | null
  >(null);
  const [confirmedEmail, setConfirmedEmail] = useState('');
  const [welcomeSent, setWelcomeSent] = useState(false);

  const idPrefix = `ik-nl-${variant}-${resolvedSource}`;

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setUnconfiguredMsg(null);

    let validated;
    try {
      validated = validateNewsletterInput({
        fullName,
        email,
        birthday: birthday || null,
        marketingConsent,
        interest,
        source: resolvedSource,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Please review your details and try again.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const apiRes = await submitNewsletterSubscription({
        fullName: validated.fullName,
        email: validated.email,
        birthday: validated.birthday,
        marketingConsent: validated.marketingConsent,
        interest: validated.interest,
        source: validated.source,
        website: websiteHoneypot,
      });

      // Only sync to Firestore directory after Brevo confirms success
      if (apiRes.status === 'subscribed') {
        subscribeToNewsletter({
          fullName: validated.fullName,
          email: validated.email,
          birthday: validated.birthday,
          marketingConsent: true,
          provider: apiRes.provider,
          interest: validated.interest,
          source: validated.source,
        }).catch(() => {
          // Non-blocking admin backup mirror; Brevo already confirmed subscription
        });
      }

      try {
        localStorage.setItem('ik_beauty_edit_subscribed', '1');
      } catch {
        // Ignore storage errors in private browsing
      }

      setConfirmedEmail(apiRes.email);
      setResultStatus(apiRes.status);
      setWelcomeSent(apiRes.welcomeEmailSent);
      setFullName('');
      setEmail('');
      setBirthday('');
      setMarketingConsent(false);
      onSuccess?.();
    } catch (err) {
      if (err instanceof NewsletterApiError && err.code === 'NOT_CONFIGURED') {
        setUnconfiguredMsg(err.message);
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to subscribe right now. Please try again.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (variant === 'compact') {
    return (
      <div
        className="py-10 border-b border-white/10"
        data-testid="footer-newsletter"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-8">
          <div className="space-y-2 max-w-md">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#B99A78]">
              {NEWSLETTER_BRAND.name}
            </p>
            <p className="font-serif-editorial text-2xl sm:text-3xl text-[#F5EFE8] leading-snug">
              {NEWSLETTER_BRAND.headline}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] tracking-[0.14em] uppercase">
              <a
                href="/newsletter"
                onClick={(e) => go(e, '/newsletter')}
                className="text-[#B99A78] hover:text-[#F5EFE8] transition-colors inline-flex items-center gap-1"
              >
                <span>Explore Newsletter</span>
                <ArrowRight className="w-3 h-3" />
              </a>
              <a
                href="/newsletter/unsubscribe"
                onClick={(e) => go(e, '/newsletter/unsubscribe')}
                className="text-[#A99586] hover:text-[#F5EFE8] transition-colors"
              >
                Unsubscribe
              </a>
            </div>
          </div>

          <div className="w-full lg:max-w-xl space-y-2.5">
            {resultStatus ? (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white/5 border border-[#B99A78]/35 text-xs text-[#E8D5C4]"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#B99A78] shrink-0" />
                  <span>
                    {resultStatus === 'already_subscribed'
                      ? `${confirmedEmail} is already subscribed to ${NEWSLETTER_BRAND.name}.`
                      : `Welcome — ${confirmedEmail} has been added to ${NEWSLETTER_BRAND.listName}.`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setResultStatus(null)}
                  className="text-[11px] uppercase tracking-[0.14em] text-[#B99A78] hover:text-[#F5EFE8] underline"
                >
                  Add Another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                {/* Honeypot anti-spam field */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor={`${idPrefix}-website`}>Website</label>
                  <input
                    id={`${idPrefix}-website`}
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={websiteHoneypot}
                    onChange={(e) => setWebsiteHoneypot(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <label className="sr-only" htmlFor={`${idPrefix}-name`}>
                    Your name
                  </label>
                  <input
                    id={`${idPrefix}-name`}
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Your name"
                    className="sm:col-span-4 min-h-[46px] px-4 rounded-xl bg-white/5 border border-white/15 text-sm text-[#F5EFE8] placeholder:text-[#A99586] focus:outline-none focus:border-[#B99A78]"
                  />
                  <label className="sr-only" htmlFor={`${idPrefix}-email`}>
                    Email address
                  </label>
                  <input
                    id={`${idPrefix}-email`}
                    type="email"
                    required
                    maxLength={180}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Email address"
                    className="sm:col-span-5 min-h-[46px] px-4 rounded-xl bg-white/5 border border-white/15 text-sm text-[#F5EFE8] placeholder:text-[#A99586] focus:outline-none focus:border-[#B99A78]"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-luxury liquid-hover sm:col-span-3 min-h-[46px] px-4 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.14em] uppercase font-medium whitespace-nowrap disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin relative z-10" />
                        <span className="relative z-10">Joining</span>
                      </>
                    ) : (
                      <span className="relative z-10">Subscribe</span>
                    )}
                  </button>
                </div>

                <label
                  htmlFor={`${idPrefix}-consent`}
                  className="flex items-start gap-2.5 text-[11px] leading-relaxed text-[#A99586] cursor-pointer select-none"
                >
                  <input
                    id={`${idPrefix}-consent`}
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => {
                      setMarketingConsent(e.target.checked);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    className="mt-0.5 accent-[#9B322C] w-3.5 h-3.5 shrink-0"
                  />
                  <span>
                    I agree to receive beauty tips, updates, and exclusive offers from Irum Khan Salon by email. Unsubscribe anytime.
                  </span>
                </label>
              </form>
            )}

            {unconfiguredMsg && (
              <div
                role="status"
                className="flex items-start gap-2 p-3 rounded-xl bg-white/5 border border-[#B99A78]/35 text-[11px] text-[#E8D5C4]"
              >
                <Info className="w-3.5 h-3.5 text-[#B99A78] shrink-0 mt-0.5" />
                <span>
                  {unconfiguredMsg}{' '}
                  <a
                    href="/newsletter"
                    onClick={(e) => go(e, '/newsletter')}
                    className="underline text-[#B99A78] hover:text-[#F5EFE8]"
                  >
                    View free setup steps
                  </a>
                  .
                </span>
              </div>
            )}

            {errorMsg && (
              <p
                role="alert"
                className="inline-flex items-center gap-1.5 text-xs text-[#E8D5C4]"
              >
                <AlertCircle className="w-3.5 h-3.5 text-[#9B322C] shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'popup') {
    return (
      <div className="space-y-4">
        {resultStatus ? (
          <div role="status" className="space-y-2.5 py-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.16em] uppercase text-[#9B322C] font-medium">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {resultStatus === 'already_subscribed'
                  ? 'Already Subscribed'
                  : 'Subscribed'}
              </span>
            </div>
            <p className="text-xs text-[#171513]/80 leading-relaxed">
              {resultStatus === 'already_subscribed'
                ? `${confirmedEmail} is already on ${NEWSLETTER_BRAND.name}.`
                : `Welcome to ${NEWSLETTER_BRAND.name}! ${confirmedEmail} has been confirmed.`}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            <div className="sr-only" aria-hidden="true">
              <label htmlFor={`${idPrefix}-website`}>Website</label>
              <input
                id={`${idPrefix}-website`}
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
                className="p-2.5 rounded-lg bg-[#E8D5C4]/45 border border-[#B99A78]/50 flex items-start gap-2 text-[11px] text-[#171513]"
              >
                <Info className="w-3.5 h-3.5 text-[#9B322C] shrink-0 mt-0.5" />
                <span>
                  Brevo Free API key is not configured yet — nothing was saved.{' '}
                  <a
                    href="/newsletter"
                    onClick={(e) => go(e, '/newsletter')}
                    className="underline text-[#9B322C]"
                  >
                    Setup guide
                  </a>
                </span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="p-2.5 rounded-lg bg-[#9B322C]/10 border border-[#9B322C]/25 flex items-start gap-2 text-[11px] text-[#9B322C]"
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <input
              type="text"
              required
              maxLength={120}
              aria-label="Your name"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Your name *"
              className="w-full h-10 px-3 rounded-lg border border-[#171513]/20 bg-white text-xs text-[#171513] placeholder:text-[#A99586] focus:outline-none focus:border-[#9B322C]"
            />
            <input
              type="email"
              required
              maxLength={180}
              aria-label="Email address"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="Email address *"
              className="w-full h-10 px-3 rounded-lg border border-[#171513]/20 bg-white text-xs text-[#171513] placeholder:text-[#A99586] focus:outline-none focus:border-[#9B322C]"
            />
            <label
              htmlFor={`${idPrefix}-consent`}
              className="flex items-start gap-2 text-[11px] leading-snug text-[#171513]/75 cursor-pointer select-none"
            >
              <input
                id={`${idPrefix}-consent`}
                type="checkbox"
                checked={marketingConsent}
                onChange={(e) => {
                  setMarketingConsent(e.target.checked);
                  if (errorMsg) setErrorMsg(null);
                }}
                className="mt-0.5 accent-[#9B322C] w-3.5 h-3.5 shrink-0"
              />
              <span>
                I consent to receive beauty emails from Irum Khan Salon.
              </span>
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="btn-luxury liquid-hover w-full min-h-[42px] px-5 rounded-lg liquid-glass-crimson text-[#F5EFE8] text-[11px] tracking-[0.16em] uppercase font-medium disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin relative z-10" />
                  <span className="relative z-10">Subscribing...</span>
                </>
              ) : (
                <span className="relative z-10">Subscribe Free</span>
              )}
            </button>
          </form>
        )}
      </div>
    );
  }

  return (
    <section
      id="newsletter"
      data-testid={
        resolvedSource === 'newsletter_page'
          ? 'dedicated-newsletter-section'
          : 'home-newsletter'
      }
      className="relative overflow-hidden bg-[#F5EFE8] text-[#171513] py-20 sm:py-24 border-t border-[#171513]/10"
    >
      <LiveAmbientBackground variant="light" />
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        <Reveal className="lg:col-span-5 space-y-5">
          <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
            {resolvedSource === 'newsletter_page'
              ? 'Complimentary Subscription'
              : NEWSLETTER_BRAND.name}
          </p>
          <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
            {resolvedSource === 'newsletter_page'
              ? 'Reserve Your Spot on the Guest List.'
              : NEWSLETTER_BRAND.headline}
          </h2>
          <p className="text-base leading-relaxed text-[#171513]/80">
            {resolvedSource === 'newsletter_page'
              ? 'Add your name, email, and optional birthday for personalised seasonal notes and celebration invitations from our Islamabad sanctuary.'
              : NEWSLETTER_BRAND.supportingText}
          </p>
          <p className="text-xs tracking-[0.12em] uppercase text-[#A99586]">
            Free forever · Curated dispatches · Unsubscribe anytime
          </p>
          {showPageLink && resolvedSource !== 'newsletter_page' && (
            <div className="pt-1">
              <a
                href="/newsletter"
                onClick={(e) => go(e, '/newsletter')}
                className="editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase font-medium text-[#171513] hover:text-[#9B322C] transition-colors"
              >
                <span>Preview Templates &amp; Topics</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </Reveal>

        <Reveal delay={0.08} className="lg:col-span-7">
          <div className="rounded-3xl bg-white border border-[#171513]/12 p-7 sm:p-10 shadow-[0_20px_50px_-28px_rgba(13,12,11,0.18)]">
            {resultStatus ? (
              <div
                role="status"
                className="space-y-4 py-4"
                data-testid="newsletter-confirmation"
              >
                <div className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#9B322C] font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {resultStatus === 'already_subscribed'
                      ? 'Already Subscribed'
                      : 'Subscription Confirmed'}
                  </span>
                </div>
                <h3 className="font-serif-editorial text-3xl text-[#171513]">
                  {resultStatus === 'already_subscribed'
                    ? 'You are already on our Beauty Edit list.'
                    : `Welcome to ${NEWSLETTER_BRAND.name}.`}
                </h3>
                <p className="text-sm text-[#171513]/75 leading-relaxed">
                  {resultStatus === 'already_subscribed' ? (
                    <>
                      <span className="font-medium text-[#171513]">
                        {confirmedEmail}
                      </span>{' '}
                      is already registered on{' '}
                      <span className="font-medium text-[#171513]">
                        {NEWSLETTER_BRAND.listName}
                      </span>
                      .
                    </>
                  ) : (
                    <>
                      <span className="font-medium text-[#171513]">
                        {confirmedEmail}
                      </span>{' '}
                      has been confirmed on{' '}
                      <span className="font-medium text-[#171513]">
                        {NEWSLETTER_BRAND.listName}
                      </span>
                      {welcomeSent
                        ? ', and a welcome email has been dispatched.'
                        : '.'}
                    </>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setResultStatus(null)}
                  className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase font-medium text-[#9B322C] hover:text-[#171513] underline pt-1"
                >
                  Subscribe Another Email Address
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                noValidate
                className="space-y-5"
                data-testid={
                  resolvedSource === 'newsletter_page'
                    ? 'dedicated-newsletter-form'
                    : 'home-newsletter-form'
                }
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#171513]/10">
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[#9B322C]" />
                    <p className="text-xs tracking-[0.16em] uppercase text-[#171513]/75 font-medium">
                      Join {NEWSLETTER_BRAND.name}
                    </p>
                  </div>
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#A99586]">
                    Free
                  </span>
                </div>

                {/* Honeypot anti-spam field */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor={`${idPrefix}-website`}>Website</label>
                  <input
                    id={`${idPrefix}-website`}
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
                    data-testid="newsletter-unconfigured-notice"
                    className="p-4 rounded-xl bg-[#E8D5C4]/45 border border-[#B99A78]/60 flex items-start gap-2.5 text-xs text-[#171513] leading-relaxed"
                  >
                    <Info className="w-4 h-4 text-[#9B322C] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-medium">
                        Newsletter delivery is awaiting Brevo Free API setup
                      </p>
                      <p className="text-[#171513]/80">{unconfiguredMsg}</p>
                      {resolvedSource !== 'newsletter_page' && (
                        <a
                          href="/newsletter"
                          onClick={(e) => go(e, '/newsletter')}
                          className="inline-block underline text-[#9B322C] font-medium pt-0.5"
                        >
                          View Brevo Free setup checklist
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    data-testid="newsletter-error"
                    className="p-3.5 rounded-xl bg-[#9B322C]/10 border border-[#9B322C]/25 flex items-start gap-2.5 text-xs text-[#9B322C]"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block space-y-1.5 text-xs">
                    <span className="uppercase tracking-[0.14em] text-[#171513]/70 font-medium">
                      Your Name *
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      placeholder="e.g. Ayesha Khan"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 bg-[#F5EFE8]/45 text-sm text-[#171513] placeholder:text-[#A99586] focus:outline-none focus:border-[#9B322C]"
                    />
                  </label>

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

                  <label className="block space-y-1.5 text-xs">
                    <span className="uppercase tracking-[0.14em] text-[#171513]/70 font-medium">
                      Birthday (Optional)
                    </span>
                    <input
                      type="date"
                      value={birthday}
                      onChange={(e) => {
                        setBirthday(e.target.value);
                        if (errorMsg) setErrorMsg(null);
                      }}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 bg-[#F5EFE8]/45 text-sm text-[#171513] focus:outline-none focus:border-[#9B322C]"
                    />
                  </label>

                  <label className="block space-y-1.5 text-xs">
                    <span className="uppercase tracking-[0.14em] text-[#171513]/70 font-medium">
                      Preferred Category
                    </span>
                    <select
                      value={interest}
                      onChange={(e) =>
                        setInterest(e.target.value as NewsletterCategory)
                      }
                      className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 bg-[#F5EFE8]/45 text-sm text-[#171513] focus:outline-none focus:border-[#9B322C]"
                    >
                      {NEWSLETTER_INTERESTS.map((topic) => (
                        <option key={topic} value={topic}>
                          {topic}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label
                  htmlFor={`${idPrefix}-consent`}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F5EFE8]/60 border border-[#171513]/10 text-xs leading-relaxed text-[#171513]/80 cursor-pointer select-none"
                >
                  <input
                    id={`${idPrefix}-consent`}
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => {
                      setMarketingConsent(e.target.checked);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    className="mt-0.5 accent-[#9B322C] w-4 h-4 shrink-0"
                  />
                  <span>
                    I give marketing consent to receive{' '}
                    <strong>{NEWSLETTER_BRAND.name}</strong> emails including
                    beauty tips, salon updates, birthday notes, and exclusive
                    offers. I can unsubscribe at any time. *
                  </span>
                </label>

                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-luxury liquid-hover min-h-[48px] px-7 py-3.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap disabled:opacity-60 inline-flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin relative z-10" />
                        <span className="relative z-10">Subscribing...</span>
                      </>
                    ) : (
                      <span className="relative z-10">Subscribe to The Edit</span>
                    )}
                  </button>
                  <span className="text-[11px] text-[#A99586]">
                    List: {NEWSLETTER_BRAND.listName}
                  </span>
                </div>
              </form>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

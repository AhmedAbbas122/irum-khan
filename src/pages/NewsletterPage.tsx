import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarHeart,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Gift,
  Mail,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  NEWSLETTER_BRAND,
  NEWSLETTER_CAMPAIGN_CATEGORIES,
} from '../lib/newsletter';
import { fetchNewsletterProviderStatus } from '../lib/newsletter-api';
import {
  getNewsletterTemplatePreset,
  renderNewsletterEmailHtml,
} from '../lib/newsletter-template';
import type { NewsletterCategory, NewsletterProviderStatus } from '../types';
import { NewsletterSignup } from '../components/NewsletterSignup';
import { LiveAmbientBackground, Reveal } from '../components/MotionPrimitives';

type TemplateKey = Exclude<NewsletterCategory, 'All Updates'> | 'Welcome';

const CATEGORY_DESCRIPTIONS: Record<
  Exclude<NewsletterCategory, 'All Updates'>,
  string
> = {
  'Beauty Tips & Advice':
    'Practical hair, skin, and makeup guidance directly from our Islamabad studio specialists.',
  'New Treatments & Services':
    'First looks at newly launched salon treatments, spa rituals, and academy offerings.',
  'Salon News & Announcements':
    'Studio updates, bridal booking window openings, academy intakes, and seasonal hours.',
  'Seasonal Beauty Offers':
    'Curated treatment pairings tailored for winter hydration, summer radiance, and festive dates.',
  'Exclusive Customer Promotions':
    'Private subscriber-only invitations and seasonal salon privileges before public release.',
  'Birthday Offers':
    'Thoughtful birthday-month notes and IK Rewards celebration opportunities.',
  'Loyalty Programme Updates':
    'Member tier highlights, bonus point events, and newly added redeemable treatments.',
  'Special Events & Celebrations':
    'Invitations to bridal showcases, open studio days, and seasonal salon gatherings.',
};

const TEMPLATE_KEYS: TemplateKey[] = [
  'Welcome',
  ...NEWSLETTER_CAMPAIGN_CATEGORIES,
];

export function NewsletterPage() {
  const { navigate } = useSalon();
  const [providerStatus, setProviderStatus] =
    useState<NewsletterProviderStatus | null>(null);
  const [statusError, setStatusError] = useState(false);

  const [selectedTemplate, setSelectedTemplate] =
    useState<TemplateKey>('Welcome');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>(
    'desktop',
  );
  const [copiedHtml, setCopiedHtml] = useState(false);

  useEffect(() => {
    let active = true;
    fetchNewsletterProviderStatus()
      .then((res) => {
        if (active) setProviderStatus(res);
      })
      .catch(() => {
        if (active) setStatusError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const siteUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'https://irumkhan.com';
  }, []);

  const templateHtml = useMemo(() => {
    const preset = getNewsletterTemplatePreset(selectedTemplate, {
      siteUrl,
      recipientName: 'Ayesha',
      unsubscribeUrl: `${siteUrl}/newsletter/unsubscribe`,
    });
    return renderNewsletterEmailHtml(preset);
  }, [selectedTemplate, siteUrl]);

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(templateHtml);
      setCopiedHtml(true);
      window.setTimeout(() => setCopiedHtml(false), 2400);
    } catch {
      setCopiedHtml(false);
    }
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([templateHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `the-beauty-edit-${selectedTemplate
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pt-20 bg-[#F5EFE8] text-[#171513] min-h-screen">
      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-[#0D0C0B] text-[#F5EFE8] py-20 sm:py-24 border-b border-white/10">
        <LiveAmbientBackground variant="dark" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
              {NEWSLETTER_BRAND.name}
            </p>
            <h1 className="font-serif-editorial text-5xl sm:text-6xl leading-[1.04] font-normal headline-balance">
              {NEWSLETTER_BRAND.headline}
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#E8D5C4]/90 max-w-2xl">
              {NEWSLETTER_BRAND.supportingText}
            </p>
          </div>

          {/* Honest Brevo Free-Plan Connection Card */}
          <div
            className="lg:col-span-5 rounded-2xl bg-white/5 border border-white/15 p-6 space-y-3"
            data-testid="brevo-status-card"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] tracking-[0.18em] uppercase text-[#B99A78]">
                Email Platform · Free Plan Only
              </span>
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#E8D5C4]">
                PKR 0
              </span>
            </div>

            {statusError ? (
              <div className="flex items-start gap-2 text-xs text-[#E8D5C4]">
                <AlertCircle className="w-4 h-4 text-[#9B322C] shrink-0 mt-0.5" />
                <span>Could not check live connection status right now.</span>
              </div>
            ) : providerStatus === null ? (
              <p className="text-xs text-[#A99586]">
                Checking Brevo Free-plan connection...
              </p>
            ) : providerStatus.configured ? (
              <div className="space-y-2 text-xs text-[#E8D5C4]">
                <p className="inline-flex items-center gap-2 font-medium text-[#F5EFE8]">
                  <CheckCircle2 className="w-4 h-4 text-[#B99A78]" />
                  <span>Connected to Brevo Free Plan</span>
                </p>
                <p className="text-[#A99586]">
                  List: {providerStatus.listName} ·{' '}
                  {providerStatus.sendsRemainingToday}/
                  {providerStatus.dailySendLimit} free sends remaining today.
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-[#E8D5C4]">
                <p className="inline-flex items-center gap-2 font-medium text-[#F5EFE8]">
                  <AlertCircle className="w-4 h-4 text-[#B99A78]" />
                  <span>Awaiting Brevo Free API Key</span>
                </p>
                <p className="text-[#A99586] leading-relaxed">
                  No signups are stored as confirmed until{' '}
                  <code className="text-[#E8D5C4]">BREVO_API_KEY</code> is added
                  to server secrets. Respects Free-plan limits (
                  {providerStatus.dailySendLimit} emails/day ·{' '}
                  {providerStatus.contactStorageLimit.toLocaleString()} contacts).
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Subscription Section */}
      <NewsletterSignup
        variant="section"
        source="newsletter_page"
        showPageLink={false}
      />

      {/* 8 Campaign Categories */}
      <section className="py-20 bg-white border-t border-[#171513]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <Reveal className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Editorial Pillars
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl font-normal">
              Eight Curated Campaign Categories
            </h2>
            <p className="text-sm sm:text-base text-[#171513]/75 leading-relaxed">
              Every issue of {NEWSLETTER_BRAND.name} falls into one of eight focused categories so our communications stay thoughtful and relevant.
            </p>
          </Reveal>

          <div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
            data-testid="newsletter-categories-grid"
          >
            {NEWSLETTER_CAMPAIGN_CATEGORIES.map((category, idx) => (
              <div
                key={category}
                className="rounded-2xl bg-[#F5EFE8]/65 border border-[#171513]/10 p-6 flex flex-col justify-between gap-4 hover:border-[#B99A78] transition-colors"
              >
                <div className="space-y-3">
                  <span className="font-serif-editorial text-2xl text-[#9B322C] tabular-nums">
                    0{idx + 1}
                  </span>
                  <h3 className="font-serif-editorial text-2xl leading-snug text-[#171513]">
                    {category}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#171513]/75">
                    {CATEGORY_DESCRIPTIONS[category]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTemplate(category);
                    document
                      .getElementById('template-studio')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left text-[11px] tracking-[0.16em] uppercase text-[#9B322C] hover:text-[#171513] font-medium"
                >
                  Preview Template →
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Free Automation Overview */}
      <section className="py-20 bg-[#F5EFE8] border-t border-[#171513]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <Reveal className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Free Automations Only
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl font-normal">
              Prepared for Brevo&apos;s Permanent Free Tier
            </h2>
            <p className="text-sm sm:text-base text-[#171513]/75 leading-relaxed">
              No paid plans, no email credits, and no trials. All templates below run inside Brevo&apos;s Free allowance of 300 sends/day and 100,000 stored contacts.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-white border border-[#171513]/10 p-7 space-y-3">
              <Mail className="w-5 h-5 text-[#9B322C]" />
              <h3 className="font-serif-editorial text-2xl">Welcome Email</h3>
              <p className="text-sm text-[#171513]/75 leading-relaxed">
                Dispatched server-side via Brevo&apos;s free transactional API after a new subscriber confirms — automatically guarded by the 300/day free cap.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#171513]/10 p-7 space-y-3">
              <CalendarHeart className="w-5 h-5 text-[#9B322C]" />
              <h3 className="font-serif-editorial text-2xl">Birthday Email</h3>
              <p className="text-sm text-[#171513]/75 leading-relaxed">
                Captures optional <code className="text-xs">BIRTHDAY</code> attribute in Brevo so you can segment birthday-month campaigns using our ready-made template.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#171513]/10 p-7 space-y-3">
              <Gift className="w-5 h-5 text-[#9B322C]" />
              <h3 className="font-serif-editorial text-2xl">
                Seasonal &amp; Promo Editions
              </h3>
              <p className="text-sm text-[#171513]/75 leading-relaxed">
                Reusable responsive HTML editions ready to paste into Brevo Free campaigns with one-click copy or download below.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reusable Branded Email Template Preview */}
      <section
        id="template-studio"
        className="py-20 bg-white border-t border-[#171513]/10"
        data-testid="newsletter-template-preview"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
                Reusable HTML Template
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl font-normal">
                Desktop &amp; Mobile Email Preview
              </h2>
              <p className="text-sm text-[#171513]/75 leading-relaxed">
                Includes Irum Khan Salon logo, header, hero image, headline, editorial note, featured beauty tips, promo offer block, CTA button, salon contact details, social links, and unsubscribe footer.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyHtml}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#171513]/20 text-xs tracking-[0.14em] uppercase hover:border-[#171513] transition-colors"
              >
                {copiedHtml ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedHtml ? 'Copied HTML' : 'Copy HTML'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase hover:bg-[#9B322C] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .html</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-[#F5EFE8] border border-[#171513]/10">
            <div className="flex items-center gap-3 w-full md:w-auto">
              <label
                htmlFor="template-category-select"
                className="text-xs tracking-[0.14em] uppercase text-[#171513]/70 font-medium whitespace-nowrap"
              >
                Edition
              </label>
              <select
                id="template-category-select"
                value={selectedTemplate}
                onChange={(e) =>
                  setSelectedTemplate(e.target.value as TemplateKey)
                }
                className="h-10 px-3.5 rounded-xl border border-[#171513]/20 bg-white text-sm text-[#171513] w-full md:w-80 focus:outline-none focus:border-[#9B322C]"
              >
                {TEMPLATE_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {key === 'Welcome' ? 'Welcome Email (Automation)' : key}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs tracking-[0.12em] uppercase border transition-colors ${
                  previewDevice === 'desktop'
                    ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                    : 'bg-white text-[#171513]/75 border-[#171513]/15'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs tracking-[0.12em] uppercase border transition-colors ${
                  previewDevice === 'mobile'
                    ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                    : 'bg-white text-[#171513]/75 border-[#171513]/15'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center bg-[#EFE6DC] border border-[#171513]/12 rounded-2xl p-4 sm:p-8 overflow-x-auto">
            <iframe
              title={`${NEWSLETTER_BRAND.name} email template preview`}
              sandbox=""
              srcDoc={templateHtml}
              className={`bg-white border border-[#171513]/15 rounded-lg transition-all duration-300 ${
                previewDevice === 'mobile' ? 'w-[375px]' : 'w-full max-w-[660px]'
              } h-[760px]`}
            />
          </div>
        </div>
      </section>

      {/* Free Setup Guide & Unsubscribe Link */}
      <section className="py-16 bg-[#F5EFE8] border-t border-[#171513]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 rounded-2xl bg-white border border-[#171513]/10 p-7 sm:p-8 space-y-5">
            <div className="flex items-center gap-2.5 text-xs tracking-[0.18em] uppercase text-[#9B322C]">
              <Sparkles className="w-4 h-4" />
              <span>Connect Brevo Free Plan (PKR 0)</span>
            </div>
            <h3 className="font-serif-editorial text-3xl font-normal">
              Quick Activation Checklist
            </h3>
            <ol className="space-y-3 text-sm text-[#171513]/80 list-decimal pl-5 leading-relaxed">
              <li>
                Create a permanent free account at{' '}
                <a
                  href="https://www.brevo.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-[#9B322C]"
                >
                  brevo.com
                </a>{' '}
                (no paid plan, credits, or card needed).
              </li>
              <li>
                Create a contact list named{' '}
                <strong>{NEWSLETTER_BRAND.listName}</strong> and copy its
                numeric List ID.
              </li>
              <li>
                Create contact attributes in Brevo: <code>FIRSTNAME</code>,{' '}
                <code>BIRTHDAY</code>, <code>MARKETING_CONSENT</code>,{' '}
                <code>CONSENT_DATE</code>, <code>NEWSLETTER_CATEGORY</code>, and{' '}
                <code>SIGNUP_SOURCE</code>.
              </li>
              <li>
                Verify your sender email (e.g. <code>info@irumkhan.com</code>)
                and add <code>BREVO_API_KEY</code>, <code>BREVO_LIST_ID</code>,
                and <code>BREVO_SENDER_EMAIL</code> as server secrets (never
                prefixed with <code>VITE_</code>).
              </li>
            </ol>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-[#171513] text-[#F5EFE8] p-7 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <ShieldCheck className="w-5 h-5 text-[#B99A78]" />
              <h3 className="font-serif-editorial text-3xl font-normal">
                Consent &amp; Privacy
              </h3>
              <p className="text-sm text-[#E8D5C4]/80 leading-relaxed">
                Subscribers are only added with explicit marketing consent. Your
                API keys stay exclusively on the server, and every edition
                includes a direct unsubscribe option.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/newsletter/unsubscribe')}
              className="w-full py-3 px-4 rounded-xl border border-[#B99A78]/50 text-xs tracking-[0.16em] uppercase text-[#E8D5C4] hover:bg-white/10 transition-colors"
            >
              Manage Unsubscribe
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

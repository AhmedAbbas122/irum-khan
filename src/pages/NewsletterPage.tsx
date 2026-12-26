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
    'Simple hair, skin, and makeup tips from our Islamabad salon team.',
  'New Treatments & Services':
    'First looks at new salon services, facials, and academy courses.',
  'Salon News & Announcements':
    'Branch updates, bridal booking windows, academy dates, and holiday hours.',
  'Seasonal Beauty Offers':
    'Seasonal hair and skin care offers for winter, summer, and festive events.',
  'Exclusive Customer Promotions':
    'Subscriber-only offers and seasonal invitations before public release.',
  'Birthday Offers':
    'Warm birthday notes and special treats for newsletter subscribers.',
  'Loyalty Programme Updates':
    'Digital stamp card updates and free reward reminders.',
  'Special Events & Celebrations':
    'Invitations to bridal days, open house events, and salon celebrations.',
};

const TEMPLATE_KEYS: TemplateKey[] = [
  'Welcome',
  ...NEWSLETTER_CAMPAIGN_CATEGORIES,
];

export function NewsletterPage() {
  const { navigate } = useSalon();
  const [providerStatus, setProviderStatus] =
    useState<NewsletterProviderStatus | null>(null);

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
        if (active) setProviderStatus(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const siteUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return '';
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
      {/* Hero */}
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

          <div className="lg:col-span-5 rounded-2xl bg-white/5 border border-white/15 p-6 space-y-3">
            <span className="text-[11px] tracking-[0.18em] uppercase text-[#B99A78]">
              Stay Connected
            </span>
            {providerStatus?.configured ? (
              <div className="space-y-2 text-xs text-[#E8D5C4]">
                <p className="inline-flex items-center gap-2 font-medium text-[#F5EFE8]">
                  <CheckCircle2 className="w-4 h-4 text-[#B99A78]" />
                  <span>Newsletter signups are open</span>
                </p>
                <p className="text-[#A99586] leading-relaxed">
                  Subscribe below for hair and skin care tips, bridal booking reminders, and seasonal offers from our G-10 and F-6 branches.
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-[#E8D5C4]">
                <p className="inline-flex items-center gap-2 font-medium text-[#F5EFE8]">
                  <AlertCircle className="w-4 h-4 text-[#B99A78]" />
                  <span>Updates &amp; Offers</span>
                </p>
                <p className="text-[#A99586] leading-relaxed">
                  Our email newsletter is currently being connected. In the meantime, follow{' '}
                  <a
                    href="https://www.instagram.com/irumkhansalon/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-[#E8D5C4]"
                  >
                    @irumkhansalon
                  </a>{' '}
                  or message us on WhatsApp for offers and booking updates.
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

      {/* 8 Topic Categories */}
      <section className="py-20 bg-white border-t border-[#171513]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <Reveal className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              What We Send
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl font-normal">
              Topics Covered in Our Newsletter
            </h2>
            <p className="text-sm sm:text-base text-[#171513]/75 leading-relaxed">
              Every issue of {NEWSLETTER_BRAND.name} focuses on helpful beauty advice and salon updates worth reading.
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
                      .getElementById('template-preview')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-left text-[11px] tracking-[0.16em] uppercase text-[#9B322C] hover:text-[#171513] font-medium"
                >
                  Preview Edition →
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What to Expect */}
      <section className="py-20 bg-[#F5EFE8] border-t border-[#171513]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <Reveal className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Simple &amp; Respectful
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl font-normal">
              What You&apos;ll Receive
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-white border border-[#171513]/10 p-7 space-y-3">
              <Mail className="w-5 h-5 text-[#9B322C]" />
              <h3 className="font-serif-editorial text-2xl">Welcome Note</h3>
              <p className="text-sm text-[#171513]/75 leading-relaxed">
                A short welcome email with our latest branch contact details and care tips.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#171513]/10 p-7 space-y-3">
              <CalendarHeart className="w-5 h-5 text-[#9B322C]" />
              <h3 className="font-serif-editorial text-2xl">Birthday Note</h3>
              <p className="text-sm text-[#171513]/75 leading-relaxed">
                Add your birthday if you&apos;d like a warm note and seasonal offer during your birthday month.
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#171513]/10 p-7 space-y-3">
              <Gift className="w-5 h-5 text-[#9B322C]" />
              <h3 className="font-serif-editorial text-2xl">
                Seasonal Offers
              </h3>
              <p className="text-sm text-[#171513]/75 leading-relaxed">
                Early reminders for wedding season bookings, hair and skin care offers, and new academy dates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Email Preview */}
      <section
        id="template-preview"
        className="py-20 bg-white border-t border-[#171513]/10"
        data-testid="newsletter-template-preview"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
                Sample Email
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl font-normal">
                Desktop &amp; Mobile Preview
              </h2>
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
                    {key === 'Welcome' ? 'Welcome Email' : key}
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
              title={`${NEWSLETTER_BRAND.name} email preview`}
              sandbox=""
              srcDoc={templateHtml}
              className={`bg-white border border-[#171513]/15 rounded-lg transition-all duration-300 ${
                previewDevice === 'mobile' ? 'w-[375px]' : 'w-full max-w-[660px]'
              } h-[760px]`}
            />
          </div>
        </div>
      </section>

      {/* Privacy & Unsubscribe */}
      <section className="py-16 bg-[#F5EFE8] border-t border-[#171513]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="rounded-2xl bg-[#171513] text-[#F5EFE8] p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase text-[#B99A78]">
                <ShieldCheck className="w-4 h-4" />
                <span>Consent &amp; Privacy</span>
              </div>
              <p className="text-sm text-[#E8D5C4]/85 leading-relaxed">
                We only email people who opt in, and every newsletter includes a simple one-click unsubscribe link.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/newsletter/unsubscribe')}
                className="py-3 px-5 rounded-xl border border-[#B99A78]/50 text-xs tracking-[0.16em] uppercase text-[#E8D5C4] hover:bg-white/10 transition-colors inline-flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Manage Unsubscribe</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

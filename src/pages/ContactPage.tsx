import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { submitContactInquiry } from '../lib/salon-db';
import {
  buildBranchWhatsAppUrl,
  SALON_BRANCHES,
  SALON_INSTAGRAM_HANDLE,
  SALON_INSTAGRAM_URL,
} from '../data/salonBranches';
import {
  LUXURY_EASE,
  LiveAmbientBackground,
  Reveal,
} from '../components/MotionPrimitives';

export function ContactPage() {
  const { data } = useSalon();
  const settings = data?.settings;
  const email =
    settings?.email &&
    settings.email.trim() &&
    settings.email.trim().toLowerCase() !== 'info@irumkhan.com'
      ? settings.email.trim()
      : '';

  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await submitContactInquiry({
        name,
        email: senderEmail,
        phone,
        subject,
        message,
      });
      setSent(true);
      setName('');
      setSenderEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      <section className="relative overflow-hidden bg-[#171513] text-[#F5EFE8] py-16 sm:py-24">
        <LiveAmbientBackground variant="dark" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: LUXURY_EASE }}
          className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-4"
        >
          <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
            Two Branches in Islamabad
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal headline-balance">
            Contact Us
          </h1>
          <p className="text-base text-[#E8D5C4]/85 max-w-xl">
            Call or message our G-10 or F-6 branch on WhatsApp for appointments, bridal enquiries, hair colour, facials, or Pivot Point Academy courses.
          </p>
        </motion.div>
      </section>

      <section className="relative overflow-hidden">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20 space-y-14">
          {/* Both Branch Cards + Maps */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {SALON_BRANCHES.map((branch) => (
              <Reveal
                key={branch.id}
                className="rounded-3xl bg-white border border-[#171513]/12 overflow-hidden flex flex-col justify-between shadow-[0_14px_34px_-22px_rgba(13,12,11,0.16)]"
              >
                <div className="p-6 sm:p-8 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif-editorial text-3xl text-[#171513]">
                      {branch.shortName} Branch
                    </h2>
                    <a
                      href={branch.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5EFE8] text-xs text-[#171513] border border-[#171513]/10 tabular-nums"
                    >
                      <Star className="w-3.5 h-3.5 fill-[#B99A78] text-[#B99A78]" />
                      <span>
                        {branch.googleRating} ({branch.googleReviewCount} reviews)
                      </span>
                    </a>
                  </div>

                  <div className="space-y-3 text-sm text-[#171513]/85">
                    <p className="flex items-start gap-2.5">
                      <MapPin className="w-4 h-4 text-[#9B322C] mt-1 shrink-0" />
                      <span>{branch.address}</span>
                    </p>
                    <p className="text-xs text-[#A99586]">
                      {branch.hoursLabel} · Google rating checked {branch.googleRatingCheckedDate}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={buildBranchWhatsAppUrl(branch.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#25D366] text-[#0D0C0B] text-xs font-semibold hover:bg-[#1ebe5a] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>WhatsApp {branch.whatsappDisplay}</span>
                    </a>
                    {branch.phoneDisplay && branch.phoneTelHref && (
                      <a
                        href={branch.phoneTelHref}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-[#171513]/20 text-[#171513] text-xs font-medium hover:border-[#171513] transition-colors tabular-nums"
                      >
                        <Phone className="w-4 h-4 text-[#9B322C]" />
                        <span>Call {branch.phoneDisplay}</span>
                      </a>
                    )}
                    <a
                      href={branch.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center min-h-[44px] px-2 text-xs text-[#9B322C] underline underline-offset-4"
                    >
                      Open in Google Maps
                    </a>
                  </div>
                </div>

                <div className="w-full h-64 bg-[#E8D5C4]/40 border-t border-[#171513]/10">
                  <iframe
                    src={branch.googleMapsEmbedUrl}
                    title={`Map for Irum Khan Salon ${branch.shortName} branch`}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full border-0"
                  />
                </div>
              </Reveal>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <Reveal className="lg:col-span-4 space-y-5">
              <div className="rounded-2xl bg-white border border-[#171513]/12 p-6 sm:p-8 space-y-4">
                <h2 className="font-serif-editorial text-2xl text-[#171513]">
                  Follow &amp; Reach Us
                </h2>
                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="flex items-center gap-2.5 text-sm text-[#171513]/85 hover:text-[#9B322C]"
                  >
                    <Mail className="w-4 h-4 text-[#9B322C] shrink-0" />
                    <span>{email}</span>
                  </a>
                )}
                <a
                  href={settings?.instagramUrl || SALON_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 text-sm text-[#171513]/85 hover:text-[#9B322C]"
                >
                  <Instagram className="w-4 h-4 text-[#9B322C] shrink-0" />
                  <span>{SALON_INSTAGRAM_HANDLE}</span>
                </a>
                <p className="text-xs text-[#171513]/65 leading-relaxed">
                  For faster replies on bookings and fees, message your preferred branch directly on WhatsApp.
                </p>
              </div>
            </Reveal>

            <Reveal
              delay={0.08}
              className="lg:col-span-8 bg-white border border-[#171513]/12 rounded-2xl p-6 sm:p-10 space-y-6 shadow-[0_14px_34px_-22px_rgba(13,12,11,0.16)]"
            >
              <div className="space-y-1.5">
                <h2 className="font-serif-editorial text-3xl text-[#171513]">
                  Send a Message
                </h2>
                <p className="text-sm text-[#171513]/70">
                  Our team will reply during salon hours.
                </p>
              </div>

              {sent ? (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                  className="p-6 liquid-glass-blush rounded-2xl space-y-3"
                >
                  <h3 className="font-serif-editorial text-2xl text-[#171513]">
                    Message Received
                  </h3>
                  <p className="text-sm text-[#171513]/80">
                    Thank you for contacting Irum Khan Salon &amp; Academy. Our team will get back to you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="editorial-link-underline text-xs tracking-[0.16em] uppercase text-[#9B322C]"
                  >
                    Send Another Message
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={senderEmail}
                        onChange={(e) => setSenderEmail(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                        Phone / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                        Subject
                      </label>
                      <input
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Bridal, Hair, Facials, Academy..."
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                      Message *
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full p-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                    />
                  </div>

                  {error && <p className="text-sm text-[#9B322C]">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[48px] px-8 py-3.5 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium disabled:opacity-50"
                  >
                    <span className="relative z-10">
                      {submitting ? 'Sending...' : 'Send Message'}
                    </span>
                  </button>
                </form>
              )}
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
}

import { useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { submitContactInquiry } from '../lib/salon-db';
import {
  LUXURY_EASE,
  LiquidGlass,
  LiveAmbientBackground,
  Reveal,
} from '../components/MotionPrimitives';

export function ContactPage() {
  const { data } = useSalon();
  const settings = data?.settings;
  const workingHours = data?.workingHours || [];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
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
      await submitContactInquiry({ name, email, phone, subject, message });
      setSent(true);
      setName('');
      setEmail('');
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
            Concierge &amp; Location
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal headline-balance">
            Contact Us
          </h1>
          <p className="text-base text-[#E8D5C4]/85 max-w-xl">
            Reach out for bridal consultations, bespoke hair colouring inquiries, spa reservations, or Pivot Point academy admissions.
          </p>
        </motion.div>
      </section>

      <section className="relative overflow-hidden">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <Reveal className="lg:col-span-5 space-y-8">
          <LiquidGlass variant="light" className="rounded-2xl p-8 space-y-6">
            <h2 className="font-serif-editorial text-3xl text-[#171513]">
              Salon Details
            </h2>

            <div className="space-y-4 text-sm text-[#171513]/85">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#9B322C] mt-1 shrink-0" />
                <span>
                  {settings?.address ||
                    '3C, Centre Power Market, Street 41, G-10/4, Islamabad, Pakistan'}
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#9B322C] mt-1 shrink-0" />
                <div className="space-y-1 tabular-nums">
                  <p>Salon: {settings?.phonePrimary || '+92 51 2352244'}</p>
                  <p>WhatsApp: {settings?.phoneWhatsapp || '+92 333 4113322'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#9B322C] mt-1 shrink-0" />
                <span>{settings?.email || 'info@irumkhan.com'}</span>
              </div>
              <div className="flex items-start gap-3">
                <Instagram className="w-4 h-4 text-[#9B322C] mt-1 shrink-0" />
                <a
                  href={
                    settings?.instagramUrl ||
                    'https://www.instagram.com/irumkhansalon/'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="editorial-link-underline hover:text-[#9B322C] transition-colors"
                >
                  {settings?.instagramHandle || '@official.irumkhan'}
                </a>
              </div>
            </div>

            <div className="pt-5 border-t border-[#171513]/15 space-y-3">
              <div className="flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#9B322C]">
                <Clock className="w-3.5 h-3.5" />
                <span>Salon Hours</span>
              </div>
              <div className="space-y-1.5 text-xs tabular-nums">
                {(workingHours.length > 0
                  ? workingHours
                  : [
                      {
                        dayOfWeek: 1,
                        dayLabel: 'Monday – Sunday',
                        isOpen: true,
                        openTime: '11:00',
                        closeTime: '19:00',
                      },
                    ]
                ).map((wh) => (
                  <div
                    key={wh.dayOfWeek}
                    className="flex items-center justify-between text-[#171513]/80"
                  >
                    <span>{wh.dayLabel}</span>
                    <span>
                      {wh.isOpen ? `${wh.openTime} – ${wh.closeTime}` : 'Closed'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </LiquidGlass>
        </Reveal>

        <Reveal
          delay={0.08}
          className="lg:col-span-7 bg-white border border-[#171513]/12 rounded-2xl p-6 sm:p-10 space-y-6 shadow-[0_14px_34px_-22px_rgba(13,12,11,0.16)]"
        >
          <div className="space-y-1.5">
            <h2 className="font-serif-editorial text-3xl text-[#171513]">
              Send an Inquiry
            </h2>
            <p className="text-sm text-[#171513]/70">
              Our concierge responds during salon hours. For immediate scheduling, use our online reservation calendar.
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
                Thank you for reaching out to Irum Khan Salon &amp; Academy. Our team will respond via email or phone shortly.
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
                    className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm transition-colors focus:outline-none focus:border-[#9B322C]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm transition-colors focus:outline-none focus:border-[#9B322C]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm transition-colors focus:outline-none focus:border-[#9B322C]"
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
                    placeholder="Bridal Consultation, Academy, General..."
                    className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm transition-colors focus:outline-none focus:border-[#9B322C]"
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
                  className="w-full p-3.5 border border-[#171513]/20 text-sm transition-colors focus:outline-none focus:border-[#9B322C]"
                />
              </div>

              {error && (
                <p className="text-sm text-[#9B322C]">{error}</p>
              )}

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
      </section>
    </div>
  );
}

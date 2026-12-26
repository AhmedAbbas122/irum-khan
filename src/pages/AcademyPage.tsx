import { useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  MessageCircle,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { buildBranchWhatsAppUrl } from '../data/salonBranches';
import { submitAcademyEnquiry } from '../lib/salon-db';
import {
  LUXURY_EASE,
  LiveAmbientBackground,
  Reveal,
} from '../components/MotionPrimitives';

const ACADEMY_FAQS = [
  {
    q: 'Do students receive a certificate?',
    a: 'Yes. Students who complete the 10-day Professional Makeup Course receive a certificate.',
  },
  {
    q: 'Is the admission chat free?',
    a: 'Yes. The Pivot Point Academy consultation is completely free. You can book it online or message us on WhatsApp.',
  },
  {
    q: 'How do I confirm the course fee and next start date?',
    a: 'Tap "Ask about admission on WhatsApp" or send the enquiry form below. Our team will share the confirmed fee and upcoming batch date.',
  },
  {
    q: 'What does the 10-day makeup course cover?',
    a: 'The course covers practical party makeup and bridal makeup techniques with guidance from our head teacher.',
  },
];

export function AcademyPage() {
  const { navigate } = useSalon();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [courseName, setCourseName] = useState('10-day Professional Makeup Course');
  const [preferredBranch, setPreferredBranch] = useState('G-10');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const admissionWaUrl = buildBranchWhatsAppUrl(
    'g10',
    'Hi, I would like to ask about admission at Pivot Point Academy (10-day Professional Makeup Course).',
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await submitAcademyEnquiry({
        name,
        phone,
        email,
        courseName,
        preferredBranch,
        message,
      });
      setSubmitted(true);
      setName('');
      setPhone('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not send enquiry right now. Please message us on WhatsApp.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#171513] text-[#F5EFE8] py-16 sm:py-24">
        <LiveAmbientBackground variant="dark" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: LUXURY_EASE }}
          className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-6"
        >
          <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
            Pivot Point Academy · Islamabad
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[1.06] headline-balance max-w-3xl">
            Learn Hair, Skin &amp; Makeup From Experienced Teachers
          </h1>
          <p className="text-base sm:text-lg text-[#E8D5C4]/85 max-w-2xl leading-relaxed">
            Our Pivot Point Academy is led by Irum Khan, cosmetologist and head teacher with 20+ years of experience and training from France, the USA, Italy, and Germany.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href={admissionWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3.5 rounded-xl bg-[#1D6F4C] text-white text-xs font-semibold tracking-[0.08em] uppercase hover:bg-[#15573B] transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Ask about admission on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() =>
                navigate('/book', {
                  preselectedServiceSlug: 'pivot-point-academy-consultation',
                })
              }
              className="min-h-[48px] px-6 py-3.5 rounded-xl border border-white/25 text-[#F5EFE8] text-xs tracking-[0.14em] uppercase hover:bg-white/10 transition-colors"
            >
              Book Free Consultation
            </button>
          </div>
        </motion.div>
      </section>

      {/* Featured Course */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-12">
        <Reveal className="max-w-2xl space-y-2.5">
          <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
            Course Overview
          </p>
          <h2 className="font-serif-editorial text-3xl sm:text-5xl text-[#171513]">
            Courses &amp; Admission Details
          </h2>
        </Reveal>

        <Reveal className="rounded-3xl bg-white border border-[#171513]/12 p-6 sm:p-10 shadow-[0_14px_34px_-22px_rgba(13,12,11,0.16)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#9B322C]">
              <GraduationCap className="w-4 h-4" />
              <span>Featured Course</span>
            </div>
            <h3 className="font-serif-editorial text-3xl sm:text-4xl text-[#171513]">
              10-day Professional Makeup Course
            </h3>
            <p className="text-base leading-relaxed text-[#171513]/80">
              Practical training focused on <strong>party makeup</strong> and <strong>bridal makeup</strong>. A certificate is included on completion.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={admissionWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-3 rounded-xl bg-[#1D6F4C] text-white text-xs font-semibold tracking-[0.06em] uppercase hover:bg-[#15573B] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Ask about admission on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#F5EFE8] border border-[#171513]/10 p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#A99586] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#9B322C]" />
                Duration
              </p>
              <p className="text-sm font-semibold text-[#171513]">10 days</p>
            </div>
            <div className="rounded-2xl bg-[#F5EFE8] border border-[#171513]/10 p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#A99586] flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-[#9B322C]" />
                Certificate
              </p>
              <p className="text-sm font-semibold text-[#171513]">Included</p>
            </div>
            <div className="rounded-2xl bg-[#F5EFE8] border border-[#171513]/10 p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#A99586]">
                Course Fee
              </p>
              <p className="text-sm font-medium text-[#171513]">
                Confirmed on enquiry
              </p>
            </div>
            <div className="rounded-2xl bg-[#F5EFE8] border border-[#171513]/10 p-4 space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#A99586] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#9B322C]" />
                Next Start Date
              </p>
              <p className="text-sm font-medium text-[#171513]">
                Ask on WhatsApp
              </p>
            </div>
          </div>
        </Reveal>

        {/* FAQs & Enquiry Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-4">
          <Reveal className="lg:col-span-5 space-y-5">
            <h2 className="font-serif-editorial text-3xl text-[#171513]">
              Common Questions
            </h2>
            <div className="space-y-3">
              {ACADEMY_FAQS.map((item) => (
                <div
                  key={item.q}
                  className="rounded-2xl bg-white border border-[#171513]/10 p-5 space-y-1.5"
                >
                  <p className="font-medium text-sm text-[#171513]">{item.q}</p>
                  <p className="text-sm text-[#171513]/75 leading-relaxed">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.08} className="lg:col-span-7">
            <div className="rounded-3xl bg-white border border-[#171513]/12 p-6 sm:p-10 space-y-6 shadow-[0_14px_34px_-22px_rgba(13,12,11,0.16)]">
              <div className="space-y-1.5">
                <h2 className="font-serif-editorial text-3xl text-[#171513]">
                  Academy Enquiry Form
                </h2>
                <p className="text-sm text-[#171513]/70">
                  Academy enquiries are kept separate from salon bookings.
                </p>
              </div>

              {submitted ? (
                <div className="rounded-2xl bg-[#F5EFE8] border border-[#171513]/15 p-6 space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs tracking-[0.14em] uppercase text-[#9B322C] font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Enquiry Received</span>
                  </div>
                  <p className="text-sm text-[#171513]/85 leading-relaxed">
                    Thank you! Our academy team will contact you soon with confirmed fees and upcoming start dates.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="text-xs uppercase tracking-[0.14em] text-[#9B322C] underline"
                  >
                    Send Another Enquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5 text-xs">
                      <span className="uppercase tracking-[0.14em] text-[#171513]/75">
                        Full Name *
                      </span>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                    <label className="block space-y-1.5 text-xs">
                      <span className="uppercase tracking-[0.14em] text-[#171513]/75">
                        WhatsApp / Phone *
                      </span>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="03XX XXXXXXX"
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                    <label className="block space-y-1.5 text-xs">
                      <span className="uppercase tracking-[0.14em] text-[#171513]/75">
                        Email (Optional)
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                    <label className="block space-y-1.5 text-xs">
                      <span className="uppercase tracking-[0.14em] text-[#171513]/75">
                        Course
                      </span>
                      <input
                        type="text"
                        value={courseName}
                        onChange={(e) => setCourseName(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1.5 text-xs">
                    <span className="uppercase tracking-[0.14em] text-[#171513]/75">
                      Preferred Branch
                    </span>
                    <select
                      value={preferredBranch}
                      onChange={(e) => setPreferredBranch(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm bg-white focus:outline-none focus:border-[#9B322C]"
                    >
                      <option value="G-10">G-10 Branch</option>
                      <option value="F-6">F-6 Branch</option>
                    </select>
                  </label>

                  <label className="block space-y-1.5 text-xs">
                    <span className="uppercase tracking-[0.14em] text-[#171513]/75">
                      Questions (Optional)
                    </span>
                    <textarea
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Ask about fees, timings, or start dates..."
                      className="w-full p-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                    />
                  </label>

                  {error && <p className="text-sm text-[#9B322C]">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[48px] px-7 py-3.5 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium disabled:opacity-50"
                  >
                    <span className="relative z-10">
                      {submitting ? 'Sending...' : 'Send Academy Enquiry'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

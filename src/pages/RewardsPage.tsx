import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Check,
  Gift,
  MessageCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SafeImage } from '../components/SafeImage';
import { OtpLookupGate } from '../components/OtpLookupGate';
import {
  LUXURY_EASE,
  LiquidGlass,
  LiveAmbientBackground,
  Reveal,
} from '../components/MotionPrimitives';
import { INITIAL_LOYALTY_CONFIG } from '../data/loyaltyData';
import { buildBranchWhatsAppUrl, SALON_BRANCHES } from '../data/salonBranches';

export function RewardsPage() {
  const { data, navigate } = useSalon();
  const config = data?.loyalty?.config || INITIAL_LOYALTY_CONFIG;

  const minSpend = config.stampMinSpendPkr ?? 3000;
  const reward1Count = config.stampReward1Count ?? 5;
  const reward1Label =
    config.stampReward1Label || 'Free hair wash and blow-dry';
  const reward2Count = config.stampReward2Count ?? 10;
  const reward2Label =
    config.stampReward2Label || 'Free manicure or pedicure';
  const totalSlots = Math.max(reward2Count, reward1Count, 10);

  return (
    <div className="pt-20 bg-[#F5EFE8] text-[#171513] min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0D0C0B] text-[#F5EFE8] py-16 sm:py-24">
        <div className="absolute inset-0">
          <SafeImage
            src="/src/assets/images/rewards_atelier_sanctuary_1797515427704.jpg"
            alt="Irum Khan Salon digital stamp card"
            fallbackTitle="Digital Stamp Card"
            className="w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D0C0B]/95 via-[#0D0C0B]/82 to-[#0D0C0B]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0C0B] via-transparent to-[#0D0C0B]/40" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: LUXURY_EASE }}
            className="lg:col-span-7 space-y-5"
          >
            <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
              Digital Stamp Card · G-10 &amp; F-6
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] font-normal headline-balance">
              Simple Rewards for Every Paid Visit.
            </h1>
            <p className="text-base sm:text-lg text-[#E8D5C4]/85 max-w-2xl leading-relaxed">
              Collect 1 digital stamp on every paid visit of PKR{' '}
              <span className="text-[#F5EFE8] font-medium tabular-nums">
                {minSpend.toLocaleString('en-PK')}
              </span>{' '}
              or more at either our G-10 or F-6 branch. Reach {reward1Count}{' '}
              stamps for a {reward1Label.toLowerCase()}, and {reward2Count}{' '}
              stamps for a {reward2Label.toLowerCase()}.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="btn-luxury liquid-hover min-h-[48px] px-7 py-3.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap"
              >
                <span className="relative z-10">Book a Visit</span>
              </button>
              <a
                href="#check-stamp-card"
                className="btn-luxury liquid-hover min-h-[48px] px-6 py-3.5 rounded-xl liquid-glass-dark text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap inline-flex items-center"
              >
                <span className="relative z-10">Check My Stamp Card</span>
              </a>
            </div>
          </motion.div>

          {/* Visual Digital Stamp Card Preview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: LUXURY_EASE }}
            className="lg:col-span-5"
          >
            <LiquidGlass variant="dark" className="rounded-3xl p-7 sm:p-8 space-y-6">
              <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
                <div>
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#B99A78]">
                    Irum Khan Salon &amp; Academy
                  </p>
                  <p className="font-serif-editorial text-2xl text-[#F5EFE8] mt-0.5">
                    Digital Stamp Card
                  </p>
                </div>
                <Award className="w-6 h-6 text-[#B99A78] shrink-0" />
              </div>

              <div className="grid grid-cols-5 gap-3">
                {Array.from({ length: totalSlots }).map((_, idx) => {
                  const num = idx + 1;
                  const isReward1 = num === reward1Count;
                  const isReward2 = num === reward2Count;
                  return (
                    <div
                      key={num}
                      className={`aspect-square rounded-2xl border flex flex-col items-center justify-center text-center p-1 ${
                        isReward1 || isReward2
                          ? 'border-[#B99A78] bg-[#9B322C]/35 text-[#F5EFE8]'
                          : 'border-white/20 bg-white/5 text-[#E8D5C4]/80'
                      }`}
                    >
                      {isReward1 || isReward2 ? (
                        <Gift className="w-4 h-4 text-[#E8D5C4] mb-0.5" />
                      ) : null}
                      <span className="text-xs font-medium tabular-nums">
                        {num}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2.5 text-xs text-[#E8D5C4]/90 border-t border-white/15 pt-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#B99A78] font-medium tabular-nums">
                    {reward1Count} Stamps
                  </span>
                  <span className="text-right">{reward1Label}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[#B99A78] font-medium tabular-nums">
                    {reward2Count} Stamps
                  </span>
                  <span className="text-right">{reward2Label}</span>
                </div>
              </div>
            </LiquidGlass>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          <Reveal className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
              How It Works
            </p>
            <h2 className="font-serif-editorial text-3xl sm:text-5xl font-normal">
              Three Simple Steps
            </h2>
            <p className="text-sm sm:text-base text-[#171513]/75 leading-relaxed">
              No complicated rules or cards to carry. Our reception team keeps your digital stamp card linked to your mobile number.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-3xl bg-white border border-[#171513]/10 p-7 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#F6E2E1] text-[#9B322C] flex items-center justify-center font-serif-editorial text-2xl">
                1
              </div>
              <h3 className="font-serif-editorial text-2xl text-[#171513]">
                Visit Either Branch
              </h3>
              <p className="text-sm leading-relaxed text-[#171513]/75">
                Get 1 stamp for every paid visit of PKR{' '}
                <strong className="tabular-nums text-[#171513]">
                  {minSpend.toLocaleString('en-PK')}
                </strong>{' '}
                or more at G-10 or F-6. Just share your mobile number at checkout.
              </p>
            </div>

            <div className="rounded-3xl bg-white border border-[#171513]/10 p-7 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#F6E2E1] text-[#9B322C] flex items-center justify-center font-serif-editorial text-2xl">
                2
              </div>
              <h3 className="font-serif-editorial text-2xl text-[#171513]">
                Unlock {reward1Count} Stamps
              </h3>
              <p className="text-sm leading-relaxed text-[#171513]/75">
                At {reward1Count} stamps, enjoy a{' '}
                <strong className="text-[#171513]">
                  {reward1Label.toLowerCase()}
                </strong>{' '}
                on us. Ask reception to apply it on your visit.
              </p>
            </div>

            <div className="rounded-3xl bg-white border border-[#171513]/10 p-7 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#F6E2E1] text-[#9B322C] flex items-center justify-center font-serif-editorial text-2xl">
                3
              </div>
              <h3 className="font-serif-editorial text-2xl text-[#171513]">
                Reach {reward2Count} Stamps
              </h3>
              <p className="text-sm leading-relaxed text-[#171513]/75">
                At {reward2Count} stamps, enjoy a{' '}
                <strong className="text-[#171513]">
                  {reward2Label.toLowerCase()}
                </strong>{' '}
                free at G-10 or F-6.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Reward Rules Summary */}
      <section className="py-14 bg-white border-y border-[#171513]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
              Stamp Card Rewards
            </p>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-normal">
              Clear, Honest Rewards
            </h2>
            <ul className="space-y-3 text-sm text-[#171513]/80">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#9B322C] mt-0.5 shrink-0" />
                <span>
                  1 stamp for every paid visit of PKR{' '}
                  {minSpend.toLocaleString('en-PK')} or more.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#9B322C] mt-0.5 shrink-0" />
                <span>
                  {reward1Count} stamps: {reward1Label}.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#9B322C] mt-0.5 shrink-0" />
                <span>
                  {reward2Count} stamps: {reward2Label}.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#9B322C] mt-0.5 shrink-0" />
                <span>
                  Your stamp count and personal details are kept private and are never shown publicly.
                </span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-[#F5EFE8] border border-[#171513]/10 p-6 space-y-2">
              <Sparkles className="w-5 h-5 text-[#9B322C]" />
              <p className="text-xs uppercase tracking-[0.14em] text-[#A99586]">
                {reward1Count} Stamps Reward
              </p>
              <p className="font-serif-editorial text-2xl text-[#171513]">
                {reward1Label}
              </p>
            </div>
            <div className="rounded-3xl bg-[#171513] text-[#F5EFE8] p-6 space-y-2">
              <Gift className="w-5 h-5 text-[#B99A78]" />
              <p className="text-xs uppercase tracking-[0.14em] text-[#B99A78]">
                {reward2Count} Stamps Reward
              </p>
              <p className="font-serif-editorial text-2xl text-[#F5EFE8]">
                {reward2Label}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Private Lookup Gate */}
      <section id="check-stamp-card" className="py-16 sm:py-24">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 space-y-8">
          <div className="space-y-2">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
              Privacy Protected
            </p>
            <h2 className="font-serif-editorial text-3xl sm:text-5xl font-normal">
              Check Your Stamp Card
            </h2>
            <p className="text-sm sm:text-base text-[#171513]/75 leading-relaxed">
              We never display a client&apos;s name, mobile number, or visit history from just a phone number. Verify first or message your preferred branch directly on WhatsApp.
            </p>
          </div>

          <OtpLookupGate
            purpose="rewards"
            heading="Check Stamps or Join the Stamp Card"
            description="Ask for your current stamp count, claim a free hair wash and blow-dry at 5 stamps, or claim a free manicure or pedicure at 10 stamps."
            whatsappContext="my digital stamp card"
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-xs text-[#171513]/70">
              Want to start collecting stamps on your next visit?
            </p>
            <div className="flex flex-wrap gap-3">
              {SALON_BRANCHES.map((branch) => (
                <a
                  key={branch.id}
                  href={buildBranchWhatsAppUrl(
                    branch.id,
                    `Hi, I would like to join the digital stamp card at ${branch.shortName}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase text-[#9B322C] hover:text-[#171513] font-medium"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Join at {branch.shortName}</span>
                </a>
              ))}
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase text-[#171513] hover:text-[#9B322C] font-medium"
              >
                <span>Book Appointment</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

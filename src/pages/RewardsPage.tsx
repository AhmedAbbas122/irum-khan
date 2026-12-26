import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  Copy,
  Gift,
  History,
  Lock,
  Phone,
  Search,
  Sparkles,
  Tag,
  Ticket,
  UserPlus,
  X,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SafeImage } from '../components/SafeImage';
import {
  LUXURY_EASE,
  LiquidGlass,
  LiveAmbientBackground,
  Reveal,
} from '../components/MotionPrimitives';
import {
  INITIAL_LOYALTY_CONFIG,
  INITIAL_LOYALTY_REWARDS,
  LOYALTY_REWARD_CATEGORIES,
} from '../data/loyaltyData';
import {
  lookupLoyaltyMember,
  registerLoyaltyMember,
  submitRewardRedemption,
} from '../lib/loyalty-db';
import type {
  LoyaltyMemberSnapshot,
  LoyaltyReward,
  RedemptionStatus,
} from '../types/loyalty';

const SESSION_MEMBER_KEY = 'ik_rewards_last_id';

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getRedemptionStatusMeta(status: RedemptionStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'approved':
      return {
        label: 'Approved · Present Code at Salon',
        classes: 'text-emerald-900 bg-emerald-50 border-emerald-200',
      };
    case 'fulfilled':
      return {
        label: 'Fulfilled · Service Provided',
        classes: 'text-[#171513] bg-[#E8D5C4]/50 border-[#B99A78]/40',
      };
    case 'rejected':
      return {
        label: 'Declined · Points Refunded',
        classes: 'text-[#9B322C] bg-[#F6E2E1]/70 border-[#9B322C]/25',
      };
    case 'cancelled':
      return {
        label: 'Cancelled · Points Refunded',
        classes: 'text-[#171513]/70 bg-stone-100 border-stone-200',
      };
    default:
      return {
        label: 'Pending Staff Verification',
        classes: 'text-amber-900 bg-amber-50 border-amber-200',
      };
  }
}

export function RewardsPage() {
  const { data, navigate } = useSalon();
  const config = data?.loyalty?.config || INITIAL_LOYALTY_CONFIG;
  const rewards = useMemo(
    () => data?.loyalty?.rewards || INITIAL_LOYALTY_REWARDS,
    [data?.loyalty?.rewards],
  );

  const portalRef = useRef<HTMLElement | null>(null);
  const catalogueRef = useRef<HTMLElement | null>(null);

  const [portalMode, setPortalMode] = useState<'lookup' | 'join'>('lookup');
  const [lookupInput, setLookupInput] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Join form
  const [joinName, setJoinName] = useState('');
  const [joinPhone, setJoinPhone] = useState('');
  const [joinEmail, setJoinEmail] = useState('');
  const [joinBirthday, setJoinBirthday] = useState('');
  const [joinReferredBy, setJoinReferredBy] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  // Active signed-in / looked-up member dashboard
  const [snapshot, setSnapshot] = useState<LoyaltyMemberSnapshot | null>(null);
  const [dashboardTab, setDashboardTab] = useState<'earning' | 'redemptions'>(
    'earning',
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Catalogue filtering
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [onlyRedeemable, setOnlyRedeemable] = useState(false);

  // Redemption modal
  const [selectedReward, setSelectedReward] = useState<LoyaltyReward | null>(
    null,
  );
  const [redeemOption, setRedeemOption] = useState('');
  const [redeemDate, setRedeemDate] = useState('');
  const [redeemNotes, setRedeemNotes] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccessRef, setRedeemSuccessRef] = useState<{
    ref: string;
    title: string;
    cost: number;
  } | null>(null);

  // Restore last looked-up IK Rewards ID in this browser session
  useEffect(() => {
    const savedId = window.sessionStorage.getItem(SESSION_MEMBER_KEY);
    if (!savedId) return;
    setLookupInput(savedId);
    void (async () => {
      try {
        const res = await lookupLoyaltyMember(savedId);
        if (res) setSnapshot(res);
      } catch {
        // Ignore silent restore error
      }
    })();
  }, []);

  const copyValue = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const scrollToPortal = (mode: 'lookup' | 'join') => {
    setPortalMode(mode);
    portalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupLoading(true);
    try {
      const res = await lookupLoyaltyMember(lookupInput);
      if (!res) {
        setLookupError(
          'No membership found for that mobile number or IK Rewards ID. Register below in seconds to receive your welcome bonus.',
        );
        setSnapshot(null);
      } else {
        setSnapshot(res);
        window.sessionStorage.setItem(SESSION_MEMBER_KEY, res.member.rewardsId);
      }
    } catch (err) {
      setLookupError(
        err instanceof Error ? err.message : 'Unable to check balance right now.',
      );
    } finally {
      setLookupLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    setJoinLoading(true);
    try {
      const res = await registerLoyaltyMember({
        fullName: joinName,
        phone: joinPhone,
        email: joinEmail,
        birthdayMonthDay: joinBirthday,
        referredBy: joinReferredBy,
        config,
      });
      setSnapshot(res);
      setLookupInput(res.member.rewardsId);
      window.sessionStorage.setItem(SESSION_MEMBER_KEY, res.member.rewardsId);
      setJoinName('');
      setJoinPhone('');
      setJoinEmail('');
      setJoinBirthday('');
      setJoinReferredBy('');
    } catch (err) {
      setJoinError(
        err instanceof Error ? err.message : 'Unable to register membership.',
      );
    } finally {
      setJoinLoading(false);
    }
  };

  const openRedeemModal = (reward: LoyaltyReward) => {
    if (!snapshot) {
      scrollToPortal('lookup');
      return;
    }
    const opts = reward.redemptionOptions
      .split('·')
      .map((s) => s.trim())
      .filter(Boolean);
    setSelectedReward(reward);
    setRedeemOption(opts[0] || 'In-Salon Redemption');
    setRedeemDate('');
    setRedeemNotes('');
    setRedeemError(null);
    setRedeemSuccessRef(null);
  };

  const handleConfirmRedemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!snapshot || !selectedReward) return;
    setRedeemError(null);
    setRedeemLoading(true);
    try {
      const { snapshot: updated, redemptionRef } = await submitRewardRedemption({
        member: snapshot.member,
        reward: selectedReward,
        selectedOption: redeemOption,
        preferredDate: redeemDate,
        notes: redeemNotes,
      });
      setSnapshot(updated);
      setDashboardTab('redemptions');
      setRedeemSuccessRef({
        ref: redemptionRef,
        title: selectedReward.title,
        cost: selectedReward.pointsRequired,
      });
    } catch (err) {
      setRedeemError(
        err instanceof Error ? err.message : 'Unable to submit redemption.',
      );
    } finally {
      setRedeemLoading(false);
    }
  };

  // Next reward progress calculation
  const nextRewardProgress = useMemo(() => {
    if (!snapshot) return null;
    const balance = snapshot.member.pointsBalance;
    const sorted = [...rewards].sort(
      (a, b) => a.pointsRequired - b.pointsRequired,
    );
    const unlockedCount = sorted.filter(
      (r) => r.pointsRequired <= balance,
    ).length;
    const nextLocked = sorted.find((r) => r.pointsRequired > balance) || null;
    if (!nextLocked) {
      return {
        allUnlocked: true,
        unlockedCount,
        totalCount: sorted.length,
        nextReward: sorted[sorted.length - 1] || null,
        pointsNeeded: 0,
        percent: 100,
      };
    }
    const percent = Math.min(
      100,
      Math.max(4, Math.round((balance / nextLocked.pointsRequired) * 100)),
    );
    return {
      allUnlocked: false,
      unlockedCount,
      totalCount: sorted.length,
      nextReward: nextLocked,
      pointsNeeded: nextLocked.pointsRequired - balance,
      percent,
    };
  }, [snapshot, rewards]);

  const categories = useMemo(() => {
    const dynamic = Array.from(new Set(rewards.map((r) => r.category)));
    const ordered = LOYALTY_REWARD_CATEGORIES.filter((c) =>
      dynamic.includes(c),
    );
    const extras = dynamic.filter(
      (c) => !LOYALTY_REWARD_CATEGORIES.includes(c),
    );
    return ['All', ...ordered, ...extras];
  }, [rewards]);

  const filteredRewards = useMemo(() => {
    return rewards.filter((r) => {
      if (activeCategory !== 'All' && r.category !== activeCategory) {
        return false;
      }
      if (
        onlyRedeemable &&
        snapshot &&
        r.pointsRequired > snapshot.member.pointsBalance
      ) {
        return false;
      }
      return true;
    });
  }, [rewards, activeCategory, onlyRedeemable, snapshot]);

  return (
    <div className="pt-20">
      {/* Section 1 — Hero */}
      <section className="relative overflow-hidden bg-[#0D0C0B] text-[#F5EFE8] py-16 sm:py-24">
        <div className="absolute inset-0">
          <SafeImage
            src="/src/assets/images/rewards_atelier_sanctuary_1797515427704.jpg"
            alt="Irum Khan Rewards private vanity sanctuary"
            fallbackTitle="Irum Khan Rewards"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D0C0B]/95 via-[#0D0C0B]/80 to-[#0D0C0B]/45" />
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
              Loyalty &amp; Points Redemption · {config.programmeName}
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] font-normal headline-balance">
              Every Visit Returns Something Special.
            </h1>
            <p className="text-base sm:text-lg text-[#E8D5C4]/85 max-w-2xl leading-relaxed">
              Earn{' '}
              <span className="text-[#F5EFE8] font-medium tabular-nums">
                {config.pointsPerUnit} points per PKR{' '}
                {config.spendUnitAmount.toLocaleString('en-PK')}
              </span>{' '}
              across hair artistry, facials, nails, and bridal services. Redeem accumulated points for complimentary treatments, add-on rituals, and private atelier experiences.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => scrollToPortal('lookup')}
                className="btn-luxury liquid-hover min-h-[48px] px-7 py-3.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap"
              >
                <span className="relative z-10">Check Points Balance</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToPortal('join')}
                className="btn-luxury liquid-hover min-h-[48px] px-6 py-3.5 rounded-xl liquid-glass-dark text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap"
              >
                <span className="relative z-10">
                  Join &amp; Claim {config.welcomeBonusPoints} Pts
                </span>
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: LUXURY_EASE }}
            className="lg:col-span-5"
          >
            <LiquidGlass variant="dark" className="rounded-3xl p-7 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4 border-b border-white/15 pb-4">
                <div>
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#B99A78]">
                    Membership Privileges
                  </p>
                  <p className="font-serif-editorial text-2xl text-[#F5EFE8] mt-0.5">
                    IK Rewards Pass
                  </p>
                </div>
                <Award className="w-6 h-6 text-[#B99A78] shrink-0" />
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="space-y-0.5">
                  <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                    Earning Rate
                  </p>
                  <p className="font-serif-editorial text-xl text-[#F5EFE8] tabular-nums">
                    {config.pointsPerUnit} pts / PKR{' '}
                    {config.spendUnitAmount.toLocaleString('en-PK')}
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                    Welcome Gift
                  </p>
                  <p className="font-serif-editorial text-xl text-[#E8D5C4] tabular-nums">
                    +{config.welcomeBonusPoints} pts
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                    Birthday Treat
                  </p>
                  <p className="font-serif-editorial text-xl text-[#E8D5C4] tabular-nums">
                    +{config.birthdayBonusPoints} pts
                  </p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                    Friend Referral
                  </p>
                  <p className="font-serif-editorial text-xl text-[#E8D5C4] tabular-nums">
                    +{config.referralBonusPoints} pts
                  </p>
                </div>
              </div>

              {config.activeCampaignActive && config.activeCampaignTitle && (
                <div className="pt-3 border-t border-white/15 space-y-1">
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#B99A78]">
                    Seasonal Bonus · +{config.activeCampaignBonusPoints} pts
                  </p>
                  <p className="text-xs text-[#E8D5C4]/90 leading-relaxed">
                    {config.activeCampaignTitle} — {config.activeCampaignDescription}
                  </p>
                </div>
              )}
            </LiquidGlass>
          </motion.div>
        </div>
      </section>

      {/* Section 2 — Member Portal & Personalised Dashboard */}
      <section
        ref={portalRef}
        className="relative overflow-hidden bg-[#F5EFE8] text-[#171513] py-16 sm:py-24"
      >
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
          {/* Lookup / Join Bar */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
                Your Membership
              </p>
              <h2 className="font-serif-editorial text-3xl sm:text-4xl font-normal headline-balance">
                Access Your IK Rewards Dashboard
              </h2>
              <p className="text-sm leading-relaxed text-[#171513]/75">
                Already visited us? Enter your registered mobile number or unique IK Rewards ID (e.g.{' '}
                <span className="font-mono text-xs text-[#171513]">IKR-482910</span>) to check points, track earning &amp; redemption history, or claim rewards. New to Irum Khan Salon? Enroll in under a minute.
              </p>

              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-[#171513]/12">
                <button
                  type="button"
                  onClick={() => setPortalMode('lookup')}
                  data-tone={portalMode === 'lookup' ? 'dark' : 'light'}
                  className={`liquid-hover px-4 py-2 rounded-lg text-xs tracking-[0.12em] uppercase font-medium transition-colors whitespace-nowrap ${
                    portalMode === 'lookup'
                      ? 'bg-[#171513] text-[#F5EFE8]'
                      : 'text-[#171513]/75 hover:text-[#171513]'
                  }`}
                >
                  <span className="relative z-10">Check Balance</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPortalMode('join')}
                  data-tone={portalMode === 'join' ? 'dark' : 'light'}
                  className={`liquid-hover px-4 py-2 rounded-lg text-xs tracking-[0.12em] uppercase font-medium transition-colors whitespace-nowrap ${
                    portalMode === 'join'
                      ? 'bg-[#9B322C] text-[#F5EFE8]'
                      : 'text-[#171513]/75 hover:text-[#171513]'
                  }`}
                >
                  <span className="relative z-10">Join IK Rewards</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              {portalMode === 'lookup' ? (
                <form
                  onSubmit={handleLookup}
                  className="rounded-3xl bg-white border border-[#171513]/10 p-6 sm:p-8 space-y-5 shadow-[0_18px_40px_-24px_rgba(13,12,11,0.16)]"
                >
                  <div className="flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-[#9B322C]" />
                    <h3 className="font-serif-editorial text-2xl">
                      Find Membership by Mobile Number or IK Rewards ID
                    </h3>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      required
                      value={lookupInput}
                      onChange={(e) => setLookupInput(e.target.value)}
                      placeholder="Enter Mobile (0333 4113322) or IK Rewards ID (IKR-XXXXXX)"
                      className="flex-1 h-12 px-4 rounded-xl border border-[#171513]/20 bg-[#F5EFE8]/40 text-sm focus:outline-none focus:border-[#9B322C]"
                    />
                    <button
                      type="submit"
                      disabled={lookupLoading}
                      className="btn-luxury liquid-hover h-12 px-7 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium whitespace-nowrap disabled:opacity-60"
                    >
                      <span className="relative z-10">
                        {lookupLoading ? 'Checking...' : 'View My Rewards'}
                      </span>
                    </button>
                  </div>
                  {lookupError && (
                    <div className="p-3.5 rounded-xl bg-[#F6E2E1] text-[#9B322C] text-xs leading-relaxed">
                      {lookupError}
                    </div>
                  )}
                  <p className="text-xs text-[#A99586]">
                    Your mobile number is securely linked to your IK Rewards ID. Need assistance? Call salon reception on{' '}
                    <span className="tabular-nums text-[#171513]/75">
                      {data?.settings?.phonePrimary || '+92 51 2352244'}
                    </span>
                    .
                  </p>
                </form>
              ) : (
                <form
                  onSubmit={handleJoin}
                  className="rounded-3xl bg-white border border-[#171513]/10 p-6 sm:p-8 space-y-4 shadow-[0_18px_40px_-24px_rgba(13,12,11,0.16)]"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5">
                      <UserPlus className="w-4 h-4 text-[#9B322C]" />
                      <h3 className="font-serif-editorial text-2xl">
                        Register for IK Rewards
                      </h3>
                    </div>
                    <span className="text-xs text-[#9B322C] font-medium tabular-nums">
                      +{config.welcomeBonusPoints} Welcome Pts
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Full Name *
                      </span>
                      <input
                        type="text"
                        required
                        value={joinName}
                        onChange={(e) => setJoinName(e.target.value)}
                        placeholder="Ayesha Siddiqui"
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Mobile Number *
                      </span>
                      <input
                        type="tel"
                        required
                        value={joinPhone}
                        onChange={(e) => setJoinPhone(e.target.value)}
                        placeholder="+92 333 4113322"
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm tabular-nums focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Email (Optional)
                      </span>
                      <input
                        type="email"
                        value={joinEmail}
                        onChange={(e) => setJoinEmail(e.target.value)}
                        placeholder="ayesha@example.com"
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Birthday Month-Day (Optional)
                      </span>
                      <input
                        type="text"
                        value={joinBirthday}
                        onChange={(e) => setJoinBirthday(e.target.value)}
                        placeholder="MM-DD (e.g. 05-14)"
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm tabular-nums focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                    <label className="space-y-1 text-xs sm:col-span-2">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Friend&apos;s Referral Code / IK Rewards ID (Optional)
                      </span>
                      <input
                        type="text"
                        value={joinReferredBy}
                        onChange={(e) => setJoinReferredBy(e.target.value)}
                        placeholder="IKR-XXXXXX"
                        className="w-full h-11 px-3.5 rounded-xl border border-[#171513]/20 text-sm font-mono focus:outline-none focus:border-[#9B322C]"
                      />
                    </label>
                  </div>

                  {joinError && (
                    <div className="p-3.5 rounded-xl bg-[#F6E2E1] text-[#9B322C] text-xs leading-relaxed">
                      {joinError}
                    </div>
                  )}

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs text-[#A99586]">
                      Receive your personal IK Rewards ID immediately after submitting.
                    </p>
                    <button
                      type="submit"
                      disabled={joinLoading}
                      className="btn-luxury liquid-hover h-11 px-7 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium whitespace-nowrap disabled:opacity-60"
                    >
                      <span className="relative z-10">
                        {joinLoading ? 'Creating Membership...' : 'Create My IK Rewards ID'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Personalised Customer Rewards Dashboard */}
          <AnimatePresence mode="wait">
            {snapshot && (
              <motion.div
                key={snapshot.member.rewardsId}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.4, ease: LUXURY_EASE }}
                className="space-y-8 pt-6 border-t border-[#171513]/10"
              >
                {/* Row 1: Membership Pass + Next Reward Goal + Quick Actions */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                  {/* Dark Digital Membership Card */}
                  <div className="lg:col-span-5 rounded-3xl bg-[#0D0C0B] text-[#F5EFE8] p-7 sm:p-8 flex flex-col justify-between space-y-6 shadow-[0_24px_48px_-22px_rgba(13,12,11,0.45)] relative overflow-hidden">
                    <LiveAmbientBackground variant="dark" />
                    <div className="relative z-10 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] tracking-[0.2em] uppercase text-[#B99A78]">
                          {snapshot.member.tier} Member ·{' '}
                          {snapshot.member.status === 'active'
                            ? 'Active'
                            : 'Suspended'}
                        </p>
                        <h3 className="font-serif-editorial text-3xl text-[#F5EFE8] mt-1">
                          {snapshot.member.fullName}
                        </h3>
                        <p className="text-xs text-[#A99586] tabular-nums mt-0.5 flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-[#B99A78]" />
                          <span>{snapshot.member.phone}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSnapshot(null);
                          window.sessionStorage.removeItem(SESSION_MEMBER_KEY);
                        }}
                        className="text-[11px] tracking-[0.14em] uppercase text-[#A99586] hover:text-[#F5EFE8] transition-colors"
                      >
                        Switch Member
                      </button>
                    </div>

                    <div className="relative z-10 grid grid-cols-2 gap-5 py-5 border-y border-white/15">
                      <div>
                        <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                          Available Balance
                        </p>
                        <p className="font-serif-editorial text-4xl sm:text-5xl text-[#E8D5C4] tabular-nums mt-1">
                          {snapshot.member.pointsBalance.toLocaleString()}
                          <span className="text-base ml-1.5 text-[#B99A78]">pts</span>
                        </p>
                      </div>
                      <div className="space-y-1 text-right">
                        <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                          IK Rewards ID
                        </p>
                        <div className="inline-flex items-center gap-2">
                          <span className="font-mono text-base sm:text-lg text-[#F5EFE8] tracking-wider">
                            {snapshot.member.rewardsId}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              copyValue('memberId', snapshot.member.rewardsId)
                            }
                            aria-label="Copy IK Rewards ID"
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#E8D5C4] transition-colors"
                          >
                            {copiedKey === 'memberId' ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 grid grid-cols-3 gap-4 text-xs">
                      <div>
                        <p className="text-[#A99586] uppercase tracking-wider text-[10px]">
                          Lifetime Earned
                        </p>
                        <p className="text-base font-medium text-[#F5EFE8] tabular-nums mt-0.5">
                          {snapshot.member.lifetimeEarned.toLocaleString()} pts
                        </p>
                      </div>
                      <div>
                        <p className="text-[#A99586] uppercase tracking-wider text-[10px]">
                          Redeemed
                        </p>
                        <p className="text-base font-medium text-[#F5EFE8] tabular-nums mt-0.5">
                          {snapshot.member.lifetimeRedeemed.toLocaleString()} pts
                        </p>
                      </div>
                      <div>
                        <p className="text-[#A99586] uppercase tracking-wider text-[10px]">
                          Salon Visits
                        </p>
                        <p className="text-base font-medium text-[#F5EFE8] tabular-nums mt-0.5">
                          {snapshot.member.visitsCount}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Next Reward Progress & Bonus Opportunities */}
                  <div className="lg:col-span-7 rounded-3xl bg-white border border-[#171513]/10 p-7 sm:p-8 flex flex-col justify-between space-y-6">
                    {nextRewardProgress && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <p className="text-xs tracking-[0.16em] uppercase text-[#9B322C]">
                            Next Reward Milestone
                          </p>
                          <span className="text-xs text-[#171513]/70 tabular-nums">
                            {nextRewardProgress.unlockedCount} of{' '}
                            {nextRewardProgress.totalCount} catalogue rewards unlocked
                          </span>
                        </div>

                        {nextRewardProgress.allUnlocked ? (
                          <h4 className="font-serif-editorial text-2xl text-[#171513]">
                            Every reward in the catalogue is currently within your balance.
                          </h4>
                        ) : (
                          nextRewardProgress.nextReward && (
                            <div className="space-y-2">
                              <h4 className="font-serif-editorial text-2xl text-[#171513]">
                                <span className="text-[#9B322C] tabular-nums">
                                  {nextRewardProgress.pointsNeeded.toLocaleString()} more points
                                </span>{' '}
                                to unlock {nextRewardProgress.nextReward.title}
                              </h4>
                              <p className="text-xs text-[#171513]/65 tabular-nums">
                                Requires{' '}
                                {nextRewardProgress.nextReward.pointsRequired.toLocaleString()}{' '}
                                pts ({nextRewardProgress.nextReward.category})
                              </p>
                            </div>
                          )
                        )}

                        <div className="h-2.5 w-full rounded-full bg-[#E8D5C4]/60 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#9B322C] transition-all duration-500"
                            style={{ width: `${nextRewardProgress.percent}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Bonus Point Opportunities */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#171513]/10">
                      <div className="p-4 rounded-2xl bg-[#F5EFE8]/70 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] tracking-[0.14em] uppercase text-[#9B322C] font-medium">
                            Refer a Friend
                          </span>
                          <span className="text-xs font-medium text-[#171513] tabular-nums">
                            +{config.referralBonusPoints} pts
                          </span>
                        </div>
                        <p className="text-xs text-[#171513]/75 leading-relaxed">
                          Share your code{' '}
                          <span className="font-mono font-medium text-[#171513]">
                            {snapshot.member.referralCode}
                          </span>{' '}
                          — your friend receives +{config.refereeBonusPoints} pts on joining.
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            copyValue('refCode', snapshot.member.referralCode)
                          }
                          className="editorial-link-underline text-[11px] tracking-[0.14em] uppercase text-[#9B322C] font-medium pt-0.5"
                        >
                          {copiedKey === 'refCode'
                            ? 'Referral Code Copied'
                            : 'Copy Referral Code'}
                        </button>
                      </div>

                      <div className="p-4 rounded-2xl bg-[#F5EFE8]/70 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] tracking-[0.14em] uppercase text-[#9B322C] font-medium">
                            Birthday &amp; Seasonal Bonus
                          </span>
                          <span className="text-xs font-medium text-[#171513] tabular-nums">
                            +{config.birthdayBonusPoints} pts
                          </span>
                        </div>
                        <p className="text-xs text-[#171513]/75 leading-relaxed">
                          {snapshot.member.birthdayMonthDay
                            ? `Birthday (${snapshot.member.birthdayMonthDay}) registered for annual bonus points.`
                            : 'Ask salon reception to note your birthday month for bonus celebration points.'}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            catalogueRef.current?.scrollIntoView({
                              behavior: 'smooth',
                            })
                          }
                          className="editorial-link-underline text-[11px] tracking-[0.14em] uppercase text-[#171513] font-medium pt-0.5"
                        >
                          Browse Available Rewards
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#171513]/10">
                      <p className="text-xs text-[#171513]/70">
                        Earn{' '}
                        <span className="font-medium tabular-nums">
                          {config.pointsPerUnit} pts per PKR{' '}
                          {config.spendUnitAmount.toLocaleString('en-PK')}
                        </span>{' '}
                        on your next visit.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('/book')}
                        data-tone="light"
                        className="btn-luxury liquid-hover liquid-glass-blush rounded-xl px-4 py-2 text-xs tracking-[0.14em] uppercase font-medium text-[#9B322C] inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <span className="relative z-10">Book to Earn Points</span>
                        <ArrowRight className="w-3.5 h-3.5 relative z-10" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Row 2: Points Earning History & Redemption Requests */}
                <div className="rounded-3xl bg-white border border-[#171513]/10 p-6 sm:p-8 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#171513]/10 pb-4">
                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4 text-[#9B322C]" />
                      <h3 className="font-serif-editorial text-2xl">
                        Member Activity &amp; Verification History
                      </h3>
                    </div>
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F5EFE8]">
                      <button
                        type="button"
                        onClick={() => setDashboardTab('earning')}
                        className={`px-4 py-1.5 rounded-lg text-xs tracking-[0.12em] uppercase transition-colors whitespace-nowrap ${
                          dashboardTab === 'earning'
                            ? 'bg-white text-[#171513] shadow-sm font-medium'
                            : 'text-[#171513]/70 hover:text-[#171513]'
                        }`}
                      >
                        Points Ledger ({snapshot.transactions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setDashboardTab('redemptions')}
                        className={`px-4 py-1.5 rounded-lg text-xs tracking-[0.12em] uppercase transition-colors whitespace-nowrap ${
                          dashboardTab === 'redemptions'
                            ? 'bg-white text-[#171513] shadow-sm font-medium'
                            : 'text-[#171513]/70 hover:text-[#171513]'
                        }`}
                      >
                        Redemptions ({snapshot.redemptions.length})
                      </button>
                    </div>
                  </div>

                  {dashboardTab === 'earning' ? (
                    snapshot.transactions.length === 0 ? (
                      <p className="text-sm text-[#A99586] py-6">
                        No points activity recorded yet. Visit Irum Khan Salon or book an appointment to start earning.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#171513]/10">
                        {snapshot.transactions.map((tx) => (
                          <div
                            key={tx.docId}
                            className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#A99586]">
                                <span>{tx.category.replace('_', ' ')}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                  {formatShortDate(tx.createdAt)}
                                </span>
                                {tx.bookingRef && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono text-[#171513]/75">
                                      {tx.bookingRef}
                                    </span>
                                  </>
                                )}
                              </div>
                              <p className="text-sm text-[#171513] font-medium">
                                {tx.description}
                              </p>
                              {tx.amountSpentPkr !== null &&
                                tx.amountSpentPkr > 0 && (
                                  <p className="text-xs text-[#171513]/65 tabular-nums">
                                    Salon spend: PKR{' '}
                                    {tx.amountSpentPkr.toLocaleString('en-PK')}
                                  </p>
                                )}
                            </div>
                            <div className="sm:text-right shrink-0">
                              <p
                                className={`font-serif-editorial text-2xl tabular-nums ${
                                  tx.points >= 0
                                    ? 'text-emerald-800'
                                    : 'text-[#9B322C]'
                                }`}
                              >
                                {tx.points > 0 ? `+${tx.points}` : tx.points} pts
                              </p>
                              <p className="text-[11px] text-[#A99586] tabular-nums">
                                Balance: {tx.balanceAfter.toLocaleString()} pts
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  ) : snapshot.redemptions.length === 0 ? (
                    <p className="text-sm text-[#A99586] py-6">
                      You have not submitted any reward redemptions yet. Choose an available treatment in the catalogue below to generate a verifiable IKRD redemption code.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#171513]/10">
                      {snapshot.redemptions.map((rdm) => {
                        const meta = getRedemptionStatusMeta(rdm.status);
                        return (
                          <div
                            key={rdm.docId}
                            className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono font-semibold text-[#171513]">
                                  {rdm.redemptionRef}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    copyValue(rdm.docId, rdm.redemptionRef)
                                  }
                                  className="text-[11px] underline text-[#9B322C]"
                                >
                                  {copiedKey === rdm.docId ? 'Copied' : 'Copy Code'}
                                </button>
                                <span aria-hidden="true" className="text-[#A99586]">
                                  ·
                                </span>
                                <span
                                  className={`px-2.5 py-0.5 border text-[11px] font-medium rounded-md ${meta.classes}`}
                                >
                                  {meta.label}
                                </span>
                              </div>
                              <p className="font-serif-editorial text-xl text-[#171513]">
                                {rdm.rewardTitle}
                              </p>
                              <p className="text-xs text-[#171513]/70">
                                {rdm.selectedOption}
                                {rdm.preferredDate
                                  ? ` · Preferred Date: ${rdm.preferredDate}`
                                  : ''}
                              </p>
                              {rdm.staffNote && (
                                <p className="text-xs text-[#9B322C]">
                                  Salon Note: {rdm.staffNote}
                                </p>
                              )}
                            </div>
                            <div className="md:text-right shrink-0 space-y-1">
                              <p className="font-serif-editorial text-2xl text-[#9B322C] tabular-nums">
                                -{rdm.pointsCost.toLocaleString()} pts
                              </p>
                              <p className="text-[11px] text-[#A99586] tabular-nums">
                                Requested {formatShortDate(rdm.createdAt)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Section 3 — Membership Tiers & Exclusive Benefits */}
      <section className="relative overflow-hidden bg-[#E8D5C4] text-[#171513] py-14 sm:py-20 border-t border-[#171513]/10">
        <LiveAmbientBackground variant="champagne" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
                Membership Tiers
              </p>
              <h2 className="font-serif-editorial text-3xl sm:text-5xl font-normal headline-balance">
                Elevated Benefits As You Visit
              </h2>
            </div>
            <p className="text-xs text-[#171513]/70 max-w-sm">
              Your tier progresses automatically from your lifetime earned points—redeeming rewards never lowers your tier status.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: 'Silver',
                threshold: `${config.tierSilverMin.toLocaleString()}+ lifetime pts`,
                benefits: config.silverBenefits,
                active: snapshot?.member.tier === 'Silver',
              },
              {
                name: 'Gold',
                threshold: `${config.tierGoldMin.toLocaleString()}+ lifetime pts`,
                benefits: config.goldBenefits,
                active: snapshot?.member.tier === 'Gold',
              },
              {
                name: 'Platinum',
                threshold: `${config.tierPlatinumMin.toLocaleString()}+ lifetime pts`,
                benefits: config.platinumBenefits,
                active: snapshot?.member.tier === 'Platinum',
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`rounded-3xl p-7 border transition-all duration-300 ${
                  tier.active
                    ? 'bg-[#171513] text-[#F5EFE8] border-[#171513] shadow-[0_20px_44px_-20px_rgba(13,12,11,0.38)]'
                    : 'bg-white/90 text-[#171513] border-[#171513]/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-current/15">
                  <div>
                    <p
                      className={`text-[11px] tracking-[0.16em] uppercase tabular-nums ${
                        tier.active ? 'text-[#B99A78]' : 'text-[#9B322C]'
                      }`}
                    >
                      {tier.threshold}
                    </p>
                    <h3 className="font-serif-editorial text-2xl mt-0.5">
                      {tier.name} Tier
                    </h3>
                  </div>
                  {tier.active && (
                    <span className="text-[11px] tracking-[0.14em] uppercase text-[#E8D5C4]">
                      Your Status
                    </span>
                  )}
                </div>
                <p
                  className={`text-sm leading-relaxed pt-4 ${
                    tier.active ? 'text-[#E8D5C4]/85' : 'text-[#171513]/75'
                  }`}
                >
                  {tier.benefits}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4 — Points Redemption Catalogue */}
      <section
        ref={catalogueRef}
        className="bg-[#F5EFE8] text-[#171513] py-16 sm:py-24 border-t border-[#171513]/10"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
                Points Redemption Catalogue
              </p>
              <h2 className="font-serif-editorial text-3xl sm:text-5xl font-normal headline-balance">
                Complimentary Treatments &amp; Experiences
              </h2>
            </div>

            {snapshot && (
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setOnlyRedeemable((prev) => !prev)}
                  data-tone={onlyRedeemable ? 'dark' : 'light'}
                  className={`liquid-hover px-4 py-2.5 rounded-xl text-xs tracking-[0.14em] uppercase border transition-colors whitespace-nowrap ${
                    onlyRedeemable
                      ? 'bg-[#9B322C] text-[#F5EFE8] border-[#9B322C]'
                      : 'bg-white text-[#171513] border-[#171513]/15 hover:border-[#171513]/40'
                  }`}
                >
                  <span className="relative z-10">
                    {onlyRedeemable
                      ? 'Showing Unlocked Only'
                      : `Filter: Within My ${snapshot.member.pointsBalance.toLocaleString()} Pts`}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Category Filter Bar */}
          <div
            onMouseLeave={() => setHoveredCategory(null)}
            className="flex flex-wrap items-center gap-2 pb-10 border-b border-[#171513]/10"
          >
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              const isHovered = hoveredCategory === cat && !isActive;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  onMouseEnter={() => setHoveredCategory(cat)}
                  data-tone={isActive ? 'dark' : 'light'}
                  className={`relative liquid-hover px-4 py-2 rounded-xl text-xs tracking-[0.12em] uppercase transition-all duration-200 border whitespace-nowrap ${
                    isActive
                      ? 'text-[#F5EFE8] border-[#9B322C]'
                      : 'bg-white text-[#171513]/80 border-[#171513]/15 hover:border-[#171513]/40 hover:text-[#171513]'
                  }`}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="rewards-cat-hover"
                      transition={{
                        type: 'spring',
                        stiffness: 430,
                        damping: 30,
                      }}
                      className="pointer-events-none absolute inset-0 z-0 rounded-xl liquid-glass-light"
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="rewards-cat-active"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 z-0 rounded-xl bg-[#9B322C]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>

          {filteredRewards.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-serif-editorial text-2xl text-[#171513]">
                No rewards match the current filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setOnlyRedeemable(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase"
              >
                Show All Rewards
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-10">
              {filteredRewards.map((reward, idx) => {
                const canAfford =
                  snapshot !== null &&
                  snapshot.member.pointsBalance >= reward.pointsRequired;
                const deficit = snapshot
                  ? Math.max(
                      0,
                      reward.pointsRequired - snapshot.member.pointsBalance,
                    )
                  : 0;

                return (
                  <motion.article
                    key={reward.docId}
                    layout
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.4,
                      delay: Math.min(idx * 0.04, 0.24),
                      ease: LUXURY_EASE,
                    }}
                    className="group liquid-card-hover rounded-3xl overflow-hidden bg-white border border-[#171513]/10 flex flex-col justify-between hover:-translate-y-1 hover:border-[#171513]/25 hover:shadow-[0_18px_40px_-20px_rgba(13,12,11,0.2)]"
                  >
                    <div>
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#171513]">
                        <SafeImage
                          src={reward.imageUrl}
                          alt={reward.title}
                          fallbackTitle={reward.title}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0C0B]/60 via-transparent to-transparent" />
                        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                          <span className="liquid-glass-dark rounded-xl px-3.5 py-1.5 text-xs font-medium text-[#F5EFE8] tabular-nums">
                            {reward.pointsRequired.toLocaleString()} pts
                          </span>
                          {reward.featured && (
                            <span className="text-[10px] tracking-[0.16em] uppercase text-[#E8D5C4]">
                              Member Favourite
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-6 space-y-3">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                          <span>{reward.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{reward.eligibility}</span>
                        </div>

                        <h3 className="font-serif-editorial text-2xl leading-snug text-[#171513]">
                          {reward.title}
                        </h3>

                        <p className="text-sm leading-relaxed text-[#171513]/75">
                          {reward.description}
                        </p>

                        <div className="pt-2 space-y-2 border-t border-[#171513]/10 text-xs">
                          <div>
                            <span className="uppercase tracking-wider text-[10px] text-[#A99586] block">
                              Redemption Options
                            </span>
                            <span className="text-[#171513]/85">
                              {reward.redemptionOptions}
                            </span>
                          </div>
                          <div>
                            <span className="uppercase tracking-wider text-[10px] text-[#A99586] block">
                              Terms &amp; Conditions
                            </span>
                            <span className="text-[#171513]/65 leading-relaxed block">
                              {reward.termsConditions}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-6 pb-6 pt-4 border-t border-[#171513]/10 flex items-center justify-between gap-3">
                      {snapshot ? (
                        canAfford ? (
                          <>
                            <span className="text-xs font-medium text-emerald-800 inline-flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Unlocked</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => openRedeemModal(reward)}
                              className="btn-luxury liquid-hover px-4 py-2.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.14em] uppercase font-medium whitespace-nowrap"
                            >
                              <span className="relative z-10">Redeem Now</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="text-xs text-[#A99586] inline-flex items-center gap-1 tabular-nums">
                              <Lock className="w-3.5 h-3.5" />
                              <span>{deficit.toLocaleString()} more pts</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => navigate('/book')}
                              data-tone="light"
                              className="btn-luxury liquid-hover liquid-glass-blush rounded-xl px-4 py-2 text-xs tracking-[0.14em] uppercase font-medium text-[#9B322C] whitespace-nowrap"
                            >
                              <span className="relative z-10">Earn Points</span>
                            </button>
                          </>
                        )
                      ) : (
                        <>
                          <span className="text-xs text-[#171513]/75 tabular-nums font-medium">
                            {reward.pointsRequired.toLocaleString()} Points
                          </span>
                          <button
                            type="button"
                            onClick={() => scrollToPortal('lookup')}
                            data-tone="light"
                            className="btn-luxury liquid-hover liquid-glass-blush rounded-xl px-4 py-2 text-xs tracking-[0.14em] uppercase font-medium text-[#9B322C] whitespace-nowrap"
                          >
                            <span className="relative z-10">Check &amp; Redeem</span>
                          </button>
                        </>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Redemption Request Modal */}
      <AnimatePresence>
        {selectedReward && snapshot && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#0D0C0B]/75 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.25, ease: LUXURY_EASE }}
              className="bg-white border border-[#171513]/15 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#9B322C]">
                    {selectedReward.category}
                  </p>
                  <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#171513] mt-0.5">
                    {redeemSuccessRef
                      ? 'Redemption Reference Ready'
                      : 'Submit Reward Redemption'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReward(null)}
                  aria-label="Close modal"
                  className="p-2 rounded-xl hover:bg-[#F5EFE8] text-[#171513]/70"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {redeemSuccessRef ? (
                <div className="space-y-5">
                  <div className="rounded-2xl bg-[#0D0C0B] text-[#F5EFE8] p-6 space-y-3 text-center">
                    <Ticket className="w-7 h-7 text-[#B99A78] mx-auto" />
                    <p className="text-xs tracking-[0.16em] uppercase text-[#B99A78]">
                      Staff Verification Code
                    </p>
                    <p className="font-mono text-2xl sm:text-3xl tracking-wider text-[#F5EFE8]">
                      {redeemSuccessRef.ref}
                    </p>
                    <p className="text-xs text-[#E8D5C4]/80">
                      {redeemSuccessRef.title} ·{' '}
                      <span className="tabular-nums">
                        {redeemSuccessRef.cost.toLocaleString()} pts
                      </span>
                    </p>
                  </div>

                  <p className="text-sm text-[#171513]/80 leading-relaxed">
                    Your points have been reserved. Share code{' '}
                    <span className="font-mono font-semibold">
                      {redeemSuccessRef.ref}
                    </span>{' '}
                    with salon reception so staff can verify and apply this reward before your treatment begins.
                  </p>

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => copyValue('modalRef', redeemSuccessRef.ref)}
                      className="px-4 py-2.5 rounded-xl border border-[#171513]/20 text-xs tracking-[0.14em] uppercase"
                    >
                      {copiedKey === 'modalRef' ? 'Copied Code' : 'Copy Code'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedReward(null);
                        navigate('/book');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase"
                    >
                      Book Visit Now
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmRedemption} className="space-y-4">
                  <div className="rounded-2xl bg-[#F5EFE8] p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-serif-editorial text-xl text-[#171513]">
                        {selectedReward.title}
                      </p>
                      <p className="text-xs text-[#171513]/65">
                        Member: {snapshot.member.rewardsId}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-serif-editorial text-2xl text-[#9B322C] tabular-nums">
                        -{selectedReward.pointsRequired.toLocaleString()} pts
                      </p>
                      <p className="text-[11px] text-[#171513]/65 tabular-nums">
                        Remaining:{' '}
                        {(
                          snapshot.member.pointsBalance -
                          selectedReward.pointsRequired
                        ).toLocaleString()}{' '}
                        pts
                      </p>
                    </div>
                  </div>

                  <label className="block space-y-1 text-xs">
                    <span className="uppercase tracking-wider text-[#A99586]">
                      Redemption Option
                    </span>
                    <select
                      value={redeemOption}
                      onChange={(e) => setRedeemOption(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#171513]/20 bg-white text-sm"
                    >
                      {selectedReward.redemptionOptions
                        .split('·')
                        .map((opt) => opt.trim())
                        .filter(Boolean)
                        .map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="uppercase tracking-wider text-[#A99586] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Preferred Salon Visit Date (Optional)</span>
                    </span>
                    <input
                      type="date"
                      value={redeemDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setRedeemDate(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl border border-[#171513]/20 text-sm tabular-nums"
                    />
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="uppercase tracking-wider text-[#A99586] flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Notes for Reception (Optional)</span>
                    </span>
                    <textarea
                      rows={2}
                      value={redeemNotes}
                      onChange={(e) => setRedeemNotes(e.target.value)}
                      placeholder="e.g. Pair with my Friday hair appointment"
                      className="w-full p-3 rounded-xl border border-[#171513]/20 text-sm"
                    />
                  </label>

                  <p className="text-[11px] text-[#171513]/65 leading-relaxed">
                    Terms: {selectedReward.termsConditions}
                  </p>

                  {redeemError && (
                    <div className="p-3 rounded-xl bg-[#F6E2E1] text-[#9B322C] text-xs">
                      {redeemError}
                    </div>
                  )}

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedReward(null)}
                      className="px-4 py-2.5 rounded-xl border border-[#171513]/20 text-xs tracking-[0.14em] uppercase"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={redeemLoading}
                      className="btn-luxury liquid-hover px-6 py-2.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.14em] uppercase font-medium disabled:opacity-60"
                    >
                      <span className="relative z-10">
                        {redeemLoading
                          ? 'Generating Code...'
                          : 'Confirm & Generate Reference'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

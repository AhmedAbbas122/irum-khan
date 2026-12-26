import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Gift,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  adminAwardOrAdjustMemberPoints,
  adminCreateLoyaltyReward,
  adminCreateMemberFromPortal,
  adminDeleteLoyaltyReward,
  adminSaveLoyaltyConfig,
  adminUpdateLoyaltyReward,
  adminUpdateRedemptionStatus,
  calculatePointsFromSpend,
  fetchAdminLoyaltyOverview,
} from '../lib/loyalty-db';
import {
  INITIAL_LOYALTY_CONFIG,
  INITIAL_LOYALTY_REWARDS,
  LOYALTY_REWARD_CATEGORIES,
} from '../data/loyaltyData';
import type {
  LoyaltyConfig,
  LoyaltyMember,
  LoyaltyRedemption,
  LoyaltyReward,
  LoyaltyTransaction,
  LoyaltyTransactionCategory,
  RedemptionStatus,
} from '../types/loyalty';

interface AdminRewardsTabProps {
  onNotify: (msg: string) => void;
  onRefreshPublic: () => Promise<void>;
  previewMode?: boolean;
}

type RewardsSubTab = 'redemptions' | 'members' | 'catalogue' | 'config';

const IMAGE_PRESETS = [
  {
    label: 'Atelier Sanctuary',
    url: '/src/assets/images/rewards_atelier_sanctuary_1797515427704.jpg',
  },
  {
    label: 'Spa Manicure Ritual',
    url: '/src/assets/images/rewards_nail_spa_ritual_1797515427273.jpg',
  },
  {
    label: 'Hair Atelier',
    url: '/src/assets/images/service_hair_atelier_1796500249883.jpg',
  },
  {
    label: 'Skin & Spa',
    url: '/src/assets/images/service_skin_spa_1796500251216.jpg',
  },
  {
    label: 'Bridal Artistry',
    url: '/src/assets/images/service_bridal_artistry_1796500249513.jpg',
  },
  {
    label: 'Makeup Atelier',
    url: '/src/assets/images/service_makeup_atelier_1796500250051.jpg',
  },
];

export function AdminRewardsTab({
  onNotify,
  onRefreshPublic,
  previewMode = false,
}: AdminRewardsTabProps) {
  const [subTab, setSubTab] = useState<RewardsSubTab>('redemptions');
  const [loading, setLoading] = useState(true);
  const [configDraft, setConfigDraft] = useState<LoyaltyConfig>(
    INITIAL_LOYALTY_CONFIG,
  );
  const [rewards, setRewards] = useState<LoyaltyReward[]>([]);
  const [members, setMembers] = useState<LoyaltyMember[]>([]);
  const [redemptions, setRedemptions] = useState<LoyaltyRedemption[]>([]);
  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>([]);

  // Redemptions filters & verification
  const [redemptionFilter, setRedemptionFilter] = useState<string>('all');
  const [redemptionSearch, setRedemptionSearch] = useState('');
  const [staffNotesMap, setStaffNotesMap] = useState<Record<string, string>>(
    {},
  );
  const [updatingRedemptionId, setUpdatingRedemptionId] = useState<
    string | null
  >(null);

  // Members search & enrollment
  const [memberSearch, setMemberSearch] = useState('');
  const [showEnrollForm, setShowEnrollForm] = useState(false);
  const [enrollForm, setEnrollForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    birthdayMonthDay: '',
    initialBonusPoints: '',
  });
  const [enrolling, setEnrolling] = useState(false);

  // Member points modal
  const [selectedMember, setSelectedMember] = useState<LoyaltyMember | null>(
    null,
  );
  const [pointsMode, setPointsMode] = useState<
    'visit_spend' | 'bonus' | 'adjustment'
  >('visit_spend');
  const [spendAmountPkr, setSpendAmountPkr] = useState('5000');
  const [bonusCategory, setBonusCategory] =
    useState<LoyaltyTransactionCategory>('birthday');
  const [customPointsDelta, setCustomPointsDelta] = useState('200');
  const [pointsDescription, setPointsDescription] = useState('');
  const [pointsBookingRef, setPointsBookingRef] = useState('');
  const [submittingPoints, setSubmittingPoints] = useState(false);

  // Catalogue new/edit state
  const [newReward, setNewReward] = useState({
    title: '',
    category: LOYALTY_REWARD_CATEGORIES[0],
    description: '',
    pointsRequired: 500,
    redemptionOptions: 'In-Salon Appointment · Priority Slot',
    termsConditions:
      'Valid with advance salon appointment and verified IKRD reference.',
    eligibility: 'All IK Rewards Members',
    imageUrl: IMAGE_PRESETS[0].url,
    bonusEligible: true,
    featured: false,
  });
  const [creatingReward, setCreatingReward] = useState(false);
  const [editingReward, setEditingReward] = useState<LoyaltyReward | null>(
    null,
  );

  const loadLoyaltyData = useCallback(async () => {
    if (previewMode) {
      setConfigDraft(INITIAL_LOYALTY_CONFIG);
      setRewards(INITIAL_LOYALTY_REWARDS);
      setMembers([]);
      setRedemptions([]);
      setTransactions([]);
      setSelectedMember(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchAdminLoyaltyOverview();
      setConfigDraft(res.config);
      setRewards(res.rewards);
      setMembers(res.members);
      setRedemptions(res.redemptions);
      setTransactions(res.transactions);
      setSelectedMember((prev) =>
        prev
          ? res.members.find((m) => m.memberKey === prev.memberKey) || null
          : null,
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Unable to load loyalty overview.',
      );
    } finally {
      setLoading(false);
    }
  }, [onNotify, previewMode]);

  useEffect(() => {
    loadLoyaltyData();
  }, [loadLoyaltyData]);

  const memberByKey = useMemo(() => {
    const map = new Map<string, LoyaltyMember>();
    members.forEach((m) => map.set(m.memberKey, m));
    return map;
  }, [members]);

  const filteredRedemptions = useMemo(() => {
    const q = redemptionSearch.trim().toLowerCase();
    return redemptions.filter((r) => {
      if (redemptionFilter !== 'all' && r.status !== redemptionFilter) {
        return false;
      }
      if (!q) return true;
      const m = memberByKey.get(r.memberKey);
      return (
        r.redemptionRef.toLowerCase().includes(q) ||
        r.rewardsId.toLowerCase().includes(q) ||
        r.rewardTitle.toLowerCase().includes(q) ||
        (m?.fullName.toLowerCase().includes(q) ?? false) ||
        (m?.phone.toLowerCase().includes(q) ?? false)
      );
    });
  }, [redemptions, redemptionFilter, redemptionSearch, memberByKey]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.rewardsId.toLowerCase().includes(q) ||
        m.fullName.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.tier.toLowerCase().includes(q),
    );
  }, [members, memberSearch]);

  const memberTransactions = useMemo(() => {
    if (!selectedMember) return [];
    return transactions
      .filter((tx) => tx.memberKey === selectedMember.memberKey)
      .slice(0, 15);
  }, [selectedMember, transactions]);

  const stats = useMemo(() => {
    return {
      pendingRedemptions: redemptions.filter((r) => r.status === 'pending')
        .length,
      totalMembers: members.length,
      activeRewards: rewards.filter((r) => r.active).length,
      circulatingPoints: members.reduce((sum, m) => sum + m.pointsBalance, 0),
    };
  }, [redemptions, members, rewards]);

  const handleRedemptionAction = async (
    redemption: LoyaltyRedemption,
    nextStatus: RedemptionStatus,
  ) => {
    if (previewMode) {
      onNotify('Read-only preview: Sign in with Google as an administrator to save changes.');
      return;
    }
    const member = memberByKey.get(redemption.memberKey);
    if (!member) {
      onNotify('Associated member record not found.');
      return;
    }
    setUpdatingRedemptionId(redemption.docId);
    try {
      await adminUpdateRedemptionStatus({
        redemption,
        member,
        nextStatus,
        staffNote: staffNotesMap[redemption.docId] || undefined,
      });
      await loadLoyaltyData();
      onNotify(
        nextStatus === 'rejected'
          ? `Redemption ${redemption.redemptionRef} rejected and ${redemption.pointsCost} pts refunded.`
          : `Redemption ${redemption.redemptionRef} marked ${nextStatus}.`,
      );
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to update redemption.',
      );
    } finally {
      setUpdatingRedemptionId(null);
    }
  };

  const handleEnrollMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) {
      onNotify('Read-only preview: Sign in with Google as an administrator to save changes.');
      return;
    }
    setEnrolling(true);
    try {
      const created = await adminCreateMemberFromPortal({
        fullName: enrollForm.fullName,
        phone: enrollForm.phone,
        email: enrollForm.email || undefined,
        birthdayMonthDay: enrollForm.birthdayMonthDay || undefined,
        initialBonusPoints: enrollForm.initialBonusPoints
          ? Number(enrollForm.initialBonusPoints)
          : undefined,
        config: configDraft,
      });
      setEnrollForm({
        fullName: '',
        phone: '',
        email: '',
        birthdayMonthDay: '',
        initialBonusPoints: '',
      });
      setShowEnrollForm(false);
      await loadLoyaltyData();
      onNotify(`Enrolled ${created.fullName} · ID ${created.rewardsId}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Enrollment failed.');
    } finally {
      setEnrolling(false);
    }
  };

  const openMemberPointsModal = (
    member: LoyaltyMember,
    mode: 'visit_spend' | 'bonus' | 'adjustment' = 'visit_spend',
  ) => {
    setSelectedMember(member);
    setPointsMode(mode);
    setSpendAmountPkr('5000');
    setBonusCategory('birthday');
    setCustomPointsDelta(String(configDraft.birthdayBonusPoints));
    setPointsDescription('');
    setPointsBookingRef('');
  };

  const handleApplyMemberPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) {
      onNotify('Read-only preview: Sign in with Google as an administrator to save changes.');
      return;
    }
    if (!selectedMember) return;
    setSubmittingPoints(true);
    try {
      const res = await adminAwardOrAdjustMemberPoints({
        member: selectedMember,
        config: configDraft,
        mode: pointsMode,
        category:
          pointsMode === 'visit_spend'
            ? 'visit'
            : pointsMode === 'bonus'
              ? bonusCategory
              : 'admin_adjustment',
        amountSpentPkr:
          pointsMode === 'visit_spend' ? Number(spendAmountPkr) : undefined,
        pointsDelta:
          pointsMode !== 'visit_spend' ? Number(customPointsDelta) : undefined,
        description:
          pointsDescription.trim() ||
          (pointsMode === 'visit_spend'
            ? `Salon visit spend (PKR ${Number(spendAmountPkr).toLocaleString('en-PK')})`
            : pointsMode === 'bonus'
              ? `Bonus points (${bonusCategory.replace('_', ' ')})`
              : 'Balance adjustment by salon management'),
        bookingRef: pointsBookingRef.trim() || undefined,
      });
      await loadLoyaltyData();
      onNotify(
        `${res.pointsChanged >= 0 ? '+' : ''}${res.pointsChanged} pts applied to ${selectedMember.rewardsId} (Balance: ${res.newBalance.toLocaleString()} pts)`,
      );
      setPointsDescription('');
      setPointsBookingRef('');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to update member points.',
      );
    } finally {
      setSubmittingPoints(false);
    }
  };

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) {
      onNotify('Read-only preview: Sign in with Google as an administrator to save changes.');
      return;
    }
    setCreatingReward(true);
    try {
      await adminCreateLoyaltyReward(newReward);
      setNewReward({
        title: '',
        category: LOYALTY_REWARD_CATEGORIES[0],
        description: '',
        pointsRequired: 500,
        redemptionOptions: 'In-Salon Appointment · Priority Slot',
        termsConditions:
          'Valid with advance salon appointment and verified IKRD reference.',
        eligibility: 'All IK Rewards Members',
        imageUrl: IMAGE_PRESETS[0].url,
        bonusEligible: true,
        featured: false,
      });
      await Promise.all([loadLoyaltyData(), onRefreshPublic()]);
      onNotify('New reward added to IK Rewards catalogue.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to create reward.',
      );
    } finally {
      setCreatingReward(false);
    }
  };

  const handleQuickPatchReward = async (
    reward: LoyaltyReward,
    patch: Partial<LoyaltyReward>,
  ) => {
    if (previewMode) {
      onNotify('Read-only preview: Sign in with Google as an administrator to save changes.');
      return;
    }
    try {
      await adminUpdateLoyaltyReward(reward, patch);
      await Promise.all([loadLoyaltyData(), onRefreshPublic()]);
      onNotify(`Updated ${reward.title}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleSaveEditedReward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) {
      onNotify('Read-only preview: Sign in with Google as an administrator to save changes.');
      return;
    }
    if (!editingReward) return;
    try {
      await adminUpdateLoyaltyReward(editingReward, editingReward);
      setEditingReward(null);
      await Promise.all([loadLoyaltyData(), onRefreshPublic()]);
      onNotify(`Saved changes to ${editingReward.title}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save reward.');
    }
  };

  const handleDeleteReward = async (reward: LoyaltyReward) => {
    if (previewMode) {
      onNotify('Read-only preview: Sign in with Google as an administrator to save changes.');
      return;
    }
    try {
      await adminDeleteLoyaltyReward(reward.docId);
      await Promise.all([loadLoyaltyData(), onRefreshPublic()]);
      onNotify(`Removed ${reward.title} from catalogue.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode) {
      onNotify('Read-only preview: Sign in with Google as an administrator to save changes.');
      return;
    }
    try {
      await adminSaveLoyaltyConfig(configDraft);
      await Promise.all([loadLoyaltyData(), onRefreshPublic()]);
      onNotify('IK Rewards programme rules and benefits saved.');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed to save rewards config.',
      );
    }
  };

  const previewSpendPoints = calculatePointsFromSpend(
    Number(spendAmountPkr) || 0,
    configDraft,
  );

  if (loading && rewards.length === 0) {
    return (
      <div className="bg-white border border-[#171513]/12 p-12 text-center text-sm text-[#A99586]">
        Loading Irum Khan Rewards records...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#171513]/12 p-5">
          <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
            Pending Redemptions
          </p>
          <p className="font-serif-editorial text-4xl text-[#9B322C] tabular-nums mt-1.5">
            {stats.pendingRedemptions}
          </p>
        </div>
        <div className="bg-white border border-[#171513]/12 p-5">
          <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
            Enrolled Members
          </p>
          <p className="font-serif-editorial text-4xl text-[#171513] tabular-nums mt-1.5">
            {stats.totalMembers}
          </p>
        </div>
        <div className="bg-white border border-[#171513]/12 p-5">
          <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
            Active Catalogue Items
          </p>
          <p className="font-serif-editorial text-4xl text-[#171513] tabular-nums mt-1.5">
            {stats.activeRewards}
          </p>
        </div>
        <div className="bg-white border border-[#171513]/12 p-5">
          <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
            Points Circulating
          </p>
          <p className="font-serif-editorial text-4xl text-[#171513] tabular-nums mt-1.5">
            {stats.circulatingPoints.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Sub-tab Navigation + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#171513]/12 p-4">
        <div className="flex flex-wrap gap-2">
          {[
            {
              id: 'redemptions' as RewardsSubTab,
              label: 'Redemptions & Verify',
              icon: <ShieldCheck className="w-4 h-4" />,
            },
            {
              id: 'members' as RewardsSubTab,
              label: 'Members & Points',
              icon: <Users className="w-4 h-4" />,
            },
            {
              id: 'catalogue' as RewardsSubTab,
              label: 'Rewards Catalogue',
              icon: <Gift className="w-4 h-4" />,
            },
            {
              id: 'config' as RewardsSubTab,
              label: 'Rules & Benefits',
              icon: <Settings className="w-4 h-4" />,
            },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs tracking-[0.14em] uppercase border transition-colors whitespace-nowrap ${
                subTab === item.id
                  ? 'bg-[#9B322C] text-[#F5EFE8] border-[#9B322C]'
                  : 'bg-[#F5EFE8]/60 text-[#171513] border-[#171513]/15 hover:border-[#171513]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={loadLoyaltyData}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#171513]/20 text-xs tracking-[0.12em] uppercase hover:bg-[#F5EFE8]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* SUB-TAB 1: REDEMPTIONS & STAFF VERIFICATION */}
      {subTab === 'redemptions' && (
        <div className="bg-white border border-[#171513]/12 p-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#171513]/10 pb-4">
            <div>
              <h2 className="font-serif-editorial text-2xl">
                Redemption Verification &amp; Requests
              </h2>
              <p className="text-xs text-[#171513]/70">
                Verify a guest&apos;s IKRD reference code before delivering complimentary services, or reject to automatically refund points.
              </p>
            </div>
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-[#A99586] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={redemptionSearch}
                onChange={(e) => setRedemptionSearch(e.target.value)}
                placeholder="Verify IKRD-XXXXXX, IKR-ID, name..."
                className="w-full h-10 pl-9 pr-3 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['all', 'pending', 'approved', 'fulfilled', 'rejected'].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setRedemptionFilter(st)}
                  className={`px-3 py-1.5 text-xs tracking-[0.12em] uppercase border ${
                    redemptionFilter === st
                      ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                      : 'border-[#171513]/15 text-[#171513]/75'
                  }`}
                >
                  {st}
                </button>
              ),
            )}
          </div>

          {filteredRedemptions.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#A99586] border border-dashed border-[#171513]/15">
              No redemption requests match the selected filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRedemptions.map((rdm) => {
                const mem = memberByKey.get(rdm.memberKey);
                const busy = updatingRedemptionId === rdm.docId;
                return (
                  <div
                    key={rdm.docId}
                    className="border border-[#171513]/12 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F5EFE8]/40"
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-3 text-xs">
                        <span className="font-mono font-semibold text-[#9B322C] tracking-wider">
                          {rdm.redemptionRef}
                        </span>
                        <span className="text-[#A99586] tabular-nums">
                          {rdm.rewardsId}
                        </span>
                        <span
                          className={`uppercase tracking-[0.12em] font-medium ${
                            rdm.status === 'fulfilled'
                              ? 'text-emerald-800'
                              : rdm.status === 'approved'
                                ? 'text-sky-800'
                                : rdm.status === 'pending'
                                  ? 'text-amber-700'
                                  : 'text-[#9B322C]'
                          }`}
                        >
                          {rdm.status}
                        </span>
                      </div>

                      <p className="font-serif-editorial text-xl text-[#171513]">
                        {rdm.rewardTitle}{' '}
                        <span className="text-sm font-sans text-[#9B322C] tabular-nums">
                          ({rdm.pointsCost.toLocaleString()} pts)
                        </span>
                      </p>

                      <p className="text-xs text-[#171513]/80 tabular-nums">
                        Member: <strong>{mem?.fullName || 'Guest'}</strong> ·{' '}
                        {mem?.phone || '—'} · Option: {rdm.selectedOption}
                        {rdm.preferredDate
                          ? ` · Preferred Date: ${rdm.preferredDate}`
                          : ''}
                      </p>

                      {rdm.notes && (
                        <p className="text-xs text-[#171513]/70">
                          Guest Note: {rdm.notes}
                        </p>
                      )}
                      {rdm.staffNote && (
                        <p className="text-xs text-[#9B322C]">
                          Staff Note: {rdm.staffNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                      {(rdm.status === 'pending' ||
                        rdm.status === 'approved') && (
                        <input
                          type="text"
                          value={staffNotesMap[rdm.docId] ?? ''}
                          onChange={(e) =>
                            setStaffNotesMap((prev) => ({
                              ...prev,
                              [rdm.docId]: e.target.value,
                            }))
                          }
                          placeholder="Optional staff note..."
                          className="h-9 px-3 border border-[#171513]/20 text-xs w-full sm:w-56"
                        />
                      )}
                      <div className="flex flex-wrap items-center gap-2">
                        {rdm.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              handleRedemptionAction(rdm, 'approved')
                            }
                            className="px-3 py-1.5 text-xs bg-[#171513] text-[#F5EFE8] hover:bg-emerald-800 disabled:opacity-50"
                          >
                            Approve
                          </button>
                        )}
                        {(rdm.status === 'pending' ||
                          rdm.status === 'approved') && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleRedemptionAction(rdm, 'fulfilled')
                              }
                              className="px-3 py-1.5 text-xs bg-emerald-800 text-white hover:bg-emerald-900 disabled:opacity-50"
                            >
                              Mark Provided
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                handleRedemptionAction(rdm, 'rejected')
                              }
                              className="px-3 py-1.5 text-xs border border-[#9B322C] text-[#9B322C] hover:bg-[#9B322C] hover:text-white disabled:opacity-50"
                            >
                              Reject &amp; Refund
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 2: MEMBERS & POINTS MANAGEMENT */}
      {subTab === 'members' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#171513]/12 p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif-editorial text-2xl">
                  Customer Membership Directory &amp; Points Ledger
                </h2>
                <p className="text-xs text-[#171513]/70">
                  Record salon visit spend to calculate points, award birthday or campaign bonuses, adjust balances, and review visit activity.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search IKR ID, mobile, name..."
                  className="h-10 px-3.5 border border-[#171513]/20 text-sm w-full sm:w-64"
                />
                <button
                  type="button"
                  onClick={() => setShowEnrollForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 h-10 px-4 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Enroll Member</span>
                </button>
              </div>
            </div>

            {showEnrollForm && (
              <form
                onSubmit={handleEnrollMember}
                className="bg-[#F5EFE8] border border-[#171513]/15 p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end"
              >
                <label className="text-xs space-y-1 lg:col-span-2">
                  <span className="uppercase tracking-wider text-[#A99586]">
                    Full Name *
                  </span>
                  <input
                    type="text"
                    required
                    value={enrollForm.fullName}
                    onChange={(e) =>
                      setEnrollForm({ ...enrollForm, fullName: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#171513]/20 text-sm"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="uppercase tracking-wider text-[#A99586]">
                    Mobile Number *
                  </span>
                  <input
                    type="tel"
                    required
                    placeholder="0333 4113322"
                    value={enrollForm.phone}
                    onChange={(e) =>
                      setEnrollForm({ ...enrollForm, phone: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#171513]/20 text-sm tabular-nums"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="uppercase tracking-wider text-[#A99586]">
                    Email
                  </span>
                  <input
                    type="email"
                    value={enrollForm.email}
                    onChange={(e) =>
                      setEnrollForm({ ...enrollForm, email: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#171513]/20 text-sm"
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span className="uppercase tracking-wider text-[#A99586]">
                    Birthday (MM-DD)
                  </span>
                  <input
                    type="text"
                    placeholder="08-24"
                    value={enrollForm.birthdayMonthDay}
                    onChange={(e) =>
                      setEnrollForm({
                        ...enrollForm,
                        birthdayMonthDay: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 bg-white border border-[#171513]/20 text-sm tabular-nums"
                  />
                </label>
                <button
                  type="submit"
                  disabled={enrolling}
                  className="h-10 px-4 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase hover:bg-[#9B322C] disabled:opacity-50"
                >
                  {enrolling ? 'Creating...' : 'Create ID'}
                </button>
              </form>
            )}

            {filteredMembers.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#A99586] border border-dashed border-[#171513]/15">
                No loyalty members found yet. Customers can self-enroll at /rewards or during booking.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#171513]/15 text-xs tracking-[0.12em] uppercase text-[#A99586]">
                      <th className="py-3 pr-4">IK Rewards ID</th>
                      <th className="py-3 pr-4">Member</th>
                      <th className="py-3 pr-4">Tier</th>
                      <th className="py-3 pr-4">Visits</th>
                      <th className="py-3 pr-4">Available Pts</th>
                      <th className="py-3 pr-4">Earned / Redeemed</th>
                      <th className="py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#171513]/10">
                    {filteredMembers.map((mem) => (
                      <tr key={mem.memberKey} className="hover:bg-[#F5EFE8]/45">
                        <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#9B322C]">
                          {mem.rewardsId}
                        </td>
                        <td className="py-3.5 pr-4">
                          <div className="font-medium">{mem.fullName}</div>
                          <div className="text-xs text-[#A99586] tabular-nums">
                            {mem.phone}
                            {mem.birthdayMonthDay
                              ? ` · Bday ${mem.birthdayMonthDay}`
                              : ''}
                          </div>
                        </td>
                        <td className="py-3.5 pr-4 text-xs uppercase tracking-wider font-medium">
                          {mem.tier}
                        </td>
                        <td className="py-3.5 pr-4 tabular-nums">
                          {mem.visitsCount}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-[#9B322C] tabular-nums">
                          {mem.pointsBalance.toLocaleString()} pts
                        </td>
                        <td className="py-3.5 pr-4 text-xs text-[#171513]/75 tabular-nums">
                          +{mem.lifetimeEarned.toLocaleString()} / -
                          {mem.lifetimeRedeemed.toLocaleString()}
                        </td>
                        <td className="py-3.5 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() =>
                              openMemberPointsModal(mem, 'visit_spend')
                            }
                            className="px-3 py-1.5 text-xs bg-[#171513] text-[#F5EFE8] hover:bg-[#9B322C]"
                          >
                            Award / Adjust
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: REWARDS CATALOGUE */}
      {subTab === 'catalogue' && (
        <div className="space-y-8">
          <div className="bg-white border border-[#171513]/12 p-6 space-y-5">
            <div className="border-b border-[#171513]/10 pb-4">
              <h2 className="font-serif-editorial text-2xl">
                Redemption Catalogue Services
              </h2>
              <p className="text-xs text-[#171513]/70">
                Customise point costs, eligibility, redemption options, and visibility across all 8 reward categories.
              </p>
            </div>

            <div className="space-y-3">
              {rewards.map((rwd) => (
                <div
                  key={rwd.docId}
                  className="border border-[#171513]/12 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 max-w-xl">
                    <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                      {rwd.category} · {rwd.eligibility}
                    </p>
                    <p className="font-serif-editorial text-xl">{rwd.title}</p>
                    <p className="text-xs text-[#171513]/70">
                      {rwd.description}
                    </p>
                    <p className="text-[11px] text-[#9B322C]">
                      Options: {rwd.redemptionOptions}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <label className="text-xs text-[#A99586] flex flex-col gap-1">
                      <span>Points Req.</span>
                      <input
                        type="number"
                        min={10}
                        max={100000}
                        defaultValue={rwd.pointsRequired}
                        onBlur={(e) => {
                          const num = Number(e.target.value);
                          if (num >= 10 && num !== rwd.pointsRequired) {
                            handleQuickPatchReward(rwd, {
                              pointsRequired: num,
                            });
                          }
                        }}
                        className="w-24 h-9 px-2.5 border border-[#171513]/20 text-xs tabular-nums text-[#171513]"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickPatchReward(rwd, { active: !rwd.active })
                      }
                      className={`h-9 px-3 text-xs border ${
                        rwd.active
                          ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                          : 'border-[#171513]/20 text-[#171513]/65'
                      }`}
                    >
                      {rwd.active ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleQuickPatchReward(rwd, { featured: !rwd.featured })
                      }
                      className={`h-9 px-3 text-xs border ${
                        rwd.featured
                          ? 'bg-[#E8D5C4] border-[#171513]/40'
                          : 'border-[#171513]/20 text-[#171513]/65'
                      }`}
                    >
                      {rwd.featured ? 'Featured' : 'Standard'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingReward({ ...rwd })}
                      className="h-9 px-3 text-xs border border-[#171513]/20 hover:border-[#171513]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteReward(rwd)}
                      aria-label={`Remove ${rwd.title}`}
                      className="h-9 w-9 flex items-center justify-center border border-[#9B322C]/30 text-[#9B322C] hover:bg-[#9B322C] hover:text-white"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add New Reward Form */}
          <form
            onSubmit={handleCreateReward}
            className="bg-white border border-[#171513]/12 p-6 space-y-4"
          >
            <h3 className="font-serif-editorial text-2xl">
              Add Reward Service to Catalogue
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Reward Title *
                </span>
                <input
                  type="text"
                  required
                  value={newReward.title}
                  onChange={(e) =>
                    setNewReward({ ...newReward, title: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Category *
                </span>
                <select
                  value={newReward.category}
                  onChange={(e) =>
                    setNewReward({ ...newReward, category: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm bg-white"
                >
                  {LOYALTY_REWARD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Required Points *
                </span>
                <input
                  type="number"
                  min={10}
                  max={100000}
                  required
                  value={newReward.pointsRequired}
                  onChange={(e) =>
                    setNewReward({
                      ...newReward,
                      pointsRequired: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
                />
              </label>
              <label className="text-xs space-y-1 sm:col-span-2">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Redemption Options (separate with ·)
                </span>
                <input
                  type="text"
                  value={newReward.redemptionOptions}
                  onChange={(e) =>
                    setNewReward({
                      ...newReward,
                      redemptionOptions: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Member Eligibility
                </span>
                <input
                  type="text"
                  value={newReward.eligibility}
                  onChange={(e) =>
                    setNewReward({ ...newReward, eligibility: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                />
              </label>
              <label className="text-xs space-y-1 sm:col-span-2">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Description *
                </span>
                <textarea
                  rows={2}
                  required
                  value={newReward.description}
                  onChange={(e) =>
                    setNewReward({ ...newReward, description: e.target.value })
                  }
                  className="w-full p-3 border border-[#171513]/20 text-sm"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Artwork Preset
                </span>
                <select
                  value={newReward.imageUrl}
                  onChange={(e) =>
                    setNewReward({ ...newReward, imageUrl: e.target.value })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm bg-white"
                >
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.label} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs space-y-1 sm:col-span-3">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Terms &amp; Conditions
                </span>
                <input
                  type="text"
                  value={newReward.termsConditions}
                  onChange={(e) =>
                    setNewReward({
                      ...newReward,
                      termsConditions: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newReward.bonusEligible}
                  onChange={(e) =>
                    setNewReward({
                      ...newReward,
                      bonusEligible: e.target.checked,
                    })
                  }
                />
                <span>Bonus-eligible item</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={newReward.featured}
                  onChange={(e) =>
                    setNewReward({ ...newReward, featured: e.target.checked })
                  }
                />
                <span>Highlight as Featured Reward</span>
              </label>
            </div>
            <button
              type="submit"
              disabled={creatingReward}
              className="px-6 py-3 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase hover:bg-[#171513] disabled:opacity-50"
            >
              {creatingReward ? 'Saving...' : 'Add Reward to Catalogue'}
            </button>
          </form>
        </div>
      )}

      {/* SUB-TAB 4: PROGRAMME RULES & BENEFITS */}
      {subTab === 'config' && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white border border-[#171513]/12 p-6 space-y-6"
        >
          <div className="border-b border-[#171513]/10 pb-4">
            <h2 className="font-serif-editorial text-2xl">
              Points-to-Purchase Ratio, Bonuses &amp; Membership Benefits
            </h2>
            <p className="text-xs text-[#171513]/70">
              Changes immediately update customer point estimates during booking and live member benefits on /rewards.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="text-xs space-y-1 sm:col-span-2">
              <span className="uppercase tracking-wider text-[#A99586]">
                Programme Title
              </span>
              <input
                type="text"
                value={configDraft.programmeName}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    programmeName: e.target.value,
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Points Earned
              </span>
              <input
                type="number"
                min={1}
                max={1000}
                value={configDraft.pointsPerUnit}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    pointsPerUnit: Number(e.target.value),
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Per Spend Amount (PKR)
              </span>
              <input
                type="number"
                min={100}
                max={100000}
                value={configDraft.spendUnitAmount}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    spendUnitAmount: Number(e.target.value),
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>
          </div>

          <div className="p-4 bg-[#F5EFE8] border border-[#171513]/10 text-xs text-[#171513]/80 tabular-nums">
            Live Ratio Preview: A PKR 10,000 service spend currently awards{' '}
            <strong className="text-[#9B322C]">
              {calculatePointsFromSpend(10000, configDraft).toLocaleString()} pts
            </strong>
            .
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Welcome Bonus Pts
              </span>
              <input
                type="number"
                min={0}
                value={configDraft.welcomeBonusPoints}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    welcomeBonusPoints: Number(e.target.value),
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Birthday Bonus Pts
              </span>
              <input
                type="number"
                min={0}
                value={configDraft.birthdayBonusPoints}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    birthdayBonusPoints: Number(e.target.value),
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Referrer Bonus Pts
              </span>
              <input
                type="number"
                min={0}
                value={configDraft.referralBonusPoints}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    referralBonusPoints: Number(e.target.value),
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Referee Bonus Pts
              </span>
              <input
                type="number"
                min={0}
                value={configDraft.refereeBonusPoints}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    refereeBonusPoints: Number(e.target.value),
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>
          </div>

          {/* Promotional Campaign Settings */}
          <div className="border border-[#171513]/12 p-5 space-y-4 bg-[#F5EFE8]/40">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#9B322C]" />
                <h3 className="font-serif-editorial text-xl">
                  Promotional Bonus Campaign
                </h3>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={configDraft.activeCampaignActive}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      activeCampaignActive: e.target.checked,
                    })
                  }
                />
                <span>Campaign Active</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="text-xs space-y-1 sm:col-span-2">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Campaign Headline
                </span>
                <input
                  type="text"
                  value={configDraft.activeCampaignTitle}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      activeCampaignTitle: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 bg-white border border-[#171513]/20 text-sm"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Campaign Bonus Pts
                </span>
                <input
                  type="number"
                  min={0}
                  value={configDraft.activeCampaignBonusPoints}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      activeCampaignBonusPoints: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 bg-white border border-[#171513]/20 text-sm tabular-nums"
                />
              </label>
              <label className="text-xs space-y-1 sm:col-span-3">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Campaign Description
                </span>
                <input
                  type="text"
                  value={configDraft.activeCampaignDescription}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      activeCampaignDescription: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 bg-white border border-[#171513]/20 text-sm"
                />
              </label>
            </div>
          </div>

          {/* Tier Thresholds & Benefits */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-[#171513]/12 p-4 space-y-3">
              <p className="font-serif-editorial text-xl">Silver Tier</p>
              <p className="text-xs text-[#A99586]">Starts at 0 lifetime pts</p>
              <textarea
                rows={3}
                value={configDraft.silverBenefits}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    silverBenefits: e.target.value,
                  })
                }
                className="w-full p-2.5 border border-[#171513]/20 text-xs"
              />
            </div>
            <div className="border border-[#171513]/12 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-serif-editorial text-xl">Gold Tier</p>
                <input
                  type="number"
                  min={100}
                  value={configDraft.tierGoldMin}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      tierGoldMin: Number(e.target.value),
                    })
                  }
                  className="w-24 h-8 px-2 border border-[#171513]/20 text-xs tabular-nums"
                />
              </div>
              <textarea
                rows={3}
                value={configDraft.goldBenefits}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    goldBenefits: e.target.value,
                  })
                }
                className="w-full p-2.5 border border-[#171513]/20 text-xs"
              />
            </div>
            <div className="border border-[#171513]/12 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-serif-editorial text-xl">Platinum Tier</p>
                <input
                  type="number"
                  min={200}
                  value={configDraft.tierPlatinumMin}
                  onChange={(e) =>
                    setConfigDraft({
                      ...configDraft,
                      tierPlatinumMin: Number(e.target.value),
                    })
                  }
                  className="w-24 h-8 px-2 border border-[#171513]/20 text-xs tabular-nums"
                />
              </div>
              <textarea
                rows={3}
                value={configDraft.platinumBenefits}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    platinumBenefits: e.target.value,
                  })
                }
                className="w-full p-2.5 border border-[#171513]/20 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase hover:bg-[#171513]"
          >
            Save Programme Configuration
          </button>
        </form>
      )}

      {/* MODAL: MEMBER POINTS, VISIT RECORDING & ACTIVITY */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 bg-[#0D0C0B]/70 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#171513]/15 max-w-2xl w-full p-6 sm:p-7 space-y-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-[#171513]/10 pb-4">
              <div>
                <p className="text-xs font-mono text-[#9B322C]">
                  {selectedMember.rewardsId} · {selectedMember.tier}
                </p>
                <h3 className="font-serif-editorial text-3xl text-[#171513]">
                  {selectedMember.fullName}
                </h3>
                <p className="text-xs text-[#171513]/75 tabular-nums mt-0.5">
                  Balance: <strong>{selectedMember.pointsBalance.toLocaleString()} pts</strong> · Visits: {selectedMember.visitsCount} · Mobile: {selectedMember.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switch */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'visit_spend' as const, label: 'Record Visit Spend' },
                { id: 'bonus' as const, label: 'Award Bonus Pts' },
                { id: 'adjustment' as const, label: 'Manual Adjust (+/-)' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setPointsMode(m.id);
                    if (m.id === 'bonus') {
                      setCustomPointsDelta(
                        String(configDraft.birthdayBonusPoints),
                      );
                    }
                  }}
                  className={`py-2 px-3 text-xs tracking-[0.12em] uppercase border ${
                    pointsMode === m.id
                      ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                      : 'border-[#171513]/15 text-[#171513]/75'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleApplyMemberPoints} className="space-y-4">
              {pointsMode === 'visit_spend' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="text-xs space-y-1">
                    <span className="uppercase tracking-wider text-[#A99586]">
                      Invoice Spend Amount (PKR) *
                    </span>
                    <input
                      type="number"
                      min={100}
                      required
                      value={spendAmountPkr}
                      onChange={(e) => setSpendAmountPkr(e.target.value)}
                      className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="uppercase tracking-wider text-[#A99586]">
                      Booking Ref (Optional)
                    </span>
                    <input
                      type="text"
                      value={pointsBookingRef}
                      onChange={(e) => setPointsBookingRef(e.target.value)}
                      placeholder="IKS-..."
                      className="w-full h-10 px-3 border border-[#171513]/20 text-sm uppercase"
                    />
                  </label>
                  <div className="sm:col-span-2 p-3 bg-[#F5EFE8] border border-[#171513]/10 text-xs tabular-nums">
                    Calculated Award:{' '}
                    <strong className="text-[#9B322C]">
                      +{previewSpendPoints.toLocaleString()} points
                    </strong>{' '}
                    (increments visit count to {selectedMember.visitsCount + 1})
                  </div>
                </div>
              )}

              {pointsMode === 'bonus' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="text-xs space-y-1">
                    <span className="uppercase tracking-wider text-[#A99586]">
                      Bonus Reason Category
                    </span>
                    <select
                      value={bonusCategory}
                      onChange={(e) => {
                        const cat = e.target
                          .value as LoyaltyTransactionCategory;
                        setBonusCategory(cat);
                        if (cat === 'birthday') {
                          setCustomPointsDelta(
                            String(configDraft.birthdayBonusPoints),
                          );
                        } else if (cat === 'referral') {
                          setCustomPointsDelta(
                            String(configDraft.referralBonusPoints),
                          );
                        } else if (cat === 'campaign') {
                          setCustomPointsDelta(
                            String(configDraft.activeCampaignBonusPoints),
                          );
                        }
                      }}
                      className="w-full h-10 px-3 border border-[#171513]/20 text-sm bg-white"
                    >
                      <option value="birthday">Birthday Bonus</option>
                      <option value="referral">Referral Bonus</option>
                      <option value="campaign">Special Campaign Bonus</option>
                      <option value="service_bonus">Selected Service Bonus</option>
                    </select>
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="uppercase tracking-wider text-[#A99586]">
                      Bonus Points *
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={50000}
                      required
                      value={customPointsDelta}
                      onChange={(e) => setCustomPointsDelta(e.target.value)}
                      className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
                    />
                  </label>
                </div>
              )}

              {pointsMode === 'adjustment' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="text-xs space-y-1">
                    <span className="uppercase tracking-wider text-[#A99586]">
                      Points Delta (+ or -) *
                    </span>
                    <input
                      type="number"
                      required
                      value={customPointsDelta}
                      onChange={(e) => setCustomPointsDelta(e.target.value)}
                      className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
                    />
                  </label>
                </div>
              )}

              <label className="block text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Activity Description / Note
                </span>
                <input
                  type="text"
                  value={pointsDescription}
                  onChange={(e) => setPointsDescription(e.target.value)}
                  placeholder="e.g. Balayage & Keratin treatment invoice settled"
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                />
              </label>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="px-4 py-2 text-xs uppercase border border-[#171513]/20"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={submittingPoints}
                  className="px-5 py-2 text-xs uppercase bg-[#9B322C] text-[#F5EFE8] hover:bg-[#171513] disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>
                    {submittingPoints ? 'Applying...' : 'Apply Points Update'}
                  </span>
                </button>
              </div>
            </form>

            {/* Recent Member Activity */}
            <div className="border-t border-[#171513]/12 pt-4 space-y-2.5">
              <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
                Recent Member Activity
              </p>
              {memberTransactions.length === 0 ? (
                <p className="text-xs text-[#A99586]">No activity logged yet.</p>
              ) : (
                <div className="divide-y divide-[#171513]/10 max-h-48 overflow-y-auto text-xs">
                  {memberTransactions.map((tx) => (
                    <div
                      key={tx.docId}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-medium text-[#171513]">
                          {tx.description}
                        </p>
                        <p className="text-[#A99586] tabular-nums">
                          {tx.createdAt.slice(0, 10)} · {tx.category}
                        </p>
                      </div>
                      <span
                        className={`font-semibold tabular-nums shrink-0 ${
                          tx.points >= 0 ? 'text-emerald-800' : 'text-[#9B322C]'
                        }`}
                      >
                        {tx.points >= 0 ? '+' : ''}
                        {tx.points.toLocaleString()} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDIT REWARD ITEM */}
      {editingReward && (
        <div className="fixed inset-0 z-50 bg-[#0D0C0B]/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedReward}
            className="bg-white border border-[#171513]/15 max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-2xl">Edit Reward</h3>
              <button
                type="button"
                onClick={() => setEditingReward(null)}
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="block text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Title
              </span>
              <input
                type="text"
                required
                value={editingReward.title}
                onChange={(e) =>
                  setEditingReward({ ...editingReward, title: e.target.value })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Category
                </span>
                <select
                  value={editingReward.category}
                  onChange={(e) =>
                    setEditingReward({
                      ...editingReward,
                      category: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm bg-white"
                >
                  {LOYALTY_REWARD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs space-y-1">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Points Required
                </span>
                <input
                  type="number"
                  min={10}
                  required
                  value={editingReward.pointsRequired}
                  onChange={(e) =>
                    setEditingReward({
                      ...editingReward,
                      pointsRequired: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
                />
              </label>
            </div>
            <label className="block text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Description
              </span>
              <textarea
                rows={3}
                required
                value={editingReward.description}
                onChange={(e) =>
                  setEditingReward({
                    ...editingReward,
                    description: e.target.value,
                  })
                }
                className="w-full p-3 border border-[#171513]/20 text-sm"
              />
            </label>
            <label className="block text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Redemption Options
              </span>
              <input
                type="text"
                value={editingReward.redemptionOptions}
                onChange={(e) =>
                  setEditingReward({
                    ...editingReward,
                    redemptionOptions: e.target.value,
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
              />
            </label>
            <label className="block text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Eligibility
              </span>
              <input
                type="text"
                value={editingReward.eligibility}
                onChange={(e) =>
                  setEditingReward({
                    ...editingReward,
                    eligibility: e.target.value,
                  })
                }
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
              />
            </label>
            <label className="block text-xs space-y-1">
              <span className="uppercase tracking-wider text-[#A99586]">
                Terms &amp; Conditions
              </span>
              <textarea
                rows={2}
                value={editingReward.termsConditions}
                onChange={(e) =>
                  setEditingReward({
                    ...editingReward,
                    termsConditions: e.target.value,
                  })
                }
                className="w-full p-3 border border-[#171513]/20 text-sm"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingReward(null)}
                className="px-4 py-2 text-xs uppercase border border-[#171513]/20"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs uppercase bg-[#9B322C] text-[#F5EFE8] inline-flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Reward</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

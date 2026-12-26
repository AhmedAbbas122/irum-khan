import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  logFirestoreError,
  OperationType,
} from './firebase';
import {
  INITIAL_LOYALTY_CONFIG,
  INITIAL_LOYALTY_REWARDS,
} from '../data/loyaltyData';
import type {
  LoyaltyConfig,
  LoyaltyMember,
  LoyaltyMemberSnapshot,
  LoyaltyPublicData,
  LoyaltyRedemption,
  LoyaltyReward,
  LoyaltyTier,
  LoyaltyTransaction,
  LoyaltyTransactionCategory,
  LoyaltyTransactionType,
  RedemptionStatus,
} from '../types/loyalty';

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function randomDigits(len = 6): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => String(b % 10)).join('');
}

function randomAlnum(len = 5): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

function genNumericId(): number {
  return Date.now() * 100 + Math.floor(Math.random() * 100);
}

export function normalizeMobileNumber(raw: string): string {
  let digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  // Normalize Pakistani local format 03XXXXXXXXX -> 923XXXXXXXXX
  if (digits.length === 11 && digits.startsWith('03')) {
    digits = `92${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = `92${digits}`;
  }
  return digits.slice(0, 16);
}

export function isValidMobileNumber(raw: string): boolean {
  const norm = normalizeMobileNumber(raw);
  return norm.length >= 7 && norm.length <= 16;
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}

export async function computeMemberKey(rewardsId: string): Promise<string> {
  return sha256Hex(`IKR-MEMBER:${rewardsId.trim().toUpperCase()}`);
}

export async function computePhoneHash(normalizedPhone: string): Promise<string> {
  return sha256Hex(`IKR-PHONE:${normalizedPhone}`);
}

export function generateRewardsId(): string {
  return `IKR-${randomDigits(6)}`;
}

export function generateRedemptionRef(): string {
  const now = new Date();
  const yymmdd = [
    String(now.getFullYear()).slice(-2),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('');
  return `IKRD-${yymmdd}-${randomAlnum(5)}`;
}

export function calculatePointsFromSpend(
  amountPkr: number,
  config: LoyaltyConfig,
): number {
  if (!Number.isFinite(amountPkr) || amountPkr <= 0) return 0;
  const unit = Math.max(100, config.spendUnitAmount || 1000);
  const pts = Math.max(1, config.pointsPerUnit || 10);
  return Math.max(0, Math.floor((amountPkr / unit) * pts));
}

export function resolveMemberTier(
  lifetimeEarned: number,
  config: LoyaltyConfig,
): LoyaltyTier {
  if (lifetimeEarned >= (config.tierPlatinumMin || 4000)) return 'Platinum';
  if (lifetimeEarned >= (config.tierGoldMin || 1500)) return 'Gold';
  return 'Silver';
}

function mapConfigDoc(data: Record<string, unknown>): LoyaltyConfig {
  return {
    id: Number(data.id) || 1,
    programmeName: String(data.programmeName || INITIAL_LOYALTY_CONFIG.programmeName),
    stampCardEnabled: data.stampCardEnabled !== false,
    stampMinSpendPkr: Math.max(
      100,
      Number(data.stampMinSpendPkr ?? INITIAL_LOYALTY_CONFIG.stampMinSpendPkr ?? 3000),
    ),
    stampReward1Count: Math.max(
      1,
      Number(data.stampReward1Count ?? INITIAL_LOYALTY_CONFIG.stampReward1Count ?? 5),
    ),
    stampReward1Label: String(
      data.stampReward1Label ??
        INITIAL_LOYALTY_CONFIG.stampReward1Label ??
        'Free hair wash and blow-dry',
    ),
    stampReward2Count: Math.max(
      2,
      Number(data.stampReward2Count ?? INITIAL_LOYALTY_CONFIG.stampReward2Count ?? 10),
    ),
    stampReward2Label: String(
      data.stampReward2Label ??
        INITIAL_LOYALTY_CONFIG.stampReward2Label ??
        'Free manicure or pedicure',
    ),
    pointsPerUnit: Number(data.pointsPerUnit ?? INITIAL_LOYALTY_CONFIG.pointsPerUnit),
    spendUnitAmount: Number(data.spendUnitAmount ?? INITIAL_LOYALTY_CONFIG.spendUnitAmount),
    welcomeBonusPoints: Number(data.welcomeBonusPoints ?? INITIAL_LOYALTY_CONFIG.welcomeBonusPoints),
    birthdayBonusPoints: Number(data.birthdayBonusPoints ?? INITIAL_LOYALTY_CONFIG.birthdayBonusPoints),
    referralBonusPoints: Number(data.referralBonusPoints ?? INITIAL_LOYALTY_CONFIG.referralBonusPoints),
    refereeBonusPoints: Number(data.refereeBonusPoints ?? INITIAL_LOYALTY_CONFIG.refereeBonusPoints),
    activeCampaignActive: Boolean(data.activeCampaignActive ?? INITIAL_LOYALTY_CONFIG.activeCampaignActive),
    activeCampaignTitle: String(data.activeCampaignTitle ?? INITIAL_LOYALTY_CONFIG.activeCampaignTitle),
    activeCampaignDescription: String(
      data.activeCampaignDescription ?? INITIAL_LOYALTY_CONFIG.activeCampaignDescription,
    ),
    activeCampaignBonusPoints: Number(
      data.activeCampaignBonusPoints ?? INITIAL_LOYALTY_CONFIG.activeCampaignBonusPoints,
    ),
    tierSilverMin: Number(data.tierSilverMin ?? 0),
    tierGoldMin: Number(data.tierGoldMin ?? 5),
    tierPlatinumMin: Number(data.tierPlatinumMin ?? 10),
    silverBenefits: String(data.silverBenefits ?? INITIAL_LOYALTY_CONFIG.silverBenefits),
    goldBenefits: String(data.goldBenefits ?? INITIAL_LOYALTY_CONFIG.goldBenefits),
    platinumBenefits: String(data.platinumBenefits ?? INITIAL_LOYALTY_CONFIG.platinumBenefits),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function mapRewardDoc(docId: string, data: Record<string, unknown>): LoyaltyReward {
  return {
    id: Number(data.id),
    docId,
    title: String(data.title),
    category: String(data.category),
    description: String(data.description),
    pointsRequired: Number(data.pointsRequired) || 100,
    redemptionOptions: String(data.redemptionOptions || 'In-Salon Redemption'),
    termsConditions: String(data.termsConditions || ''),
    eligibility: String(data.eligibility || 'All IK Rewards Members'),
    imageUrl: String(
      data.imageUrl || '/src/assets/images/rewards_atelier_sanctuary_1797515427704.jpg',
    ),
    bonusEligible: Boolean(data.bonusEligible),
    featured: Boolean(data.featured),
    active: data.active !== false,
    sortOrder: Number(data.sortOrder) || 0,
    fromFirestore: true,
  };
}

function mapMemberDoc(data: Record<string, unknown>): LoyaltyMember {
  const tierRaw = String(data.tier || 'Silver');
  const tier: LoyaltyTier =
    tierRaw === 'Platinum' || tierRaw === 'Gold' ? tierRaw : 'Silver';
  return {
    id: Number(data.id),
    memberKey: String(data.memberKey),
    phoneHash: String(data.phoneHash),
    rewardsId: String(data.rewardsId),
    fullName: String(data.fullName),
    phone: String(data.phone),
    phoneNormalized: String(data.phoneNormalized),
    email: typeof data.email === 'string' ? data.email : null,
    birthdayMonthDay:
      typeof data.birthdayMonthDay === 'string' ? data.birthdayMonthDay : null,
    pointsBalance: Number(data.pointsBalance) || 0,
    lifetimeEarned: Number(data.lifetimeEarned) || 0,
    lifetimeRedeemed: Number(data.lifetimeRedeemed) || 0,
    visitsCount: Number(data.visitsCount) || 0,
    tier,
    status: data.status === 'suspended' ? 'suspended' : 'active',
    referralCode: String(data.referralCode || data.rewardsId),
    referredBy: typeof data.referredBy === 'string' ? data.referredBy : null,
    referralCredited: Boolean(data.referralCredited),
    lastVisitDate:
      typeof data.lastVisitDate === 'string' ? data.lastVisitDate : null,
    notes: typeof data.notes === 'string' ? data.notes : null,
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function mapTransactionDoc(
  docId: string,
  data: Record<string, unknown>,
): LoyaltyTransaction {
  return {
    id: Number(data.id),
    docId,
    memberKey: String(data.memberKey),
    rewardsId: String(data.rewardsId),
    type: String(data.type) as LoyaltyTransactionType,
    category: String(data.category) as LoyaltyTransactionCategory,
    points: Number(data.points) || 0,
    balanceAfter: Number(data.balanceAfter) || 0,
    amountSpentPkr:
      typeof data.amountSpentPkr === 'number' ? data.amountSpentPkr : null,
    description: String(data.description),
    bookingRef: typeof data.bookingRef === 'string' ? data.bookingRef : null,
    rewardTitle: typeof data.rewardTitle === 'string' ? data.rewardTitle : null,
    redemptionRef:
      typeof data.redemptionRef === 'string' ? data.redemptionRef : null,
    createdAt: tsToIso(data.createdAt),
  };
}

function mapRedemptionDoc(
  docId: string,
  data: Record<string, unknown>,
): LoyaltyRedemption {
  return {
    id: Number(data.id),
    docId,
    memberKey: String(data.memberKey),
    rewardsId: String(data.rewardsId),
    redemptionRef: String(data.redemptionRef),
    rewardDocId: String(data.rewardDocId),
    rewardId: Number(data.rewardId),
    rewardTitle: String(data.rewardTitle),
    rewardCategory: String(data.rewardCategory),
    pointsCost: Number(data.pointsCost) || 0,
    selectedOption: String(data.selectedOption || 'In-Salon Redemption'),
    preferredDate:
      typeof data.preferredDate === 'string' ? data.preferredDate : null,
    notes: typeof data.notes === 'string' ? data.notes : null,
    staffNote: typeof data.staffNote === 'string' ? data.staffNote : null,
    status: String(data.status || 'pending') as RedemptionStatus,
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

// ============================================================================
// PUBLIC LOYALTY BOOTSTRAP & SEEDING
// ============================================================================

export async function fetchPublicLoyaltyBootstrap(): Promise<LoyaltyPublicData> {
  let config = INITIAL_LOYALTY_CONFIG;
  try {
    const cfgSnap = await getDoc(doc(db, 'loyaltyConfig', 'main'));
    if (cfgSnap.exists()) {
      config = mapConfigDoc(cfgSnap.data());
    }
  } catch (err) {
    logFirestoreError(err, OperationType.GET, 'loyaltyConfig/main');
  }

  let rewards: LoyaltyReward[] = [];
  let catalogSeeded = false;
  try {
    const rwdSnap = await getDocs(
      query(
        collection(db, 'loyaltyRewards'),
        where('active', '==', true),
        limit(100),
      ),
    );
    if (!rwdSnap.empty) {
      catalogSeeded = true;
      rewards = rwdSnap.docs
        .map((d) => mapRewardDoc(d.id, d.data()))
        .sort((a, b) => a.sortOrder - b.sortOrder || a.pointsRequired - b.pointsRequired);
    }
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, 'loyaltyRewards');
  }

  if (rewards.length === 0) {
    rewards = INITIAL_LOYALTY_REWARDS.map((r) => ({ ...r, fromFirestore: false }));
  }

  return { config, rewards, catalogSeeded };
}

export async function seedInitialLoyaltyIfEmpty(): Promise<void> {
  try {
    const cfgRef = doc(db, 'loyaltyConfig', 'main');
    const cfgSnap = await getDoc(cfgRef);
    const rwdSnap = await getDocs(query(collection(db, 'loyaltyRewards'), limit(5)));
    if (cfgSnap.exists() && !rwdSnap.empty) return;

    const batch = writeBatch(db);
    const nowTs = serverTimestamp();

    if (!cfgSnap.exists()) {
      batch.set(cfgRef, {
        ...INITIAL_LOYALTY_CONFIG,
        id: 1,
        updatedAt: nowTs,
      });
    }

    if (rwdSnap.empty) {
      for (const item of INITIAL_LOYALTY_REWARDS) {
        batch.set(doc(db, 'loyaltyRewards', item.docId), {
          id: item.id,
          title: item.title,
          category: item.category,
          description: item.description,
          pointsRequired: item.pointsRequired,
          redemptionOptions: item.redemptionOptions,
          termsConditions: item.termsConditions,
          eligibility: item.eligibility,
          imageUrl: item.imageUrl,
          bonusEligible: item.bonusEligible,
          featured: item.featured,
          active: item.active,
          sortOrder: item.sortOrder,
          createdAt: nowTs,
          updatedAt: nowTs,
        });
      }
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'loyaltyConfig/main');
  }
}

// ============================================================================
// CUSTOMER MEMBERSHIP REGISTRATION, LOOKUP & REDEMPTION
// ============================================================================

async function fetchMemberChildHistory(
  memberKey: string,
): Promise<{
  transactions: LoyaltyTransaction[];
  redemptions: LoyaltyRedemption[];
}> {
  let transactions: LoyaltyTransaction[] = [];
  let redemptions: LoyaltyRedemption[] = [];

  try {
    const [txSnap, rdmSnap] = await Promise.all([
      getDocs(
        query(collection(db, 'loyaltyMembers', memberKey, 'transactions'), limit(80)),
      ),
      getDocs(
        query(collection(db, 'loyaltyMembers', memberKey, 'redemptions'), limit(50)),
      ),
    ]);
    transactions = txSnap.docs
      .map((d) => mapTransactionDoc(d.id, d.data()))
      .sort((a, b) => b.id - a.id);
    redemptions = rdmSnap.docs
      .map((d) => mapRedemptionDoc(d.id, d.data()))
      .sort((a, b) => b.id - a.id);
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.LIST,
      `loyaltyMembers/${memberKey}/history`,
    );
  }

  return { transactions, redemptions };
}

export async function lookupLoyaltyMember(
  identifierInput: string,
): Promise<LoyaltyMemberSnapshot | null> {
  const raw = cleanStr(identifierInput, 64);
  if (!raw) {
    throw new Error('Please enter your mobile number or IK Rewards ID.');
  }

  let memberKey = '';
  const upper = raw.toUpperCase();
  if (/^IKR-[0-9]{6}$/.test(upper)) {
    memberKey = await computeMemberKey(upper);
  } else {
    const normPhone = normalizeMobileNumber(raw);
    if (normPhone.length < 7) {
      throw new Error(
        'Enter a valid mobile number (e.g. 0333 4113322) or IK Rewards ID (e.g. IKR-482910).',
      );
    }
    const phoneHash = await computePhoneHash(normPhone);
    let idxSnap;
    try {
      idxSnap = await getDoc(doc(db, 'loyaltyPhoneIndex', phoneHash));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `loyaltyPhoneIndex/${phoneHash}`);
    }
    if (!idxSnap.exists()) {
      return null;
    }
    memberKey = String(idxSnap.data().memberKey);
  }

  let memberSnap;
  try {
    memberSnap = await getDoc(doc(db, 'loyaltyMembers', memberKey));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `loyaltyMembers/${memberKey}`);
  }

  if (!memberSnap.exists()) {
    return null;
  }

  const member = mapMemberDoc(memberSnap.data());
  const { transactions, redemptions } = await fetchMemberChildHistory(memberKey);

  return { member, transactions, redemptions };
}

export async function registerLoyaltyMember(params: {
  fullName: string;
  phone: string;
  email?: string;
  birthdayMonthDay?: string;
  referredBy?: string;
  config: LoyaltyConfig;
}): Promise<LoyaltyMemberSnapshot> {
  const fullName = cleanStr(params.fullName, 120);
  const phone = cleanStr(params.phone, 32);
  const phoneNormalized = normalizeMobileNumber(phone);
  const email = cleanStr(params.email, 180).toLowerCase() || null;
  const birthdayMonthDay = cleanStr(params.birthdayMonthDay, 10) || null;
  const referredByRaw = cleanStr(params.referredBy, 20).toUpperCase();
  const referredBy = /^IKR-[0-9]{6}$/.test(referredByRaw) ? referredByRaw : null;

  if (fullName.length < 2) {
    throw new Error('Please enter your full name.');
  }
  if (!isValidMobileNumber(phone)) {
    throw new Error('Please enter a valid mobile number.');
  }

  const phoneHash = await computePhoneHash(phoneNormalized);

  // Check if mobile number already registered
  try {
    const existingIdx = await getDoc(doc(db, 'loyaltyPhoneIndex', phoneHash));
    if (existingIdx.exists()) {
      const existingMember = await lookupLoyaltyMember(
        String(existingIdx.data().rewardsId),
      );
      if (existingMember) {
        throw new Error(
          `This mobile number is already linked to IK Rewards ID ${existingMember.member.rewardsId}. Switch to "Check Balance" to open your dashboard.`,
        );
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('already linked')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, `loyaltyPhoneIndex/${phoneHash}`);
  }

  // Generate unique IKR-XXXXXX ID
  let rewardsId = generateRewardsId();
  let memberKey = await computeMemberKey(rewardsId);
  for (let i = 0; i < 4; i++) {
    const probe = await getDoc(doc(db, 'loyaltyMembers', memberKey));
    if (!probe.exists()) break;
    rewardsId = generateRewardsId();
    memberKey = await computeMemberKey(rewardsId);
  }

  // Read live config if available so welcome points always match rules
  let welcomePts = Math.max(0, Math.round(params.config.welcomeBonusPoints));
  try {
    const cfgSnap = await getDoc(doc(db, 'loyaltyConfig', 'main'));
    if (cfgSnap.exists()) {
      welcomePts = Number(cfgSnap.data().welcomeBonusPoints ?? welcomePts);
    }
  } catch {
    // Fallback to config passed in
  }

  const numericId = genNumericId();
  const txNumericId = numericId + 1;
  const txId = `tx_${txNumericId}`;
  const nowTs = serverTimestamp();

  const batch = writeBatch(db);
  batch.set(doc(db, 'loyaltyPhoneIndex', phoneHash), {
    memberKey,
    rewardsId,
    createdAt: nowTs,
  });

  batch.set(doc(db, 'loyaltyMembers', memberKey), {
    id: Math.trunc(numericId),
    memberKey,
    phoneHash,
    rewardsId,
    fullName,
    phone,
    phoneNormalized,
    email,
    birthdayMonthDay,
    pointsBalance: Math.trunc(welcomePts),
    lifetimeEarned: Math.trunc(welcomePts),
    lifetimeRedeemed: 0,
    visitsCount: 0,
    tier: 'Silver',
    status: 'active',
    referralCode: rewardsId,
    referredBy,
    referralCredited: false,
    lastVisitDate: null,
    notes: null,
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  if (welcomePts > 0) {
    batch.set(doc(db, 'loyaltyMembers', memberKey, 'transactions', txId), {
      id: Math.trunc(txNumericId),
      memberKey,
      rewardsId,
      type: 'earn',
      category: 'welcome',
      points: Math.trunc(welcomePts),
      balanceAfter: Math.trunc(welcomePts),
      amountSpentPkr: null,
      description: 'Welcome bonus upon joining Irum Khan Rewards',
      bookingRef: null,
      rewardTitle: null,
      redemptionRef: null,
      createdAt: nowTs,
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `loyaltyMembers/${memberKey}`);
  }

  const snapshot = await lookupLoyaltyMember(rewardsId);
  if (!snapshot) {
    throw new Error('Membership created, but unable to reload profile.');
  }
  return snapshot;
}

export async function submitRewardRedemption(params: {
  member: LoyaltyMember;
  reward: LoyaltyReward;
  selectedOption: string;
  preferredDate?: string;
  notes?: string;
}): Promise<{
  snapshot: LoyaltyMemberSnapshot;
  redemptionRef: string;
}> {
  if (params.member.status !== 'active') {
    throw new Error('Your IK Rewards membership is currently inactive.');
  }
  if (!params.reward.fromFirestore) {
    throw new Error(
      'Please visit salon reception or contact us on WhatsApp to redeem your stamp reward.',
    );
  }
  if (params.member.pointsBalance < params.reward.pointsRequired) {
    const needed = params.reward.pointsRequired - params.member.pointsBalance;
    throw new Error(
      `You need ${needed.toLocaleString()} more points to redeem ${params.reward.title}.`,
    );
  }

  const selectedOption =
    cleanStr(params.selectedOption, 160) ||
    cleanStr(params.reward.redemptionOptions.split('·')[0], 160) ||
    'In-Salon Redemption';
  const preferredDate = cleanStr(params.preferredDate, 10) || null;
  const notes = cleanStr(params.notes, 400) || null;

  const pointsCost = Math.trunc(params.reward.pointsRequired);
  const nextBalance = Math.trunc(params.member.pointsBalance - pointsCost);
  const nextRedeemed = Math.trunc(params.member.lifetimeRedeemed + pointsCost);

  const numericId = genNumericId();
  const redemptionId = `rdm_${numericId}`;
  const txNumericId = numericId + 1;
  const txId = `tx_${txNumericId}`;
  const redemptionRef = generateRedemptionRef();
  const nowTs = serverTimestamp();

  const batch = writeBatch(db);
  batch.update(doc(db, 'loyaltyMembers', params.member.memberKey), {
    pointsBalance: nextBalance,
    lifetimeRedeemed: nextRedeemed,
    updatedAt: nowTs,
  });

  batch.set(
    doc(db, 'loyaltyMembers', params.member.memberKey, 'redemptions', redemptionId),
    {
      id: Math.trunc(numericId),
      memberKey: params.member.memberKey,
      rewardsId: params.member.rewardsId,
      redemptionRef,
      rewardDocId: params.reward.docId,
      rewardId: Math.trunc(params.reward.id),
      rewardTitle: cleanStr(params.reward.title, 120),
      rewardCategory: cleanStr(params.reward.category, 80),
      pointsCost,
      selectedOption,
      preferredDate,
      notes,
      staffNote: null,
      status: 'pending',
      createdAt: nowTs,
      updatedAt: nowTs,
    },
  );

  batch.set(
    doc(db, 'loyaltyMembers', params.member.memberKey, 'transactions', txId),
    {
      id: Math.trunc(txNumericId),
      memberKey: params.member.memberKey,
      rewardsId: params.member.rewardsId,
      type: 'redeem',
      category: 'redemption',
      points: -pointsCost,
      balanceAfter: nextBalance,
      amountSpentPkr: null,
      description: `Redeemed ${cleanStr(params.reward.title, 100)} (${redemptionRef})`,
      bookingRef: null,
      rewardTitle: cleanStr(params.reward.title, 120),
      redemptionRef,
      createdAt: nowTs,
    },
  );

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `loyaltyMembers/${params.member.memberKey}/redemptions/${redemptionId}`,
    );
  }

  const snapshot = await lookupLoyaltyMember(params.member.rewardsId);
  if (!snapshot) {
    throw new Error('Redemption submitted, please refresh your dashboard.');
  }
  return { snapshot, redemptionRef };
}

// ============================================================================
// ADMIN MANAGEMENT OPERATIONS
// ============================================================================

export async function fetchAdminLoyaltyOverview(): Promise<{
  config: LoyaltyConfig;
  rewards: LoyaltyReward[];
  members: LoyaltyMember[];
  redemptions: LoyaltyRedemption[];
  transactions: LoyaltyTransaction[];
}> {
  if (!auth.currentUser) {
    throw new Error('Authentication required');
  }

  await seedInitialLoyaltyIfEmpty();

  try {
    const [cfgSnap, rwdSnap, memSnap, rdmSnap, txSnap] = await Promise.all([
      getDoc(doc(db, 'loyaltyConfig', 'main')),
      getDocs(query(collection(db, 'loyaltyRewards'), limit(200))),
      getDocs(query(collection(db, 'loyaltyMembers'), limit(250))),
      getDocs(query(collectionGroup(db, 'redemptions'), limit(250))),
      getDocs(query(collectionGroup(db, 'transactions'), limit(250))),
    ]);

    const config = cfgSnap.exists()
      ? mapConfigDoc(cfgSnap.data())
      : INITIAL_LOYALTY_CONFIG;

    const rewards = rwdSnap.docs
      .map((d) => mapRewardDoc(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.pointsRequired - b.pointsRequired);

    const members = memSnap.docs
      .map((d) => mapMemberDoc(d.data()))
      .sort((a, b) => b.pointsBalance - a.pointsBalance || b.id - a.id);

    const redemptions = rdmSnap.docs
      .map((d) => mapRedemptionDoc(d.id, d.data()))
      .sort((a, b) => b.id - a.id);

    const transactions = txSnap.docs
      .map((d) => mapTransactionDoc(d.id, d.data()))
      .sort((a, b) => b.id - a.id);

    return { config, rewards, members, redemptions, transactions };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin_loyalty_overview');
  }
}

export async function adminSaveLoyaltyConfig(config: LoyaltyConfig): Promise<void> {
  const minSpend = Math.trunc(
    Math.min(100000, Math.max(100, Number(config.stampMinSpendPkr) || 3000)),
  );
  const reward1Count = Math.trunc(
    Math.min(50, Math.max(1, Number(config.stampReward1Count) || 5)),
  );
  const reward2Count = Math.trunc(
    Math.min(100, Math.max(reward1Count + 1, Number(config.stampReward2Count) || 10)),
  );
  const reward1Label =
    cleanStr(config.stampReward1Label, 140) || 'Free hair wash and blow-dry';
  const reward2Label =
    cleanStr(config.stampReward2Label, 140) || 'Free manicure or pedicure';

  try {
    await setDoc(doc(db, 'loyaltyConfig', 'main'), {
      id: 1,
      programmeName:
        cleanStr(config.programmeName, 120) || 'Irum Khan Digital Stamp Card',
      stampCardEnabled: config.stampCardEnabled !== false,
      stampMinSpendPkr: minSpend,
      stampReward1Count: reward1Count,
      stampReward1Label: reward1Label,
      stampReward2Count: reward2Count,
      stampReward2Label: reward2Label,
      pointsPerUnit: 1,
      spendUnitAmount: minSpend,
      welcomeBonusPoints: 0,
      birthdayBonusPoints: 0,
      referralBonusPoints: 0,
      refereeBonusPoints: 0,
      activeCampaignActive: Boolean(config.activeCampaignActive),
      activeCampaignTitle: cleanStr(config.activeCampaignTitle, 120),
      activeCampaignDescription: cleanStr(config.activeCampaignDescription, 400),
      activeCampaignBonusPoints: Math.trunc(
        Math.min(5000, Math.max(0, Number(config.activeCampaignBonusPoints) || 0)),
      ),
      tierSilverMin: 0,
      tierGoldMin: reward1Count,
      tierPlatinumMin: reward2Count,
      silverBenefits: `1 stamp for every paid visit of PKR ${minSpend.toLocaleString('en-PK')} or more`,
      goldBenefits: `${reward1Count} stamps: ${reward1Label}`,
      platinumBenefits: `${reward2Count} stamps: ${reward2Label}`,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'loyaltyConfig/main');
  }
}

export async function adminCreateLoyaltyReward(input: {
  title: string;
  category: string;
  description: string;
  pointsRequired: number;
  redemptionOptions: string;
  termsConditions: string;
  eligibility: string;
  imageUrl: string;
  bonusEligible: boolean;
  featured: boolean;
}): Promise<void> {
  const title = cleanStr(input.title, 120);
  const category = cleanStr(input.category, 80);
  const description = cleanStr(input.description, 600);
  const pointsRequired = Math.trunc(
    Math.min(100000, Math.max(10, Number(input.pointsRequired) || 100)),
  );
  const redemptionOptions =
    cleanStr(input.redemptionOptions, 300) || 'In-Salon Redemption';
  const termsConditions =
    cleanStr(input.termsConditions, 600) ||
    'Valid with advance salon appointment and verified IKRD code.';
  const eligibility =
    cleanStr(input.eligibility, 120) || 'All IK Rewards Members';
  const imageUrl =
    cleanStr(input.imageUrl, 500) ||
    '/src/assets/images/rewards_atelier_sanctuary_1797515427704.jpg';

  if (title.length < 2 || description.length < 2) {
    throw new Error('Reward title and description are required.');
  }

  const id = genNumericId();
  const docId = `rwd_${id}`;
  const nowTs = serverTimestamp();

  try {
    await setDoc(doc(db, 'loyaltyRewards', docId), {
      id: Math.trunc(id),
      title,
      category,
      description,
      pointsRequired,
      redemptionOptions,
      termsConditions,
      eligibility,
      imageUrl,
      bonusEligible: Boolean(input.bonusEligible),
      featured: Boolean(input.featured),
      active: true,
      sortOrder: 50,
      createdAt: nowTs,
      updatedAt: nowTs,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `loyaltyRewards/${docId}`);
  }
}

export async function adminUpdateLoyaltyReward(
  reward: LoyaltyReward,
  patch: Partial<LoyaltyReward>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'loyaltyRewards', reward.docId), {
      title: patch.title ? cleanStr(patch.title, 120) : reward.title,
      category: patch.category
        ? cleanStr(patch.category, 80)
        : reward.category,
      description: patch.description
        ? cleanStr(patch.description, 600)
        : reward.description,
      pointsRequired:
        patch.pointsRequired !== undefined
          ? Math.trunc(Math.min(100000, Math.max(10, Number(patch.pointsRequired))))
          : reward.pointsRequired,
      redemptionOptions: patch.redemptionOptions
        ? cleanStr(patch.redemptionOptions, 300)
        : reward.redemptionOptions,
      termsConditions: patch.termsConditions
        ? cleanStr(patch.termsConditions, 600)
        : reward.termsConditions,
      eligibility: patch.eligibility
        ? cleanStr(patch.eligibility, 120)
        : reward.eligibility,
      imageUrl: patch.imageUrl ? cleanStr(patch.imageUrl, 500) : reward.imageUrl,
      bonusEligible:
        patch.bonusEligible !== undefined
          ? Boolean(patch.bonusEligible)
          : reward.bonusEligible,
      featured:
        patch.featured !== undefined ? Boolean(patch.featured) : reward.featured,
      active: patch.active !== undefined ? Boolean(patch.active) : reward.active,
      sortOrder:
        patch.sortOrder !== undefined
          ? Math.trunc(Math.max(0, Number(patch.sortOrder)))
          : reward.sortOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `loyaltyRewards/${reward.docId}`,
    );
  }
}

export async function adminDeleteLoyaltyReward(rewardDocId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'loyaltyRewards', rewardDocId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `loyaltyRewards/${rewardDocId}`);
  }
}

export async function adminAwardOrAdjustMemberPoints(params: {
  member: LoyaltyMember;
  config: LoyaltyConfig;
  mode: 'visit_spend' | 'bonus' | 'adjustment';
  category: LoyaltyTransactionCategory;
  pointsDelta?: number;
  amountSpentPkr?: number;
  description: string;
  bookingRef?: string;
  markReferralCredited?: boolean;
}): Promise<{ pointsChanged: number; newBalance: number }> {
  const { member, config } = params;
  let delta = 0;

  if (params.mode === 'visit_spend') {
    const spent = Math.max(0, Math.round(params.amountSpentPkr || 0));
    delta = calculatePointsFromSpend(spent, config);
    if (delta <= 0) {
      throw new Error(
        `Spend amount must earn at least 1 point (minimum PKR ${Math.ceil(config.spendUnitAmount / config.pointsPerUnit)}).`,
      );
    }
  } else {
    delta = Math.trunc(Number(params.pointsDelta) || 0);
    if (delta === 0) {
      throw new Error('Points adjustment cannot be zero.');
    }
  }

  const nextBalance = Math.max(0, member.pointsBalance + delta);
  const actualDelta = nextBalance - member.pointsBalance;
  if (actualDelta === 0 && delta < 0) {
    throw new Error('Member balance is already 0.');
  }

  const nextEarned =
    delta > 0 ? member.lifetimeEarned + delta : member.lifetimeEarned;
  const nextVisits =
    params.mode === 'visit_spend' ? member.visitsCount + 1 : member.visitsCount;
  const nextTier = resolveMemberTier(nextEarned, config);
  const today = new Date().toISOString().slice(0, 10);

  const txType: LoyaltyTransactionType =
    params.mode === 'visit_spend'
      ? 'earn'
      : params.mode === 'bonus'
        ? 'bonus'
        : 'adjustment';

  const txNumericId = genNumericId();
  const txId = `tx_${txNumericId}`;
  const nowTs = serverTimestamp();

  const batch = writeBatch(db);
  batch.update(doc(db, 'loyaltyMembers', member.memberKey), {
    pointsBalance: nextBalance,
    lifetimeEarned: nextEarned,
    visitsCount: nextVisits,
    tier: nextTier,
    lastVisitDate:
      params.mode === 'visit_spend' ? today : member.lastVisitDate,
    referralCredited: params.markReferralCredited
      ? true
      : member.referralCredited,
    updatedAt: nowTs,
  });

  batch.set(doc(db, 'loyaltyMembers', member.memberKey, 'transactions', txId), {
    id: Math.trunc(txNumericId),
    memberKey: member.memberKey,
    rewardsId: member.rewardsId,
    type: txType,
    category: params.category,
    points: Math.trunc(delta > 0 ? delta : actualDelta),
    balanceAfter: nextBalance,
    amountSpentPkr:
      params.mode === 'visit_spend'
        ? Math.trunc(params.amountSpentPkr || 0)
        : null,
    description:
      cleanStr(params.description, 300) ||
      (params.mode === 'visit_spend'
        ? 'Salon visit purchase points earned'
        : 'Loyalty points update by salon staff'),
    bookingRef: cleanStr(params.bookingRef, 40) || null,
    rewardTitle: null,
    redemptionRef: null,
    createdAt: nowTs,
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `loyaltyMembers/${member.memberKey}`,
    );
  }

  return { pointsChanged: delta, newBalance: nextBalance };
}

export async function adminUpdateRedemptionStatus(params: {
  redemption: LoyaltyRedemption;
  member: LoyaltyMember;
  nextStatus: RedemptionStatus;
  staffNote?: string;
}): Promise<void> {
  const { redemption, member, nextStatus } = params;
  const staffNote = cleanStr(params.staffNote, 400) || null;
  const nowTs = serverTimestamp();

  const shouldRefund =
    (nextStatus === 'rejected' || nextStatus === 'cancelled') &&
    redemption.status !== 'rejected' &&
    redemption.status !== 'cancelled' &&
    redemption.status !== 'fulfilled';

  const batch = writeBatch(db);
  batch.update(
    doc(
      db,
      'loyaltyMembers',
      redemption.memberKey,
      'redemptions',
      redemption.docId,
    ),
    {
      status: nextStatus,
      staffNote,
      updatedAt: nowTs,
    },
  );

  if (shouldRefund) {
    const refundPts = Math.trunc(redemption.pointsCost);
    const nextBalance = Math.trunc(member.pointsBalance + refundPts);
    const nextRedeemed = Math.max(0, member.lifetimeRedeemed - refundPts);
    const txNumericId = genNumericId();
    const txId = `tx_${txNumericId}`;

    batch.update(doc(db, 'loyaltyMembers', member.memberKey), {
      pointsBalance: nextBalance,
      lifetimeRedeemed: nextRedeemed,
      updatedAt: nowTs,
    });

    batch.set(doc(db, 'loyaltyMembers', member.memberKey, 'transactions', txId), {
      id: Math.trunc(txNumericId),
      memberKey: member.memberKey,
      rewardsId: member.rewardsId,
      type: 'refund',
      category: 'redemption',
      points: refundPts,
      balanceAfter: nextBalance,
      amountSpentPkr: null,
      description: `Points refunded for ${nextStatus} redemption ${redemption.redemptionRef}`,
      bookingRef: null,
      rewardTitle: redemption.rewardTitle,
      redemptionRef: redemption.redemptionRef,
      createdAt: nowTs,
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `loyaltyMembers/${redemption.memberKey}/redemptions/${redemption.docId}`,
    );
  }
}

export async function adminCreateMemberFromPortal(params: {
  fullName: string;
  phone: string;
  email?: string;
  birthdayMonthDay?: string;
  initialBonusPoints?: number;
  config: LoyaltyConfig;
}): Promise<LoyaltyMember> {
  const fullName = cleanStr(params.fullName, 120);
  const phone = cleanStr(params.phone, 32);
  const phoneNormalized = normalizeMobileNumber(phone);
  if (fullName.length < 2 || !isValidMobileNumber(phone)) {
    throw new Error('Member full name and valid mobile number are required.');
  }

  const phoneHash = await computePhoneHash(phoneNormalized);
  const existingIdx = await getDoc(doc(db, 'loyaltyPhoneIndex', phoneHash));
  if (existingIdx.exists()) {
    throw new Error(
      `Mobile number already belongs to IK Rewards ID ${String(existingIdx.data().rewardsId)}.`,
    );
  }

  let rewardsId = generateRewardsId();
  let memberKey = await computeMemberKey(rewardsId);
  for (let i = 0; i < 4; i++) {
    const probe = await getDoc(doc(db, 'loyaltyMembers', memberKey));
    if (!probe.exists()) break;
    rewardsId = generateRewardsId();
    memberKey = await computeMemberKey(rewardsId);
  }

  const startingPts = Math.trunc(
    Math.max(
      0,
      params.initialBonusPoints ?? params.config.welcomeBonusPoints,
    ),
  );
  const tier = resolveMemberTier(startingPts, params.config);
  const numericId = genNumericId();
  const txNumericId = numericId + 1;
  const nowTs = serverTimestamp();

  const batch = writeBatch(db);
  batch.set(doc(db, 'loyaltyPhoneIndex', phoneHash), {
    memberKey,
    rewardsId,
    createdAt: nowTs,
  });

  batch.set(doc(db, 'loyaltyMembers', memberKey), {
    id: Math.trunc(numericId),
    memberKey,
    phoneHash,
    rewardsId,
    fullName,
    phone,
    phoneNormalized,
    email: cleanStr(params.email, 180).toLowerCase() || null,
    birthdayMonthDay: cleanStr(params.birthdayMonthDay, 10) || null,
    pointsBalance: startingPts,
    lifetimeEarned: startingPts,
    lifetimeRedeemed: 0,
    visitsCount: 0,
    tier,
    status: 'active',
    referralCode: rewardsId,
    referredBy: null,
    referralCredited: false,
    lastVisitDate: null,
    notes: null,
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  if (startingPts > 0) {
    batch.set(
      doc(db, 'loyaltyMembers', memberKey, 'transactions', `tx_${txNumericId}`),
      {
        id: Math.trunc(txNumericId),
        memberKey,
        rewardsId,
        type: 'earn',
        category: 'welcome',
        points: startingPts,
        balanceAfter: startingPts,
        amountSpentPkr: null,
        description: 'Enrolled by salon reception · Welcome bonus credited',
        bookingRef: null,
        rewardTitle: null,
        redemptionRef: null,
        createdAt: nowTs,
      },
    );
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `loyaltyMembers/${memberKey}`);
  }

  const snap = await getDoc(doc(db, 'loyaltyMembers', memberKey));
  return mapMemberDoc(snap.data() || {});
}

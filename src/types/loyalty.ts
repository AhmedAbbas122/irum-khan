export type LoyaltyTier = 'Silver' | 'Gold' | 'Platinum';

export type LoyaltyTransactionType =
  | 'earn'
  | 'bonus'
  | 'redeem'
  | 'refund'
  | 'adjustment';

export type LoyaltyTransactionCategory =
  | 'visit'
  | 'welcome'
  | 'birthday'
  | 'referral'
  | 'campaign'
  | 'service_bonus'
  | 'redemption'
  | 'admin_adjustment';

export type RedemptionStatus =
  | 'pending'
  | 'approved'
  | 'fulfilled'
  | 'rejected'
  | 'cancelled';

export interface LoyaltyConfig {
  id: number;
  programmeName: string;
  stampCardEnabled?: boolean;
  stampMinSpendPkr?: number;
  stampReward1Count?: number;
  stampReward1Label?: string;
  stampReward2Count?: number;
  stampReward2Label?: string;
  pointsPerUnit: number;
  spendUnitAmount: number;
  welcomeBonusPoints: number;
  birthdayBonusPoints: number;
  referralBonusPoints: number;
  refereeBonusPoints: number;
  activeCampaignActive: boolean;
  activeCampaignTitle: string;
  activeCampaignDescription: string;
  activeCampaignBonusPoints: number;
  tierSilverMin: number;
  tierGoldMin: number;
  tierPlatinumMin: number;
  silverBenefits: string;
  goldBenefits: string;
  platinumBenefits: string;
  updatedAt?: string;
}

export interface LoyaltyReward {
  id: number;
  docId: string;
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
  active: boolean;
  sortOrder: number;
  fromFirestore?: boolean;
}

export interface LoyaltyMember {
  id: number;
  memberKey: string;
  phoneHash: string;
  rewardsId: string;
  fullName: string;
  phone: string;
  phoneNormalized: string;
  email: string | null;
  birthdayMonthDay: string | null;
  pointsBalance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  visitsCount: number;
  tier: LoyaltyTier;
  status: 'active' | 'suspended';
  referralCode: string;
  referredBy: string | null;
  referralCredited: boolean;
  lastVisitDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyTransaction {
  id: number;
  docId: string;
  memberKey: string;
  rewardsId: string;
  type: LoyaltyTransactionType;
  category: LoyaltyTransactionCategory;
  points: number;
  balanceAfter: number;
  amountSpentPkr: number | null;
  description: string;
  bookingRef: string | null;
  rewardTitle: string | null;
  redemptionRef: string | null;
  createdAt: string;
}

export interface LoyaltyRedemption {
  id: number;
  docId: string;
  memberKey: string;
  rewardsId: string;
  redemptionRef: string;
  rewardDocId: string;
  rewardId: number;
  rewardTitle: string;
  rewardCategory: string;
  pointsCost: number;
  selectedOption: string;
  preferredDate: string | null;
  notes: string | null;
  staffNote: string | null;
  status: RedemptionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LoyaltyMemberSnapshot {
  member: LoyaltyMember;
  transactions: LoyaltyTransaction[];
  redemptions: LoyaltyRedemption[];
}

export interface LoyaltyPublicData {
  config: LoyaltyConfig;
  rewards: LoyaltyReward[];
  catalogSeeded: boolean;
}

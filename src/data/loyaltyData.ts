import type { LoyaltyConfig, LoyaltyReward } from '../types/loyalty';

export const LOYALTY_REWARD_CATEGORIES: string[] = [
  'Hair Wash & Blow-Dry',
  'Manicure & Pedicure',
  'Hair Treatments',
  'Facial Treatments',
  'Selected Salon Services',
];

export const INITIAL_LOYALTY_CONFIG: LoyaltyConfig = {
  id: 1,
  programmeName: 'Irum Khan Digital Stamp Card',
  stampCardEnabled: true,
  stampMinSpendPkr: 3000,
  stampReward1Count: 5,
  stampReward1Label: 'Free hair wash and blow-dry',
  stampReward2Count: 10,
  stampReward2Label: 'Free manicure or pedicure',
  // Legacy numeric fields retained for Firestore schema compatibility
  pointsPerUnit: 1,
  spendUnitAmount: 3000,
  welcomeBonusPoints: 0,
  birthdayBonusPoints: 0,
  referralBonusPoints: 0,
  refereeBonusPoints: 0,
  activeCampaignActive: false,
  activeCampaignTitle: '',
  activeCampaignDescription: '',
  activeCampaignBonusPoints: 0,
  tierSilverMin: 0,
  tierGoldMin: 5,
  tierPlatinumMin: 10,
  silverBenefits: '1 stamp for every paid visit of PKR 3,000 or more',
  goldBenefits: '5 stamps: free hair wash and blow-dry',
  platinumBenefits: '10 stamps: free manicure or pedicure',
};

export const INITIAL_LOYALTY_REWARDS: LoyaltyReward[] = [
  {
    id: 101,
    docId: 'rwd_stamp_5',
    title: 'Free Hair Wash & Blow-Dry',
    category: 'Hair Wash & Blow-Dry',
    description:
      'Collect 5 stamps on your digital stamp card and enjoy a complimentary hair wash and blow-dry at our G-10 or F-6 branch.',
    pointsRequired: 5,
    redemptionOptions: 'Valid at G-10 or F-6 branch',
    termsConditions:
      'Earned after 5 paid visits of PKR 3,000 or more. Please book ahead or ask our reception team to check your stamp card.',
    eligibility: '5 Stamps',
    imageUrl: '/src/assets/images/service_hair_atelier_1796500249883.jpg',
    bonusEligible: false,
    featured: true,
    active: true,
    sortOrder: 1,
  },
  {
    id: 102,
    docId: 'rwd_stamp_10',
    title: 'Free Manicure or Pedicure',
    category: 'Manicure & Pedicure',
    description:
      'Collect 10 stamps on your digital stamp card and receive a complimentary classic manicure or pedicure at our G-10 or F-6 branch.',
    pointsRequired: 10,
    redemptionOptions: 'Classic Manicure · Classic Pedicure',
    termsConditions:
      'Earned after 10 paid visits of PKR 3,000 or more. Valid for classic manicure or pedicure; ask our reception team to confirm your stamps.',
    eligibility: '10 Stamps',
    imageUrl: '/src/assets/images/rewards_nail_spa_ritual_1797515427273.jpg',
    bonusEligible: false,
    featured: true,
    active: true,
    sortOrder: 2,
  },
];

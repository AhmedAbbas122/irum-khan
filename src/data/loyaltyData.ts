import type { LoyaltyConfig, LoyaltyReward } from '../types/loyalty';

export const LOYALTY_REWARD_CATEGORIES: string[] = [
  'Complimentary Hair Treatments',
  'Hair Wash & Styling',
  'Manicure & Pedicure',
  'Facial Treatments',
  'Selected Beauty Services',
  'Complimentary Add-On Treatments',
  'Special Occasion Packages',
  'Exclusive Member-Only Experiences',
];

export const INITIAL_LOYALTY_CONFIG: LoyaltyConfig = {
  id: 1,
  programmeName: 'Irum Khan Rewards',
  pointsPerUnit: 10,
  spendUnitAmount: 1000,
  welcomeBonusPoints: 150,
  birthdayBonusPoints: 300,
  referralBonusPoints: 250,
  refereeBonusPoints: 150,
  activeCampaignActive: true,
  activeCampaignTitle: 'Seasonal Atelier Double-Care Bonus',
  activeCampaignDescription:
    'Earn bonus points on Signature Bridal consultations, Balayage dimension sessions, and Aquapure skin rituals.',
  activeCampaignBonusPoints: 200,
  tierSilverMin: 0,
  tierGoldMin: 1500,
  tierPlatinumMin: 4000,
  silverBenefits:
    'Earn 10 pts per PKR 1,000 · Welcome & birthday bonus points · Member-only seasonal campaigns',
  goldBenefits:
    'Priority weekday & weekend slot access · Complimentary ritual add-ons · Enhanced birthday gift points',
  platinumBenefits:
    'Private VIP suite priority · Dedicated concierge styling · Invitation-only seasonal masterclasses & packages',
};

export const INITIAL_LOYALTY_REWARDS: LoyaltyReward[] = [
  {
    id: 101,
    docId: 'rwd_101',
    title: 'Signature Hair Wash & Silk Blowout',
    category: 'Hair Wash & Styling',
    description:
      'A clarifying botanical cleanse paired with nourishing heat-shield elixir and our signature round-brush silk blowout.',
    pointsRequired: 450,
    redemptionOptions:
      'Standalone Appointment · Pair with Cut or Colour Visit',
    termsConditions:
      'Valid Monday to Friday between 11:00 AM and 5:00 PM. Prior appointment required at least 24 hours in advance.',
    eligibility: 'All IK Rewards Members',
    imageUrl: '/src/assets/images/service_hair_atelier_1796500249883.jpg',
    bonusEligible: true,
    featured: true,
    active: true,
    sortOrder: 1,
  },
  {
    id: 102,
    docId: 'rwd_102',
    title: 'Deep Molecular Hair Bonding Treatment',
    category: 'Complimentary Hair Treatments',
    description:
      'Intensive bond-repair mask infused with amino lipids and steam sealing to restore softness, elasticity, and luminosity.',
    pointsRequired: 700,
    redemptionOptions:
      'In-Salon Spa Chair Ritual · Upgrade During Colour Session',
    termsConditions:
      'Non-transferable and valid for a single treatment session. Extra length surcharges do not apply for standard shoulder-to-mid length.',
    eligibility: 'All IK Rewards Members',
    imageUrl: '/src/assets/images/service_hair_atelier_1796500249883.jpg',
    bonusEligible: true,
    featured: true,
    active: true,
    sortOrder: 2,
  },
  {
    id: 103,
    docId: 'rwd_103',
    title: 'Rose Petal Botanical Spa Manicure',
    category: 'Manicure & Pedicure',
    description:
      'Gentle rose-water soak, detailed cuticle refinement, botanical oil hand massage, and classic glossy lacquer finish.',
    pointsRequired: 550,
    redemptionOptions:
      'Classic Polish Finish · Buff & Natural Botanical Shine',
    termsConditions:
      'Excludes acrylic removal or intricate nail extensions. Present your IKRD verification code at reception upon arrival.',
    eligibility: 'All IK Rewards Members',
    imageUrl: '/src/assets/images/rewards_nail_spa_ritual_1797515427273.jpg',
    bonusEligible: true,
    featured: true,
    active: true,
    sortOrder: 3,
  },
  {
    id: 104,
    docId: 'rwd_104',
    title: 'Deluxe Spa Manicure & Pedicure Duo',
    category: 'Manicure & Pedicure',
    description:
      'Complete hand and foot renewal ritual featuring mineral salt exfoliation, hydrating warm-towel wrap, and mirror finish.',
    pointsRequired: 950,
    redemptionOptions:
      'Full Hands & Feet Ritual · Express Gel Polish Upgrade Option',
    termsConditions:
      'Subject to spa chair availability. May not be combined with other promotional discounts on the same visit.',
    eligibility: 'All IK Rewards Members',
    imageUrl: '/src/assets/images/rewards_nail_spa_ritual_1797515427273.jpg',
    bonusEligible: false,
    featured: false,
    active: true,
    sortOrder: 4,
  },
  {
    id: 105,
    docId: 'rwd_105',
    title: 'Aquapure Express Hydration Facial',
    category: 'Facial Treatments',
    description:
      'Quiet-suite hydra-dermabrasion polish, pore oxygenation, and calming hyaluronic barrier serum for fresh glass-skin radiance.',
    pointsRequired: 1200,
    redemptionOptions:
      'Private Spa Suite Session · Pre-Event Complexion Prep',
    termsConditions:
      'Includes skin consultation prior to treatment. Suitable for sensitive complexions; 48-hour advance booking advised.',
    eligibility: 'All IK Rewards Members',
    imageUrl: '/src/assets/images/service_skin_spa_1796500251216.jpg',
    bonusEligible: true,
    featured: true,
    active: true,
    sortOrder: 5,
  },
  {
    id: 106,
    docId: 'rwd_106',
    title: 'Architectural Brow Sculpt & Lash Lift',
    category: 'Selected Beauty Services',
    description:
      'Precision brow mapping, gentle shaping, conditioning tint, and natural keratin lash curl to frame your features effortlessly.',
    pointsRequired: 600,
    redemptionOptions:
      'Brow Sculpt + Tint · Full Lash Lift & Nourishing Finish',
    termsConditions:
      'Valid across all days with confirmed booking slot. One redemption per member per calendar month.',
    eligibility: 'All IK Rewards Members',
    imageUrl: '/src/assets/images/service_makeup_atelier_1796500250051.jpg',
    bonusEligible: false,
    featured: false,
    active: true,
    sortOrder: 6,
  },
  {
    id: 107,
    docId: 'rwd_107',
    title: 'Complimentary Collagen Eye & Lip Mask Add-On',
    category: 'Complimentary Add-On Treatments',
    description:
      'Soothing peptide hydrogel under-eye patches and botanical lip mask applied seamlessly during your hair or manicure appointment.',
    pointsRequired: 250,
    redemptionOptions:
      'Add-On During Hair Wash · Add-On During Manicure/Facial',
    termsConditions:
      'Redeemable alongside any scheduled salon or spa service on the same visit.',
    eligibility: 'All IK Rewards Members',
    imageUrl: '/src/assets/images/service_skin_spa_1796500251216.jpg',
    bonusEligible: false,
    featured: false,
    active: true,
    sortOrder: 7,
  },
  {
    id: 108,
    docId: 'rwd_108',
    title: 'Occasion Styling & Luminous Touch-Up Suite',
    category: 'Special Occasion Packages',
    description:
      'Celebratory occasion hairstyling, bespoke glow skin prep, and curated lip & cheek finishing for formal dinners and receptions.',
    pointsRequired: 1850,
    redemptionOptions:
      'Evening Reception Prep · Engagement Guest Styling',
    termsConditions:
      'Requires verified reservation at least 72 hours ahead. Does not include heavy bridal draping or fresh floral adornment.',
    eligibility: 'Gold & Platinum Members (or 1,850+ pts)',
    imageUrl: '/src/assets/images/service_bridal_artistry_1796500249513.jpg',
    bonusEligible: true,
    featured: false,
    active: true,
    sortOrder: 8,
  },
  {
    id: 109,
    docId: 'rwd_109',
    title: 'Private Bridal Sanctuary Preview & Skin Ritual',
    category: 'Exclusive Member-Only Experiences',
    description:
      'An invitation-style one-on-one atelier session in our private suite combining complexion radiance analysis, hair texture trial, and jasmine tea hospitality.',
    pointsRequired: 2600,
    redemptionOptions:
      'Private VIP Vanity Suite · Senior Atelier Director Consultation',
    termsConditions:
      'Exclusive to IK Rewards members with verified IKRD reference. Scheduled on private concierge calendar.',
    eligibility: 'Platinum & High-Balance Members',
    imageUrl: '/src/assets/images/rewards_atelier_sanctuary_1797515427704.jpg',
    bonusEligible: false,
    featured: true,
    active: true,
    sortOrder: 9,
  },
];

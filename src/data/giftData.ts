import type { SalonService } from '../types';
import type { GiftCategoryType, GiftOccasion, GiftPackage } from '../types/gifts';
import {
  resolveApprovedServicePrice,
  resolveIndicativeServicePrice,
} from '../lib/booking-pricing';
import { generateOrderReference } from '../lib/payments/order';

export const GIFT_OCCASIONS: GiftOccasion[] = [
  'Birthday',
  'Anniversary',
  "Mother's Day",
  'Celebration',
  'Thank You',
  'Just Because',
  'Other',
];

export const FIXED_VOUCHER_AMOUNTS: number[] = [
  5000,
  10000,
  15000,
  25000,
  50000,
];

export function resolveGiftServicePrice(
  service: SalonService,
  showPrices = false,
): {
  amount: number;
  isDemoPrice: boolean;
  isApproved: boolean;
  isFree: boolean;
  display: string;
  displayLabel: string;
} {
  const approved = resolveApprovedServicePrice(service, showPrices);
  const compat = resolveIndicativeServicePrice(service, showPrices);
  return {
    amount: compat.amount,
    isDemoPrice: false,
    isApproved: approved.isApproved,
    isFree: approved.isFree,
    display: approved.label,
    displayLabel: approved.label,
  };
}

export const PROPOSED_GIFT_PACKAGES: GiftPackage[] = [
  {
    id: 'pkg-refresh-day',
    name: 'Full Salon Refresh',
    subtitle: 'Skin, Hair & Nails',
    description:
      'A relaxing half-day visit combining a hydrating facial, a haircut and blow-dry, and a classic manicure and pedicure.',
    includedServices: [
      'Aquapure Hydrating Facial',
      'Haircut & Blow-Dry',
      'Classic Manicure & Pedicure',
    ],
    priceAmount: 0,
    imageUrl: '/src/assets/images/service_skin_spa_1796500251216.jpg',
    isProposedDemo: false,
  },
  {
    id: 'pkg-evening-ready',
    name: 'Evening Makeup & Hair',
    subtitle: 'Party & Occasion',
    description:
      'Ideal for engagements, dinners, and family events—pairing long-wear makeup with styled hair and brow grooming.',
    includedServices: [
      'Party & Event Makeup',
      'Blow-Dry & Event Hairstyling',
      'Brow Grooming & Lashes',
    ],
    priceAmount: 0,
    imageUrl: '/src/assets/images/service_makeup_atelier_1796500250051.jpg',
    isProposedDemo: false,
  },
  {
    id: 'pkg-hair-care',
    name: 'Hair Repair & Blow-Dry',
    subtitle: 'Hair Care',
    description:
      'Helps restore shine, softness, and healthy movement with deep conditioning, a tidy trim, and a smooth blow-dry.',
    includedServices: [
      'Deep Conditioning & Repair Treatment',
      'Trim & Shaping',
      'Smooth Blow-Dry',
    ],
    priceAmount: 0,
    imageUrl: '/src/assets/images/service_hair_atelier_1796500249883.jpg',
    isProposedDemo: false,
  },
  {
    id: 'pkg-pre-bridal',
    name: 'Pre-Bridal Care Gift',
    subtitle: 'Pre-Wedding Prep',
    description:
      'A thoughtful gift before wedding celebrations, combining gentle facial care, hair nourishment, and a classic manicure.',
    includedServices: [
      'Glow Facial',
      'Hair Conditioning Treatment',
      'Manicure & Hand Care',
    ],
    priceAmount: 0,
    imageUrl: '/src/assets/images/service_bridal_artistry_1796500249513.jpg',
    isProposedDemo: false,
  },
];

export const PACKAGE_SERVICE_SLUGS: Record<
  string,
  { slugs: string[]; durationMinutes: number }
> = {
  'pkg-refresh-day': {
    slugs: [
      'aquapure-dermapen-skin-spa',
      'precision-haircut-styling',
      'manicure-pedicure-spa',
    ],
    durationMinutes: 180,
  },
  'pkg-evening-ready': {
    slugs: [
      'formal-party-makeup',
      'signature-blowout-styling',
      'eyelash-extensions-brow-artistry',
    ],
    durationMinutes: 180,
  },
  'pkg-hair-care': {
    slugs: [
      'hair-bonding-extensions',
      'precision-haircut-styling',
      'signature-blowout-styling',
    ],
    durationMinutes: 150,
  },
  'pkg-pre-bridal': {
    slugs: [
      'custom-restorative-facial',
      'hair-bonding-extensions',
      'manicure-pedicure-spa',
    ],
    durationMinutes: 180,
  },
};

export function formatPkr(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function generateDemoVoucherCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  for (let i = 0; i < 6; i++) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `IKS-${part}`;
}

export function generateDemoOrderRef(
  category: GiftCategoryType = 'voucher',
): string {
  return generateOrderReference(
    category === 'package' ? 'package' : 'gift_voucher',
  );
}

import type { SalonService } from '../types';
import type { GiftCategoryType, GiftOccasion, GiftPackage } from '../types/gifts';
import {
  DEMO_SERVICE_PRICES_BY_SLUG,
  resolveIndicativeServicePrice,
} from '../lib/booking-pricing';
import { generateOrderReference } from '../lib/payments/order';

export { DEMO_SERVICE_PRICES_BY_SLUG };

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

export function resolveGiftServicePrice(service: SalonService): {
  amount: number;
  isDemoPrice: boolean;
} {
  return resolveIndicativeServicePrice(service);
}

export const PROPOSED_GIFT_PACKAGES: GiftPackage[] = [
  {
    id: 'pkg-sanctuary-ritual',
    name: 'The Signature Sanctuary Ritual',
    subtitle: 'Proposed Package · Skin, Hair & Hands',
    description:
      'An unhurried half-day escape combining gentle Aquapure facial renewal, an architectural blowout, and classic nail care.',
    includedServices: [
      'Aquapure Hydrating Facial Ritual',
      'Precision Haircut & Signature Blowout',
      'Classic Manicure & Pedicure Finish',
    ],
    priceAmount: 24500,
    imageUrl: '/src/assets/images/service_skin_spa_1796500251216.jpg',
    isProposedDemo: true,
  },
  {
    id: 'pkg-evening-glamour',
    name: 'Evening Glamour & Couture Hair',
    subtitle: 'Proposed Package · Occasion Ready',
    description:
      'Tailored for engagements, formal dinners, and milestone evenings—pairing luminous complexion artistry with sculpted hairstyling.',
    includedServices: [
      'Formal & Party Makeup Artistry',
      'Signature Blowout & Occasion Styling',
      'Brow Grooming & Lash Finish',
    ],
    priceAmount: 22000,
    imageUrl: '/src/assets/images/service_makeup_atelier_1796500250051.jpg',
    isProposedDemo: true,
  },
  {
    id: 'pkg-hair-atelier-revival',
    name: 'Dimensional Gloss & Hair Revival',
    subtitle: 'Proposed Package · Hair Atelier',
    description:
      'Designed to restore silkiness, shine, and balanced movement through deep molecular bonding and bespoke styling.',
    includedServices: [
      'Hair Bonding & Conditioning Therapy',
      'Precision Trim & Shape Refinement',
      'Signature Silk Blowout',
    ],
    priceAmount: 18500,
    imageUrl: '/src/assets/images/service_hair_atelier_1796500249883.jpg',
    isProposedDemo: true,
  },
  {
    id: 'pkg-bridal-pre-celebration',
    name: 'The Bridal Pre-Celebration Suite',
    subtitle: 'Proposed Package · Pre-Bridal Care',
    description:
      'A curated preparation gift for the bride-to-be ahead of wedding festivities, uniting skin radiance and celebratory hair prep.',
    includedServices: [
      'Pre-Bridal Skin & Glow Facial',
      'Hair Nourishment & Gloss Treatment',
      'Luxury Manicure & Hand Care',
    ],
    priceAmount: 32000,
    imageUrl: '/src/assets/images/service_bridal_artistry_1796500249513.jpg',
    isProposedDemo: true,
  },
];

export const PACKAGE_SERVICE_SLUGS: Record<
  string,
  { slugs: string[]; durationMinutes: number }
> = {
  'pkg-sanctuary-ritual': {
    slugs: [
      'aquapure-dermapen-skin-spa',
      'precision-haircut-styling',
      'manicure-pedicure-spa',
    ],
    durationMinutes: 180,
  },
  'pkg-evening-glamour': {
    slugs: [
      'formal-party-makeup',
      'signature-blowout-styling',
      'eyelash-extensions-brow-artistry',
    ],
    durationMinutes: 180,
  },
  'pkg-hair-atelier-revival': {
    slugs: [
      'hair-bonding-extensions',
      'precision-haircut-styling',
      'signature-blowout-styling',
    ],
    durationMinutes: 150,
  },
  'pkg-bridal-pre-celebration': {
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
  return `DEMO-IKS-${part}`;
}

export function generateDemoOrderRef(
  category: GiftCategoryType = 'voucher',
): string {
  return generateOrderReference(
    category === 'package' ? 'package' : 'gift_voucher',
  );
}

export const DEMO_SERVICE_PRICES_BY_SLUG: Record<string, number> = {
  'bridal-makeup-artistry': 65000,
  'engagement-nikah-makeup': 38000,
  'formal-party-makeup': 18000,
  'precision-haircut-styling': 6500,
  'signature-blowout-styling': 4500,
  'hair-colouring-correction': 22000,
  'balayage-dimensional-highlights': 28000,
  'hair-bonding-extensions': 15000,
  'aquapure-dermapen-skin-spa': 14000,
  'custom-restorative-facial': 11500,
  'waxing-body-care': 5500,
  'manicure-pedicure-spa': 7500,
  'nails-lashes-brow-grooming': 8500,
  'eyelash-extensions-brow-artistry': 9000,
  'pivot-point-academy-consultation': 3500,
};

export function resolveIndicativeServicePrice(service: {
  slug: string;
  priceAmount: number | null;
}): {
  amount: number;
  isDemoPrice: boolean;
} {
  if (service.priceAmount !== null && service.priceAmount > 0) {
    return { amount: service.priceAmount, isDemoPrice: false };
  }
  const fallback = DEMO_SERVICE_PRICES_BY_SLUG[service.slug] ?? 9500;
  return { amount: fallback, isDemoPrice: true };
}

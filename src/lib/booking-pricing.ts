export const FREE_CONSULTATION_SLUGS = new Set<string>([
  'pivot-point-academy-consultation',
]);

export interface ServicePriceInfo {
  isFree: boolean;
  isApproved: boolean;
  amount: number | null;
  label: string;
}

/**
 * Single source of truth for service pricing across Services, Service Detail,
 * Home, Gifts, and Booking pages. Never invents prices.
 */
export function resolveApprovedServicePrice(
  service: {
    slug: string;
    priceAmount: number | null;
    priceDisplay?: string | null;
  },
  showPrices: boolean,
): ServicePriceInfo {
  if (FREE_CONSULTATION_SLUGS.has(service.slug)) {
    return {
      isFree: true,
      isApproved: true,
      amount: 0,
      label: 'Free',
    };
  }

  if (!showPrices) {
    return {
      isFree: false,
      isApproved: false,
      amount: null,
      label: 'Price on consultation',
    };
  }

  if (service.priceDisplay && service.priceDisplay.trim().length > 0) {
    const cleanNum =
      typeof service.priceAmount === 'number' && service.priceAmount >= 0
        ? service.priceAmount
        : null;
    return {
      isFree: cleanNum === 0,
      isApproved: true,
      amount: cleanNum,
      label: service.priceDisplay.trim(),
    };
  }

  if (
    typeof service.priceAmount === 'number' &&
    Number.isFinite(service.priceAmount) &&
    service.priceAmount > 0
  ) {
    return {
      isFree: false,
      isApproved: true,
      amount: Math.trunc(service.priceAmount),
      label: `PKR ${Math.trunc(service.priceAmount).toLocaleString('en-PK')}`,
    };
  }

  return {
    isFree: false,
    isApproved: false,
    amount: null,
    label: 'Price on consultation',
  };
}

/**
 * Backwards-compatible wrapper used by booking & gift helpers.
 */
export function resolveIndicativeServicePrice(
  service: {
    slug: string;
    priceAmount: number | null;
    priceDisplay?: string | null;
  },
  showPrices = true,
): {
  amount: number;
  isDemoPrice: boolean;
  isApproved: boolean;
  isFree: boolean;
  label: string;
} {
  const info = resolveApprovedServicePrice(service, showPrices);
  return {
    amount: info.amount ?? 0,
    isDemoPrice: false,
    isApproved: info.isApproved,
    isFree: info.isFree,
    label: info.label,
  };
}

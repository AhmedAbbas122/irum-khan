import type {
  BackendReadyOrderPayload,
  PaymentBreakdown,
  PaymentCustomerDetails,
  PaymentFlow,
  PaymentLineItem,
  PaymentLineItemInput,
  PaymentOrder,
  PaymentOrderType,
  PaymentProviderId,
  PaymentStatus,
} from '../../types/payment';

const ORDER_REF_PREFIX: Record<PaymentOrderType, string> = {
  appointment: 'IK-APT',
  gift_voucher: 'IK-GFT',
  package: 'IK-PKG',
};

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function formatPkrAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `PKR ${safe.toLocaleString('en-PK')}`;
}

export function getFlowForProvider(providerId: PaymentProviderId): PaymentFlow {
  return providerId === 'cash_salon' ? 'cash_at_salon' : 'online';
}

export function generateOrderReference(
  orderType: PaymentOrderType,
  existingRefs?: ReadonlySet<string>,
  now: Date = new Date(),
): string {
  const prefix = ORDER_REF_PREFIX[orderType];
  const datePart = now.toISOString().slice(2, 10).replace(/-/g, '');

  for (let attempt = 0; attempt < 24; attempt++) {
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += REF_ALPHABET[Math.floor(Math.random() * REF_ALPHABET.length)];
    }
    const candidate = `${prefix}-${datePart}-${suffix}`;
    if (!existingRefs || !existingRefs.has(candidate)) {
      return candidate;
    }
  }

  const fallbackEntropy = Date.now().toString(36).toUpperCase().slice(-6);
  return `${prefix}-${datePart}-${fallbackEntropy}`;
}

export function calculatePaymentBreakdown(
  items: PaymentLineItemInput[],
  options?: { discountPkr?: number; taxPkr?: number },
): PaymentBreakdown {
  const lineItems: PaymentLineItem[] = items.map((item) => {
    const quantity =
      typeof item.quantity === 'number' && Number.isFinite(item.quantity)
        ? Math.max(1, Math.round(item.quantity))
        : 1;
    const unitAmountPkr = Number.isFinite(item.unitAmountPkr)
      ? Math.max(0, Math.round(item.unitAmountPkr))
      : 0;
    return {
      id: item.id,
      name: item.name,
      category: item.category || 'Salon Service',
      quantity,
      unitAmountPkr,
      lineTotalPkr: unitAmountPkr * quantity,
      isEstimatedPricing: Boolean(item.isEstimatedPricing),
      ...(typeof item.durationMinutes === 'number'
        ? { durationMinutes: Math.max(0, Math.round(item.durationMinutes)) }
        : {}),
    };
  });

  const subtotalPkr = lineItems.reduce(
    (sum, item) => sum + item.lineTotalPkr,
    0,
  );
  const rawDiscount = options?.discountPkr ?? 0;
  const rawTax = options?.taxPkr ?? 0;
  const discountPkr = Number.isFinite(rawDiscount)
    ? Math.min(subtotalPkr, Math.max(0, Math.round(rawDiscount)))
    : 0;
  const taxPkr = Number.isFinite(rawTax)
    ? Math.max(0, Math.round(rawTax))
    : 0;
  const totalAmountPkr = Math.max(0, subtotalPkr - discountPkr + taxPkr);
  const hasEstimatedPricing = lineItems.some((item) => item.isEstimatedPricing);

  return {
    currency: 'PKR',
    lineItems,
    subtotalPkr,
    discountPkr,
    taxPkr,
    totalAmountPkr,
    hasEstimatedPricing,
  };
}

export function canTransitionPaymentStatus(
  from: PaymentStatus,
  to: PaymentStatus,
  flow: PaymentFlow,
): boolean {
  if (from === to) return true;

  if (flow === 'cash_at_salon') {
    const allowedCash: Record<PaymentStatus, PaymentStatus[]> = {
      Pending: ['Awaiting Cash Payment', 'Failed'],
      'Awaiting Cash Payment': ['Paid', 'Failed'],
      Paid: ['Refunded'],
      Failed: ['Pending', 'Awaiting Cash Payment'],
      Refunded: [],
    };
    return allowedCash[from].includes(to);
  }

  const allowedOnline: Record<PaymentStatus, PaymentStatus[]> = {
    Pending: ['Paid', 'Failed'],
    Failed: ['Pending', 'Paid'],
    Paid: ['Refunded'],
    'Awaiting Cash Payment': ['Pending', 'Paid', 'Failed'],
    Refunded: [],
  };
  return allowedOnline[from].includes(to);
}

export function transitionPaymentOrder(
  order: PaymentOrder,
  nextStatus: PaymentStatus,
  note: string,
  now: Date = new Date(),
): PaymentOrder {
  if (!canTransitionPaymentStatus(order.status, nextStatus, order.flow)) {
    throw new Error(
      `Invalid payment status transition from "${order.status}" to "${nextStatus}" for flow "${order.flow}".`,
    );
  }

  const timestampIso = now.toISOString();
  return {
    ...order,
    status: nextStatus,
    updatedAtIso: timestampIso,
    statusHistory: [
      ...order.statusHistory,
      {
        status: nextStatus,
        timestampIso,
        note,
        isDemonstration: true,
      },
    ],
  };
}

export function createPaymentOrder(params: {
  orderType: PaymentOrderType;
  providerId: PaymentProviderId;
  flow?: PaymentFlow;
  items: PaymentLineItemInput[];
  customer: PaymentCustomerDetails;
  linkedEntityRef?: string;
  discountPkr?: number;
  taxPkr?: number;
  initialStatus?: PaymentStatus;
  metadata?: Record<string, string | number | boolean>;
  existingRefs?: ReadonlySet<string>;
  now?: Date;
}): PaymentOrder {
  const now = params.now ?? new Date();
  const expectedFlow = getFlowForProvider(params.providerId);
  const flow = params.flow ?? expectedFlow;
  if (flow !== expectedFlow) {
    throw new Error(
      `Provider "${params.providerId}" cannot be used with "${flow}" checkout flow.`,
    );
  }

  const breakdown = calculatePaymentBreakdown(params.items, {
    discountPkr: params.discountPkr,
    taxPkr: params.taxPkr,
  });
  const defaultStatus: PaymentStatus =
    flow === 'cash_at_salon' ? 'Awaiting Cash Payment' : 'Pending';
  const status = params.initialStatus ?? defaultStatus;
  const createdAtIso = now.toISOString();

  return {
    orderRef: generateOrderReference(params.orderType, params.existingRefs, now),
    orderType: params.orderType,
    ...(params.linkedEntityRef ? { linkedEntityRef: params.linkedEntityRef } : {}),
    flow,
    providerId: params.providerId,
    status,
    isDemonstration: true,
    customer: {
      fullName: params.customer.fullName.trim(),
      phone: params.customer.phone.trim(),
      email: params.customer.email.trim(),
    },
    breakdown,
    ...(params.metadata ? { metadata: params.metadata } : {}),
    createdAtIso,
    updatedAtIso: createdAtIso,
    statusHistory: [
      {
        status,
        timestampIso: createdAtIso,
        note:
          flow === 'cash_at_salon'
            ? 'Demonstration cash order prepared; payable in person at Irum Khan Salon.'
            : 'Demonstration checkout order initialized in Pending state.',
        isDemonstration: true,
      },
    ],
  };
}

export function sanitizePaymentPayloadForFutureApi(
  order: PaymentOrder,
): BackendReadyOrderPayload {
  return {
    orderRef: order.orderRef,
    orderType: order.orderType,
    ...(order.linkedEntityRef ? { linkedEntityRef: order.linkedEntityRef } : {}),
    flow: order.flow,
    providerId: order.providerId,
    currency: order.breakdown.currency,
    subtotalPkr: order.breakdown.subtotalPkr,
    discountPkr: order.breakdown.discountPkr,
    taxPkr: order.breakdown.taxPkr,
    totalAmountPkr: order.breakdown.totalAmountPkr,
    hasEstimatedPricing: order.breakdown.hasEstimatedPricing,
    lineItems: order.breakdown.lineItems.map((item) => ({ ...item })),
    customer: { ...order.customer },
    ...(order.metadata ? { metadata: { ...order.metadata } } : {}),
  };
}

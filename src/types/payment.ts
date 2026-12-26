export type PaymentOrderType = 'appointment' | 'gift_voucher' | 'package';

export type PaymentFlow = 'online' | 'cash_at_salon';

export type OnlinePaymentProviderId =
  | 'safepay'
  | 'jazzcash'
  | 'easypaisa'
  | 'raast'
  | 'card';

export type PaymentProviderId = OnlinePaymentProviderId | 'cash_salon';

export type PaymentStatus =
  | 'Pending'
  | 'Paid'
  | 'Failed'
  | 'Refunded'
  | 'Awaiting Cash Payment';

export type DemoPaymentOutcome =
  | 'pending'
  | 'paid'
  | 'failed'
  | 'awaiting_cash';

export interface PaymentLineItemInput {
  id: string;
  name: string;
  category?: string;
  quantity?: number;
  unitAmountPkr: number;
  isEstimatedPricing?: boolean;
  durationMinutes?: number;
}

export interface PaymentLineItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unitAmountPkr: number;
  lineTotalPkr: number;
  isEstimatedPricing: boolean;
  durationMinutes?: number;
}

export interface PaymentBreakdown {
  currency: 'PKR';
  lineItems: PaymentLineItem[];
  subtotalPkr: number;
  discountPkr: number;
  taxPkr: number;
  totalAmountPkr: number;
  hasEstimatedPricing: boolean;
}

export interface PaymentCustomerDetails {
  fullName: string;
  phone: string;
  email: string;
}

export interface PaymentStatusEvent {
  status: PaymentStatus;
  timestampIso: string;
  note: string;
  isDemonstration: true;
}

export interface PaymentOrder {
  orderRef: string;
  orderType: PaymentOrderType;
  linkedEntityRef?: string;
  flow: PaymentFlow;
  providerId: PaymentProviderId;
  status: PaymentStatus;
  isDemonstration: true;
  customer: PaymentCustomerDetails;
  breakdown: PaymentBreakdown;
  metadata?: Record<string, string | number | boolean>;
  createdAtIso: string;
  updatedAtIso: string;
  statusHistory: PaymentStatusEvent[];
}

export interface PaymentProviderMetadata {
  id: PaymentProviderId;
  name: string;
  shortLabel: string;
  flow: PaymentFlow;
  categoryLabel: string;
  description: string;
  demoInstructions: string;
  rails: string[];
  integrationMode: 'demonstration_stub';
  futureBackendRoute: string;
  requiresServerProxy: true;
  supportedCurrency: 'PKR';
}

export interface PaymentCheckoutIntent {
  intentId: string;
  orderRef: string;
  providerId: PaymentProviderId;
  flow: PaymentFlow;
  amountPkr: number;
  currency: 'PKR';
  status: PaymentStatus;
  isDemonstration: true;
  disclaimer: string;
  futureIntegrationContract: {
    endpoint: string;
    method: 'POST';
    payloadKeys: string[];
  };
}

export interface PaymentProviderAdapter {
  readonly meta: PaymentProviderMetadata;
  validateOrder(order: PaymentOrder): { valid: boolean; reason?: string };
  createCheckoutIntent(order: PaymentOrder): PaymentCheckoutIntent;
  simulateOutcome(
    order: PaymentOrder,
    outcome: DemoPaymentOutcome,
    reason?: string,
  ): PaymentOrder;
  simulateRefund(order: PaymentOrder, reason?: string): PaymentOrder;
}

export interface BackendReadyOrderPayload {
  orderRef: string;
  orderType: PaymentOrderType;
  linkedEntityRef?: string;
  flow: PaymentFlow;
  providerId: PaymentProviderId;
  currency: 'PKR';
  subtotalPkr: number;
  discountPkr: number;
  taxPkr: number;
  totalAmountPkr: number;
  hasEstimatedPricing: boolean;
  lineItems: PaymentLineItem[];
  customer: PaymentCustomerDetails;
  metadata?: Record<string, string | number | boolean>;
}

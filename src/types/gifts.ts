import type {
  PaymentFlow,
  PaymentOrder,
  PaymentProviderId,
  PaymentStatus,
} from './payment';

export type { PaymentFlow, PaymentOrder, PaymentProviderId, PaymentStatus };

export type GiftCategoryType = 'service' | 'package' | 'voucher';

export type GiftOccasion =
  | 'Birthday'
  | 'Anniversary'
  | "Mother's Day"
  | 'Celebration'
  | 'Thank You'
  | 'Just Because'
  | 'Other';

export type VoucherFormat = 'digital' | 'printed';

export interface GiftPackage {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  includedServices: string[];
  priceAmount: number;
  imageUrl: string;
  isProposedDemo: boolean;
}

export interface GiftSelection {
  type: GiftCategoryType;
  id: string;
  title: string;
  subtitle: string;
  priceAmount: number;
  isDemoPrice: boolean;
  includedItems?: string[];
  imageUrl?: string;
}

export interface GiftPersonalisation {
  purchaserName: string;
  recipientName: string;
  purchaserPhone: string;
  purchaserEmail: string;
  recipientEmail: string;
  occasion: GiftOccasion;
  message: string;
  format: VoucherFormat;
}

export interface GiftOrderResult {
  orderRef: string;
  voucherCode: string;
  selection: GiftSelection;
  personalisation: GiftPersonalisation;
  paymentFlow: PaymentFlow;
  paymentProviderId: PaymentProviderId;
  paymentStatus: PaymentStatus;
  paymentOrder: PaymentOrder;
  createdAtIso: string;
  expiryPlaceholder: string;
}

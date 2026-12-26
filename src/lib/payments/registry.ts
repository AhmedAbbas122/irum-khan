import type {
  DemoPaymentOutcome,
  OnlinePaymentProviderId,
  PaymentCheckoutIntent,
  PaymentOrder,
  PaymentProviderAdapter,
  PaymentProviderId,
  PaymentProviderMetadata,
} from '../../types/payment';
import { cardAdapter } from './adapters/card';
import { cashSalonAdapter } from './adapters/cashSalon';
import { easypaisaAdapter } from './adapters/easypaisa';
import { jazzcashAdapter } from './adapters/jazzcash';
import { raastAdapter } from './adapters/raast';
import { safepayAdapter } from './adapters/safepay';

export const ONLINE_PAYMENT_PROVIDER_IDS: OnlinePaymentProviderId[] = [
  'safepay',
  'jazzcash',
  'easypaisa',
  'raast',
  'card',
];

export const PAYMENT_PROVIDER_REGISTRY: Record<
  PaymentProviderId,
  PaymentProviderAdapter
> = {
  safepay: safepayAdapter,
  jazzcash: jazzcashAdapter,
  easypaisa: easypaisaAdapter,
  raast: raastAdapter,
  card: cardAdapter,
  cash_salon: cashSalonAdapter,
};

export function getPaymentAdapter(
  providerId: PaymentProviderId,
): PaymentProviderAdapter {
  const adapter = PAYMENT_PROVIDER_REGISTRY[providerId];
  if (!adapter) {
    throw new Error(`Unsupported payment provider "${providerId}".`);
  }
  return adapter;
}

export function getOnlinePaymentProviders(): PaymentProviderMetadata[] {
  return ONLINE_PAYMENT_PROVIDER_IDS.map(
    (id) => PAYMENT_PROVIDER_REGISTRY[id].meta,
  );
}

export function getCashPaymentProvider(): PaymentProviderMetadata {
  return PAYMENT_PROVIDER_REGISTRY.cash_salon.meta;
}

export function getAllPaymentProviders(): PaymentProviderMetadata[] {
  return [
    ...getOnlinePaymentProviders(),
    PAYMENT_PROVIDER_REGISTRY.cash_salon.meta,
  ];
}

export function initiateDemoPaymentCheckout(order: PaymentOrder): {
  order: PaymentOrder;
  intent: PaymentCheckoutIntent;
} {
  const adapter = getPaymentAdapter(order.providerId);
  const intent = adapter.createCheckoutIntent(order);
  return { order, intent };
}

export function executeDemoPaymentOutcome(
  order: PaymentOrder,
  outcome: DemoPaymentOutcome,
  reason?: string,
): PaymentOrder {
  const adapter = getPaymentAdapter(order.providerId);
  return adapter.simulateOutcome(order, outcome, reason);
}

export function executeDemoPaymentRefund(
  order: PaymentOrder,
  reason?: string,
): PaymentOrder {
  const adapter = getPaymentAdapter(order.providerId);
  return adapter.simulateRefund(order, reason);
}

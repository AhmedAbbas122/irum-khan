import type {
  DemoPaymentOutcome,
  PaymentCheckoutIntent,
  PaymentOrder,
  PaymentProviderAdapter,
  PaymentProviderMetadata,
  PaymentStatus,
} from '../../../types/payment';
import { transitionPaymentOrder } from '../order';

export function createDemoProviderAdapter(
  meta: PaymentProviderMetadata,
): PaymentProviderAdapter {
  const validateOrder = (
    order: PaymentOrder,
  ): { valid: boolean; reason?: string } => {
    if (order.providerId !== meta.id) {
      return {
        valid: false,
        reason: `Order provider (${order.providerId}) does not match adapter (${meta.id}).`,
      };
    }
    if (order.flow !== meta.flow) {
      return {
        valid: false,
        reason: `${meta.name} requires the "${meta.flow}" checkout flow.`,
      };
    }
    if (order.breakdown.lineItems.length === 0) {
      return {
        valid: false,
        reason: 'At least one item is required before creating a payment intent.',
      };
    }
    if (order.breakdown.totalAmountPkr <= 0) {
      return {
        valid: false,
        reason: 'Total order amount must be greater than PKR 0.',
      };
    }
    return { valid: true };
  };

  return {
    meta,
    validateOrder,
    createCheckoutIntent(order: PaymentOrder): PaymentCheckoutIntent {
      const check = validateOrder(order);
      if (!check.valid) {
        throw new Error(check.reason || 'Invalid demonstration payment order.');
      }

      const initialStatus: PaymentStatus =
        meta.flow === 'cash_at_salon' ? 'Awaiting Cash Payment' : 'Pending';

      return {
        intentId: `DEMO-INTENT-${meta.id.toUpperCase()}-${order.orderRef}`,
        orderRef: order.orderRef,
        providerId: meta.id,
        flow: meta.flow,
        amountPkr: order.breakdown.totalAmountPkr,
        currency: 'PKR',
        status: initialStatus,
        isDemonstration: true,
        disclaimer: `Frontend demonstration only (${meta.name}). No real payment gateway call or real verification occurs.`,
        futureIntegrationContract: {
          endpoint: meta.futureBackendRoute,
          method: 'POST',
          payloadKeys: [
            'orderRef',
            'orderType',
            'flow',
            'providerId',
            'currency',
            'totalAmountPkr',
            'lineItems',
            'customer',
          ],
        },
      };
    },
    simulateOutcome(
      order: PaymentOrder,
      outcome: DemoPaymentOutcome,
      reason?: string,
    ): PaymentOrder {
      const check = validateOrder(order);
      if (!check.valid) {
        throw new Error(check.reason || 'Invalid demonstration payment order.');
      }

      if (meta.flow === 'cash_at_salon') {
        if (outcome === 'failed') {
          return transitionPaymentOrder(
            order,
            'Failed',
            reason ||
              'Demonstration cash reservation cancelled before salon payment.',
          );
        }
        if (outcome === 'paid') {
          return transitionPaymentOrder(
            order,
            'Paid',
            reason ||
              'Demonstration in-salon cash receipt marked Paid for preview only (not verified in a real POS).',
          );
        }
        return transitionPaymentOrder(
          order,
          'Awaiting Cash Payment',
          reason ||
            'Demonstration order placed for in-salon cash settlement. Status remains Awaiting Cash Payment.',
        );
      }

      if (outcome === 'paid') {
        return transitionPaymentOrder(
          order,
          'Paid',
          reason ||
            `Demonstration ${meta.name} checkout simulated as Paid. No real charge was processed or verified.`,
        );
      }
      if (outcome === 'failed') {
        return transitionPaymentOrder(
          order,
          'Failed',
          reason ||
            `Demonstration ${meta.name} checkout simulated as Failed. No charge was attempted.`,
        );
      }
      return transitionPaymentOrder(
        order,
        'Pending',
        reason ||
          `Demonstration ${meta.name} checkout held in Pending state for review.`,
      );
    },
    simulateRefund(order: PaymentOrder, reason?: string): PaymentOrder {
      const check = validateOrder(order);
      if (!check.valid) {
        throw new Error(check.reason || 'Invalid demonstration payment order.');
      }
      return transitionPaymentOrder(
        order,
        'Refunded',
        reason ||
          `Demonstration ${meta.name} refund simulated locally. No real funds were transferred.`,
      );
    },
  };
}

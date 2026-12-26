import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculatePaymentBreakdown,
  canTransitionPaymentStatus,
  createPaymentOrder,
  executeDemoPaymentOutcome,
  executeDemoPaymentRefund,
  generateOrderReference,
  getAllPaymentProviders,
  getCashPaymentProvider,
  getOnlinePaymentProviders,
  getPaymentAdapter,
  initiateDemoPaymentCheckout,
  sanitizePaymentPayloadForFutureApi,
  transitionPaymentOrder,
} from './index';
import type { OnlinePaymentProviderId, PaymentStatus } from '../../types/payment';

test('generates distinct, unique order references per order category', () => {
  const seen = new Set<string>();
  const fixedDate = new Date('2026-12-17T10:00:00.000Z');

  const aptRef = generateOrderReference('appointment', seen, fixedDate);
  seen.add(aptRef);
  const gftRef = generateOrderReference('gift_voucher', seen, fixedDate);
  seen.add(gftRef);
  const pkgRef = generateOrderReference('package', seen, fixedDate);
  seen.add(pkgRef);

  assert.match(aptRef, /^IK-APT-261217-[A-Z0-9]{6}$/);
  assert.match(gftRef, /^IK-GFT-261217-[A-Z0-9]{6}$/);
  assert.match(pkgRef, /^IK-PKG-261217-[A-Z0-9]{6}$/);
  assert.equal(new Set([aptRef, gftRef, pkgRef]).size, 3);

  // Batch uniqueness check
  const batch = new Set<string>();
  for (let i = 0; i < 100; i++) {
    const ref = generateOrderReference('appointment', batch, fixedDate);
    assert.equal(batch.has(ref), false);
    batch.add(ref);
  }
});

test('calculates payment breakdown totals accurately in PKR', () => {
  const breakdown = calculatePaymentBreakdown(
    [
      {
        id: 'srv-1',
        name: 'Signature Blowout',
        category: 'Hair Atelier',
        quantity: 2,
        unitAmountPkr: 4500,
        isEstimatedPricing: false,
        durationMinutes: 60,
      },
      {
        id: 'srv-2',
        name: 'Aquapure Facial',
        category: 'Skin & Spa',
        quantity: 1,
        unitAmountPkr: 15000.4,
        isEstimatedPricing: true,
        durationMinutes: 75,
      },
    ],
    { discountPkr: 1000, taxPkr: 500 },
  );

  assert.equal(breakdown.currency, 'PKR');
  assert.equal(breakdown.subtotalPkr, 24000);
  assert.equal(breakdown.discountPkr, 1000);
  assert.equal(breakdown.taxPkr, 500);
  assert.equal(breakdown.totalAmountPkr, 23500);
  assert.equal(breakdown.hasEstimatedPricing, true);
  assert.equal(breakdown.lineItems[0].lineTotalPkr, 9000);
  assert.equal(breakdown.lineItems[1].lineTotalPkr, 15000);
});

test('exposes all required Pakistani providers in separate online vs cash flows', () => {
  const onlineProviders = getOnlinePaymentProviders();
  const cashProvider = getCashPaymentProvider();
  const allProviders = getAllPaymentProviders();

  assert.deepEqual(
    onlineProviders.map((p) => p.id),
    ['safepay', 'jazzcash', 'easypaisa', 'raast', 'card'],
  );
  assert.equal(cashProvider.id, 'cash_salon');
  assert.equal(cashProvider.flow, 'cash_at_salon');
  assert.equal(allProviders.length, 6);

  for (const p of onlineProviders) {
    assert.equal(p.flow, 'online');
    assert.equal(p.integrationMode, 'demonstration_stub');
    assert.equal(p.requiresServerProxy, true);
    assert.equal(p.supportedCurrency, 'PKR');
  }

  // Enforces flow isolation: online provider cannot be instantiated in cash flow
  assert.throws(() =>
    createPaymentOrder({
      orderType: 'appointment',
      providerId: 'safepay',
      flow: 'cash_at_salon',
      items: [{ id: 's1', name: 'Cut', unitAmountPkr: 4000 }],
      customer: {
        fullName: 'Aisha Khan',
        phone: '03001234567',
        email: 'aisha@example.com',
      },
    }),
  );

  assert.throws(() =>
    createPaymentOrder({
      orderType: 'gift_voucher',
      providerId: 'cash_salon',
      flow: 'online',
      items: [{ id: 'v1', name: 'Voucher', unitAmountPkr: 5000 }],
      customer: {
        fullName: 'Aisha Khan',
        phone: '03001234567',
        email: 'aisha@example.com',
      },
    }),
  );
});

test('supports all five payment statuses and validates transitions across independent providers', () => {
  const onlineIds: OnlinePaymentProviderId[] = [
    'safepay',
    'jazzcash',
    'easypaisa',
    'raast',
    'card',
  ];

  const observedStatuses = new Set<PaymentStatus>();

  for (const providerId of onlineIds) {
    const adapter = getPaymentAdapter(providerId);
    const pendingOrder = createPaymentOrder({
      orderType: 'gift_voucher',
      providerId,
      items: [{ id: 'g1', name: 'PKR 10,000 Voucher', unitAmountPkr: 10000 }],
      customer: {
        fullName: 'Sara Tariq',
        phone: '03119876543',
        email: 'sara@example.com',
      },
    });
    assert.equal(pendingOrder.status, 'Pending');
    observedStatuses.add(pendingOrder.status);

    const { intent } = initiateDemoPaymentCheckout(pendingOrder);
    assert.equal(intent.isDemonstration, true);
    assert.equal(intent.providerId, providerId);

    const failedOrder = executeDemoPaymentOutcome(pendingOrder, 'failed');
    assert.equal(failedOrder.status, 'Failed');
    observedStatuses.add(failedOrder.status);

    // Retry from Failed -> Paid
    const paidOrder = adapter.simulateOutcome(failedOrder, 'paid');
    assert.equal(paidOrder.status, 'Paid');
    observedStatuses.add(paidOrder.status);

    // Paid -> Refunded
    const refundedOrder = executeDemoPaymentRefund(paidOrder);
    assert.equal(refundedOrder.status, 'Refunded');
    observedStatuses.add(refundedOrder.status);

    // Cannot transition Refunded back to Paid
    assert.equal(
      canTransitionPaymentStatus('Refunded', 'Paid', 'online'),
      false,
    );
    assert.throws(() =>
      transitionPaymentOrder(refundedOrder, 'Paid', 'Should not be allowed'),
    );
  }

  // Cash flow: Awaiting Cash Payment
  const cashOrder = createPaymentOrder({
    orderType: 'package',
    providerId: 'cash_salon',
    items: [
      { id: 'pkg-1', name: 'Signature Sanctuary Ritual', unitAmountPkr: 24500 },
    ],
    customer: {
      fullName: 'Zainab Ali',
      phone: '03215554433',
      email: 'zainab@example.com',
    },
  });
  assert.equal(cashOrder.status, 'Awaiting Cash Payment');
  assert.equal(cashOrder.flow, 'cash_at_salon');
  observedStatuses.add(cashOrder.status);

  assert.deepEqual(
    [...observedStatuses].sort(),
    ['Awaiting Cash Payment', 'Failed', 'Paid', 'Pending', 'Refunded'],
  );
});

test('never exposes secret keys, merchant credentials, or auth tokens in metadata or payloads', () => {
  const providersJson = JSON.stringify(getAllPaymentProviders()).toLowerCase();
  const forbiddenFragments = [
    'apikey',
    'api_key',
    'secretkey',
    'secret_key',
    'merchantid',
    'merchant_id',
    'integritysalt',
    'bearer',
    'privatekey',
    'password',
  ];

  for (const fragment of forbiddenFragments) {
    assert.equal(
      providersJson.includes(fragment),
      false,
      `Found unexpected sensitive token fragment "${fragment}" in provider metadata.`,
    );
  }

  const order = createPaymentOrder({
    orderType: 'appointment',
    providerId: 'raast',
    linkedEntityRef: 'IKS-261217-AB12C',
    items: [
      {
        id: 'srv-5',
        name: 'Bridal Trial Consultation',
        unitAmountPkr: 8000,
        isEstimatedPricing: true,
      },
    ],
    customer: {
      fullName: 'Mehreen Raza',
      phone: '03331234567',
      email: 'mehreen@example.com',
    },
  });

  const intent = getPaymentAdapter('raast').createCheckoutIntent(order);
  const dto = sanitizePaymentPayloadForFutureApi(order);
  const serialized = JSON.stringify({ intent, dto }).toLowerCase();

  for (const fragment of forbiddenFragments) {
    assert.equal(serialized.includes(fragment), false);
  }
  assert.equal(dto.currency, 'PKR');
  assert.equal(dto.totalAmountPkr, 8000);
  assert.equal(dto.linkedEntityRef, 'IKS-261217-AB12C');
});

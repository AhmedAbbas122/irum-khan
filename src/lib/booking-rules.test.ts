import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveApprovedServicePrice } from './booking-pricing';
import { computeAvailableSlots } from './booking-engine';

test('Pivot Point Academy consultation is always Free regardless of showPrices', () => {
  const hidden = resolveApprovedServicePrice(
    { slug: 'pivot-point-academy-consultation', priceAmount: 3500 },
    false,
  );
  assert.equal(hidden.isFree, true);
  assert.equal(hidden.amount, 0);
  assert.equal(hidden.label, 'Free');

  const visible = resolveApprovedServicePrice(
    { slug: 'pivot-point-academy-consultation', priceAmount: null },
    true,
  );
  assert.equal(visible.isFree, true);
  assert.equal(visible.label, 'Free');
});

test('Unapproved or hidden prices always show Price on consultation', () => {
  const noPrice = resolveApprovedServicePrice(
    { slug: 'bridal-makeup', priceAmount: null },
    true,
  );
  assert.equal(noPrice.isApproved, false);
  assert.equal(noPrice.amount, null);
  assert.equal(noPrice.label, 'Price on consultation');

  const hiddenByAdmin = resolveApprovedServicePrice(
    { slug: 'bridal-makeup', priceAmount: 65000 },
    false,
  );
  assert.equal(hiddenByAdmin.isApproved, false);
  assert.equal(hiddenByAdmin.amount, null);
  assert.equal(hiddenByAdmin.label, 'Price on consultation');
});

test('Approved price renders consistently when showPrices is enabled', () => {
  const approved = resolveApprovedServicePrice(
    { slug: 'bridal-makeup', priceAmount: 65000 },
    true,
  );
  assert.equal(approved.isApproved, true);
  assert.equal(approved.amount, 65000);
  assert.equal(approved.label, 'PKR 65,000');
});

test('G-10 and F-6 booking slots stay completely separate', () => {
  const workingHour = {
    id: 1,
    dayOfWeek: 1,
    dayLabel: 'Monday',
    isOpen: true,
    openTime: '11:00',
    closeTime: '15:00',
    slotIntervalMinutes: 60,
  };
  const bookingsForDay = [
    {
      id: 101,
      branchId: 'g10' as const,
      staffId: null,
      startTime: '12:00',
      endTime: '13:00',
      status: 'confirmed',
    },
  ];

  const g10 = computeAvailableSlots({
    date: '2026-12-28',
    branchId: 'g10',
    durationMinutes: 60,
    staffId: null,
    workingHour,
    blockedDatesForDay: [],
    bookingsForDay,
    activeStaff: [],
  });
  const f6 = computeAvailableSlots({
    date: '2026-12-28',
    branchId: 'f6',
    durationMinutes: 60,
    staffId: null,
    workingHour,
    blockedDatesForDay: [],
    bookingsForDay,
    activeStaff: [],
  });

  const g10Noon = g10.slots.find((s) => s.time === '12:00');
  const f6Noon = f6.slots.find((s) => s.time === '12:00');
  assert.equal(g10Noon?.available, false);
  assert.equal(f6Noon?.available, true);
});

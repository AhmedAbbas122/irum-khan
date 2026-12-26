# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any collection not explicitly matched is denied for all reads and writes.
2. **Admin Identity Integrity**: Administrative actions require `request.auth != null && request.auth.token.email_verified == true` AND either the bootstrapped owner email (`ahmed.ghulam.abbas@gmail.com`) or an existing document in `/admins/{request.auth.uid}`. Unverified emails cannot gain admin privileges.
3. **Catalog & Config Protection**: `/settings`, `/services`, `/staff`, `/workingHours`, `/blockedDates`, `/gallery`, `/testimonials`, `/loyaltyConfig`, `/loyaltyRewards`, and `/admins` are strictly write-restricted to verified administrators. Archived services/staff/rewards and unverified testimonials are hidden from public reads.
4. **PII Isolation (Split Collection Strategy)**:
   - `/bookings/{bookingKey}` stores customer PII (`customerName`, `customerPhone`, `customerEmail`, `notes`) and is keyed by a 64-character lowercase hex SHA-256 hash of `bookingRef + ":" + normalizedEmail`. `list` on `/bookings` is strictly limited to `isAdmin()`.
   - `/bookingSlots/{slotId}` stores zero PII (`id`, `appointmentDate`, `startTime`, `endTime`, `staffId`, `status`, `createdAt`, `updatedAt`) for public availability calculations.
   - `/contactMessages/{messageId}` is write-only (`create`) for guests and read/update/delete-only for `isAdmin()`.
   - `/loyaltyMembers/{memberKey}` stores member PII (`fullName`, `phone`, `email`, `birthdayMonthDay`) keyed by SHA-256(`"IKR-MEMBER:" + rewardsId`) with `allow list: if isAdmin();`.
   - `/loyaltyPhoneIndex/{phoneHash}` stores zero PII (`memberKey`, `rewardsId`, `createdAt`) keyed by SHA-256(`"IKR-PHONE:" + phoneNormalized`) with `allow list: if isAdmin();`.
   - `/newsletterSubscribers/{subscriberKey}` stores subscriber PII (`email`, `fullName`) keyed by SHA-256(`"IK-NEWSLETTER:" + normalizedEmail`) with `allow get, list: if isAdmin();`.
   - `/newsletterIndex/{subscriberKey}` stores zero PII (`subscriberKey`, `createdAt`) so duplicate signup checks occur without exposing subscriber emails or allowing `list` queries.
5. **Atomicity Guarantee**:
   - Creating a booking in `/bookings/{bookingKey}` requires `existsAfter(/databases/$(database)/documents/bookingSlots/$(incoming().slotId))` and matching `/auth/token`.
   - Creating a loyalty member requires `existsAfter(/databases/$(database)/documents/loyaltyPhoneIndex/$(incoming().phoneHash))` and vice versa.
   - Creating a newsletter subscription requires `existsAfter(/databases/$(database)/documents/newsletterIndex/$(subscriberKey))` and vice versa.
   - Guest reward redemption atomically deducts `pointsBalance` on `/loyaltyMembers/{memberKey}`, creates the `pending` redemption under `/redemptions/{redemptionId}`, and records the negative `redeem` entry under `/transactions/{txId}`.
6. **Temporal Integrity & Terminal State Locking**: All `createdAt` / `updatedAt` timestamps must equal `request.time`. Guests can never increment loyalty points, grant admin tiers, or alter terminal bookings/redemptions.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Booking / Loyalty / Newsletter**: Payload includes `extraAdminFlag: true` -> rejected by `keys().hasOnly(...)`.
2. **Spoofed Admin Email without Verification**: Auth token has `email == 'ahmed.ghulam.abbas@gmail.com'` and `email_verified == false` -> rejected by `isAdmin()`.
3. **Public List Query on `/bookings`, `/loyaltyMembers`, or `/newsletterSubscribers`**: Unauthenticated or non-admin user runs `getDocs(...)` -> rejected by `allow list: if isAdmin();`.
4. **Public Read on `/contactMessages` or `/newsletterSubscribers`**: Non-admin reads `/newsletterSubscribers/{key}` -> rejected by `allow get, list: if isAdmin();`.
5. **Booking / Redemption Created with Pre-Confirmed Status or Pre-Unsubscribed Newsletter**: Guest creates newsletter record with `status: 'unsubscribed'` -> rejected (`status == 'subscribed'` enforced).
6. **Orphaned Booking, Member, or Newsletter Subscriber without Index**: Guest creates `/newsletterSubscribers/{key}` without `/newsletterIndex/{key}` -> rejected by `existsAfter(...)`.
7. **ID Poisoning**: Document ID > 128 chars or containing `/` or invalid chars -> rejected by `isValidId()`.
8. **Value Poisoning**: `pointsBalance` is a string or negative -> rejected by `isValidLoyaltyMember()`.
9. **Terminal State Bypass**: Guest attempts to reschedule a `cancelled` booking -> rejected (`existing().status in ['pending', 'confirmed']`).
10. **Self-Crediting Points Exploit**: Guest updates `loyaltyMembers/{memberKey}` to increase `pointsBalance` or change `tier: 'Platinum'` -> rejected by strict deduction-only update guard and `affectedKeys().hasOnly(...)`.
11. **Contact Message Status Spoofing**: Guest creates contact message with `status: 'resolved'` -> rejected (`status: 'unread'` enforced).
12. **Client-Forged Timestamp**: Payload supplies past `createdAt` instead of `request.time` -> rejected by `incoming().createdAt == request.time`.


import { createDemoProviderAdapter } from './createProviderAdapter';

export const cardAdapter = createDemoProviderAdapter({
  id: 'card',
  name: 'Debit & Credit Cards',
  shortLabel: 'Debit / Credit Card',
  flow: 'online',
  categoryLabel: 'Visa · Mastercard · PayPak',
  description:
    'Future integration stub for 3D-Secure tokenized Visa, Mastercard, and PayPak card payments.',
  demoInstructions:
    'Demonstration only: Card numbers, expiry dates, and CVV codes are intentionally never collected here.',
  rails: ['Visa', 'Mastercard', 'PayPak'],
  integrationMode: 'demonstration_stub',
  futureBackendRoute: '/api/payments/cards/session',
  requiresServerProxy: true,
  supportedCurrency: 'PKR',
});

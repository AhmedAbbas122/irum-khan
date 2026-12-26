import { createDemoProviderAdapter } from './createProviderAdapter';

export const safepayAdapter = createDemoProviderAdapter({
  id: 'safepay',
  name: 'Safepay',
  shortLabel: 'Safepay',
  flow: 'online',
  categoryLabel: 'Pakistani Checkout Gateway',
  description:
    'Future integration stub for Safepay hosted checkout supporting Pakistani cards and local wallets.',
  demoInstructions:
    'Demonstration only: When connected later via server proxy, Safepay will return a hosted checkout session for PKR orders.',
  rails: ['PKR Cards', 'Hosted Checkout'],
  integrationMode: 'demonstration_stub',
  futureBackendRoute: '/api/payments/safepay/session',
  requiresServerProxy: true,
  supportedCurrency: 'PKR',
});

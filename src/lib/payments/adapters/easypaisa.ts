import { createDemoProviderAdapter } from './createProviderAdapter';

export const easypaisaAdapter = createDemoProviderAdapter({
  id: 'easypaisa',
  name: 'Easypaisa',
  shortLabel: 'Easypaisa',
  flow: 'online',
  categoryLabel: 'Pakistani Mobile Wallet',
  description:
    'Future integration stub for Easypaisa Mobile Account approval and OTC payment references.',
  demoInstructions:
    'Demonstration only: No wallet credentials or OTP codes are requested on the frontend.',
  rails: ['Mobile Wallet', 'Easypaisa App'],
  integrationMode: 'demonstration_stub',
  futureBackendRoute: '/api/payments/easypaisa/initiate',
  requiresServerProxy: true,
  supportedCurrency: 'PKR',
});

import { createDemoProviderAdapter } from './createProviderAdapter';

export const jazzcashAdapter = createDemoProviderAdapter({
  id: 'jazzcash',
  name: 'JazzCash',
  shortLabel: 'JazzCash',
  flow: 'online',
  categoryLabel: 'Pakistani Mobile Wallet',
  description:
    'Future integration stub for JazzCash Mobile Account MPIN prompt and voucher settlement.',
  demoInstructions:
    'Demonstration only: No mobile account number or MPIN is collected or transmitted in this preview.',
  rails: ['Mobile Wallet', 'JazzCash App'],
  integrationMode: 'demonstration_stub',
  futureBackendRoute: '/api/payments/jazzcash/initiate',
  requiresServerProxy: true,
  supportedCurrency: 'PKR',
});

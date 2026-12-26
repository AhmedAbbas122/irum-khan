import { createDemoProviderAdapter } from './createProviderAdapter';

export const raastAdapter = createDemoProviderAdapter({
  id: 'raast',
  name: 'Raast',
  shortLabel: 'Raast',
  flow: 'online',
  categoryLabel: 'Instant Bank Transfer (SBP)',
  description:
    'Future integration stub for SBP Raast instant bank-to-bank P2M QR and IBAN transfer reconciliation.',
  demoInstructions:
    'Demonstration only: Real Raast QR payloads and bank confirmation webhooks will run on the backend later.',
  rails: ['Raast ID / IBAN', 'Dynamic QR'],
  integrationMode: 'demonstration_stub',
  futureBackendRoute: '/api/payments/raast/alias-request',
  requiresServerProxy: true,
  supportedCurrency: 'PKR',
});

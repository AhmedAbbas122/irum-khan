import { createDemoProviderAdapter } from './createProviderAdapter';

export const cashSalonAdapter = createDemoProviderAdapter({
  id: 'cash_salon',
  name: 'Cash Payment at Salon',
  shortLabel: 'Cash at Salon',
  flow: 'cash_at_salon',
  categoryLabel: 'In-Person Reception Settlement',
  description:
    'Separate offline checkout flow allowing guests to reserve now and pay in cash at Irum Khan Salon reception.',
  demoInstructions:
    'Separate cash flow: Generates an order reference with status "Awaiting Cash Payment" until settled at reception.',
  rails: ['In-Salon Reception', 'PKR Cash'],
  integrationMode: 'demonstration_stub',
  futureBackendRoute: '/api/payments/cash/reserve',
  requiresServerProxy: true,
  supportedCurrency: 'PKR',
});

import {
  AlertCircle,
  Banknote,
  Building2,
  Check,
  Clock,
  CreditCard,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react';
import type {
  DemoPaymentOutcome,
  OnlinePaymentProviderId,
  PaymentBreakdown,
  PaymentFlow,
  PaymentOrder,
  PaymentOrderType,
  PaymentProviderId,
  PaymentProviderMetadata,
  PaymentStatus,
} from '../types/payment';
import {
  formatPkrAmount,
  getCashPaymentProvider,
  getOnlinePaymentProviders,
  getPaymentAdapter,
} from '../lib/payments';

const ORDER_TYPE_LABEL: Record<PaymentOrderType, string> = {
  appointment: 'Salon Appointment',
  gift_voucher: 'Gift Voucher',
  package: 'Curated / Custom Package',
};

function renderProviderIcon(providerId: PaymentProviderId) {
  switch (providerId) {
    case 'safepay':
      return <ShieldCheck className="w-4 h-4 text-[#9B322C] shrink-0" />;
    case 'jazzcash':
    case 'easypaisa':
      return <Smartphone className="w-4 h-4 text-[#9B322C] shrink-0" />;
    case 'raast':
      return <Building2 className="w-4 h-4 text-[#9B322C] shrink-0" />;
    case 'card':
      return <CreditCard className="w-4 h-4 text-[#9B322C] shrink-0" />;
    case 'cash_salon':
      return <Banknote className="w-4 h-4 text-[#9B322C] shrink-0" />;
  }
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const styles: Record<PaymentStatus, string> = {
    Pending: 'bg-[#E8D5C4] text-[#171513] border-[#171513]/20',
    Paid: 'bg-[#171513] text-[#F5EFE8] border-[#171513]',
    Failed: 'bg-[#9B322C]/12 text-[#9B322C] border-[#9B322C]/40',
    Refunded: 'bg-[#F5EFE8] text-[#171513]/85 border-[#171513]/25',
    'Awaiting Cash Payment':
      'bg-[#E8D5C4]/80 text-[#9B322C] border-[#9B322C]/35',
  };

  return (
    <span
      data-testid="payment-status-badge"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 border text-[11px] tracking-[0.14em] uppercase font-medium ${styles[status]}`}
    >
      {status === 'Paid' && <Check className="w-3 h-3" />}
      {status === 'Pending' && <Clock className="w-3 h-3" />}
      {status === 'Failed' && <AlertCircle className="w-3 h-3" />}
      {status === 'Refunded' && <RotateCcw className="w-3 h-3" />}
      {status === 'Awaiting Cash Payment' && <Banknote className="w-3 h-3" />}
      <span>{status}</span>
    </span>
  );
}

interface PaymentCheckoutSectionProps {
  orderType: PaymentOrderType;
  orderRefPreview: string;
  breakdown: PaymentBreakdown;
  flow: PaymentFlow;
  selectedProviderId: PaymentProviderId;
  onSelectFlow: (flow: PaymentFlow) => void;
  onSelectProvider: (providerId: PaymentProviderId) => void;
  onSimulateOnlineOutcome: (outcome: DemoPaymentOutcome) => void;
  onSubmitCashOrder: () => void;
  onlineStatusPreview?: PaymentStatus;
  outcomeError?: string | null;
  salonAddress?: string;
  busy?: boolean;
  primaryOnlineLabel?: string;
  primaryPendingLabel?: string;
  primaryCashLabel?: string;
}

export function PaymentCheckoutSection({
  orderType,
  orderRefPreview,
  breakdown,
  flow,
  selectedProviderId,
  onSelectFlow,
  onSelectProvider,
  onSimulateOnlineOutcome,
  onSubmitCashOrder,
  onlineStatusPreview = 'Pending',
  outcomeError,
  salonAddress = '3C, Centre Power Market, Street 41, G-10/4, Islamabad',
  busy = false,
  primaryOnlineLabel = 'Demo: Simulate Paid',
  primaryPendingLabel = 'Demo: Keep Pending',
  primaryCashLabel = 'Place Cash Order (Demo)',
}: PaymentCheckoutSectionProps) {
  const onlineProviders: PaymentProviderMetadata[] =
    getOnlinePaymentProviders();
  const cashProvider = getCashPaymentProvider();
  const activeOnlineProvider: PaymentProviderMetadata =
    onlineProviders.find((p) => p.id === selectedProviderId) ||
    onlineProviders[0];

  const handleFlowSwitch = (nextFlow: PaymentFlow) => {
    onSelectFlow(nextFlow);
    if (nextFlow === 'cash_at_salon') {
      onSelectProvider('cash_salon');
    } else if (selectedProviderId === 'cash_salon') {
      onSelectProvider('safepay');
    }
  };

  return (
    <div className="space-y-6" data-testid="payment-checkout-section">
      {/* Explicit Frontend Demonstration Disclaimer */}
      <div className="p-4 bg-[#E8D5C4]/65 border border-[#171513]/15 text-xs text-[#171513] leading-relaxed flex items-start gap-3">
        <Wallet className="w-4 h-4 text-[#9B322C] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-medium tracking-[0.08em] uppercase text-[11px] text-[#9B322C]">
            Frontend Payment Demonstration · Architecture Preview
          </p>
          <p className="text-[#171513]/80">
            No real payment gateway is connected, no card or wallet credentials are collected, and no real transaction is verified or processed.
          </p>
        </div>
      </div>

      {/* Structured Checkout Order Summary */}
      <div className="bg-[#F5EFE8] border border-[#171513]/12 p-5 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171513]/10 pb-3">
          <div>
            <p className="text-[10px] tracking-[0.16em] uppercase text-[#A99586]">
              Prepared Order Reference · {ORDER_TYPE_LABEL[orderType]}
            </p>
            <p
              data-testid="checkout-order-ref"
              className="font-medium text-sm text-[#171513] tabular-nums mt-0.5"
            >
              {orderRefPreview}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-[10px] tracking-[0.16em] uppercase text-[#A99586]">
              Checkout Total ({breakdown.currency})
            </p>
            <p className="font-serif-editorial text-2xl text-[#171513] tabular-nums">
              {formatPkrAmount(breakdown.totalAmountPkr)}
            </p>
          </div>
        </div>

        <ul className="space-y-1.5 text-[#171513]/85">
          {breakdown.lineItems.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-4"
            >
              <span>
                {item.name}
                {item.quantity > 1 ? ` × ${item.quantity}` : ''}
              </span>
              <span className="tabular-nums font-medium">
                {formatPkrAmount(item.lineTotalPkr)}
                {item.isEstimatedPricing ? ' (Est.)' : ''}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Separate Flows: Online Payment vs Cash at Salon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          data-testid="flow-online-btn"
          onClick={() => handleFlowSwitch('online')}
          className={`text-left p-5 rounded-xl border liquid-hover space-y-2 ${
            flow === 'online'
              ? 'liquid-glass-blush border-[#9B322C]'
              : 'border-[#171513]/15 hover:border-[#171513]/50 bg-white'
          }`}
        >
          <CreditCard className="w-5 h-5 text-[#9B322C] relative z-10" />
          <p className="font-serif-editorial text-2xl text-[#171513] relative z-10">
            Online Payment (Demo)
          </p>
          <p className="text-xs text-[#171513]/75 leading-relaxed relative z-10">
            Modular gateway flow supporting Safepay, JazzCash, Easypaisa, Raast, and Debit/Credit Cards.
          </p>
        </button>

        <button
          type="button"
          data-testid="flow-cash-btn"
          onClick={() => handleFlowSwitch('cash_at_salon')}
          className={`text-left p-5 rounded-xl border liquid-hover space-y-2 ${
            flow === 'cash_at_salon'
              ? 'liquid-glass-blush border-[#9B322C]'
              : 'border-[#171513]/15 hover:border-[#171513]/50 bg-white'
          }`}
        >
          <Banknote className="w-5 h-5 text-[#9B322C] relative z-10" />
          <p className="font-serif-editorial text-2xl text-[#171513] relative z-10">
            Cash Payment at Salon
          </p>
          <p className="text-xs text-[#171513]/75 leading-relaxed relative z-10">
            Separate in-person settlement flow. Sets order status to Awaiting Cash Payment until paid at reception.
          </p>
        </button>
      </div>

      {/* FLOW A: ONLINE PAYMENT PROVIDERS (DEMONSTRATION) */}
      {flow === 'online' && (
        <div
          data-testid="online-payment-panel"
          className="bg-[#F5EFE8] border border-[#171513]/12 p-5 sm:p-7 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171513]/10 pb-4">
            <div>
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#9B322C]">
                Online Checkout Flow · Demonstration Stub
              </p>
              <h3 className="font-serif-editorial text-2xl text-[#171513]">
                Choose a Pakistani Payment Provider
              </h3>
            </div>
            <PaymentStatusBadge status={onlineStatusPreview} />
          </div>

          {/* Modular Provider Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {onlineProviders.map((provider) => {
              const selected = activeOnlineProvider.id === provider.id;
              return (
                <button
                  key={provider.id}
                  type="button"
                  data-testid={`provider-option-${provider.id}`}
                  onClick={() =>
                    onSelectProvider(provider.id as OnlinePaymentProviderId)
                  }
                  className={`text-left p-4 border rounded-xl transition-colors space-y-1.5 ${
                    selected
                      ? 'bg-white border-[#9B322C] shadow-sm'
                      : 'bg-white/70 border-[#171513]/12 hover:border-[#171513]/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-medium text-sm text-[#171513]">
                      {renderProviderIcon(provider.id)}
                      <span>{provider.name}</span>
                    </span>
                    {selected && <Check className="w-3.5 h-3.5 text-[#9B322C]" />}
                  </div>
                  <p className="text-[11px] text-[#A99586]">
                    {provider.categoryLabel}
                  </p>
                  <p className="text-[10px] tracking-[0.12em] uppercase text-[#171513]/65">
                    {provider.rails.join(' · ')}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Selected Provider Stub Details */}
          <div className="bg-white border border-[#171513]/10 p-4 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[#171513]">
                Selected Provider: {activeOnlineProvider.name} (Demonstration)
              </span>
              <span className="text-[10px] tracking-[0.14em] uppercase px-2 py-0.5 bg-[#F5EFE8] border border-[#171513]/12 text-[#171513]/75">
                Server Proxy Ready
              </span>
            </div>
            <p className="text-[#171513]/75 leading-relaxed">
              {activeOnlineProvider.demoInstructions}
            </p>
          </div>

          {outcomeError && (
            <div
              data-testid="payment-error-alert"
              className="p-4 bg-[#9B322C]/10 border border-[#9B322C]/35 flex items-start gap-3 text-xs sm:text-sm text-[#9B322C]"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{outcomeError}</span>
            </div>
          )}

          {/* Demonstration Status Trigger Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={busy}
              data-testid="demo-pay-paid-btn"
              onClick={() => onSimulateOnlineOutcome('paid')}
              className="min-h-[46px] px-6 py-3 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.15em] uppercase font-medium disabled:opacity-45"
            >
              <span className="relative z-10">{primaryOnlineLabel}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              data-testid="demo-pay-pending-btn"
              onClick={() => onSimulateOnlineOutcome('pending')}
              className="btn-luxury rounded-xl min-h-[46px] px-5 py-3 bg-white border border-[#171513]/25 text-[#171513] text-xs tracking-[0.14em] uppercase hover:border-[#171513] disabled:opacity-45"
            >
              {primaryPendingLabel}
            </button>
            <button
              type="button"
              disabled={busy}
              data-testid="demo-pay-failed-btn"
              onClick={() => onSimulateOnlineOutcome('failed')}
              className="btn-luxury rounded-xl min-h-[46px] px-5 py-3 bg-white border border-[#9B322C]/40 text-[#9B322C] text-xs tracking-[0.14em] uppercase hover:bg-[#9B322C]/8 disabled:opacity-45"
            >
              Demo: Simulate Failed
            </button>
          </div>
        </div>
      )}

      {/* FLOW B: SEPARATE CASH AT SALON FLOW */}
      {flow === 'cash_at_salon' && (
        <div
          data-testid="cash-payment-panel"
          className="bg-[#F5EFE8] border border-[#171513]/12 p-5 sm:p-7 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171513]/10 pb-4">
            <div>
              <p className="text-[11px] tracking-[0.16em] uppercase text-[#9B322C]">
                Separate Offline Flow · {cashProvider.categoryLabel}
              </p>
              <h3 className="font-serif-editorial text-2xl text-[#171513]">
                {cashProvider.name}
              </h3>
            </div>
            <PaymentStatusBadge status="Awaiting Cash Payment" />
          </div>

          <p className="text-sm text-[#171513]/80 leading-relaxed">
            Visit {salonAddress} to settle{' '}
            <strong className="font-medium text-[#171513]">
              {formatPkrAmount(breakdown.totalAmountPkr)}
            </strong>{' '}
            in cash at reception. Your order stays marked as{' '}
            <strong className="font-medium text-[#9B322C]">
              Awaiting Cash Payment
            </strong>{' '}
            until verified by the salon.
          </p>

          <button
            type="button"
            disabled={busy}
            data-testid="demo-cash-submit-btn"
            onClick={onSubmitCashOrder}
            className="min-h-[46px] px-7 py-3 rounded-xl liquid-glass-dark liquid-hover text-[#F5EFE8] text-xs tracking-[0.15em] uppercase font-medium disabled:opacity-45"
          >
            <span className="relative z-10">{primaryCashLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}

interface PaymentOrderSummaryCardProps {
  order: PaymentOrder;
  onSimulateRefund?: () => void;
  onSimulatePaidFromPending?: () => void;
}

export function PaymentOrderSummaryCard({
  order,
  onSimulateRefund,
  onSimulatePaidFromPending,
}: PaymentOrderSummaryCardProps) {
  const adapter = getPaymentAdapter(order.providerId);

  return (
    <div
      data-testid="payment-confirmation-summary"
      className="bg-[#F5EFE8] border border-[#171513]/12 p-5 sm:p-6 space-y-4 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171513]/10 pb-3">
        <div>
          <p className="text-[11px] tracking-[0.16em] uppercase text-[#9B322C]">
            Demonstration Payment Record · Not a Real Transaction
          </p>
          <p className="font-medium text-[#171513] mt-0.5 tabular-nums">
            Order Ref: {order.orderRef}
          </p>
        </div>
        <PaymentStatusBadge status={order.status} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div>
          <p className="text-[10px] tracking-[0.15em] uppercase text-[#A99586]">
            Order Category
          </p>
          <p className="font-medium text-[#171513] mt-0.5">
            {ORDER_TYPE_LABEL[order.orderType]}
          </p>
        </div>
        <div>
          <p className="text-[10px] tracking-[0.15em] uppercase text-[#A99586]">
            Checkout Flow
          </p>
          <p className="font-medium text-[#171513] mt-0.5">
            {order.flow === 'cash_at_salon'
              ? 'Cash at Salon'
              : 'Online Payment (Demo)'}
          </p>
        </div>
        <div>
          <p className="text-[10px] tracking-[0.15em] uppercase text-[#A99586]">
            Provider
          </p>
          <p className="font-medium text-[#171513] mt-0.5">
            {adapter.meta.name}
          </p>
        </div>
        <div>
          <p className="text-[10px] tracking-[0.15em] uppercase text-[#A99586]">
            Order Total
          </p>
          <p className="font-medium text-[#171513] tabular-nums mt-0.5">
            {formatPkrAmount(order.breakdown.totalAmountPkr)}
          </p>
        </div>
      </div>

      {order.statusHistory.length > 0 && (
        <div className="pt-3 border-t border-[#171513]/10 space-y-1.5 text-xs">
          <p className="text-[10px] tracking-[0.15em] uppercase text-[#A99586]">
            Demonstration Status Timeline
          </p>
          <ul className="space-y-1 text-[#171513]/80">
            {order.statusHistory.map((evt, idx) => (
              <li key={`${evt.status}-${idx}`} className="flex items-start gap-2">
                <span className="font-medium text-[#171513] shrink-0">
                  [{evt.status}]
                </span>
                <span>{evt.note}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(order.status === 'Paid' && onSimulateRefund) ||
      (order.status === 'Pending' && onSimulatePaidFromPending) ? (
        <div className="pt-3 border-t border-[#171513]/10 flex flex-wrap gap-3">
          {order.status === 'Pending' && onSimulatePaidFromPending && (
            <button
              type="button"
              data-testid="demo-complete-pending-btn"
              onClick={onSimulatePaidFromPending}
              className="btn-luxury px-4 py-2 bg-[#171513] text-[#F5EFE8] text-[11px] tracking-[0.14em] uppercase hover:bg-[#9B322C]"
            >
              Demo: Mark Pending Order as Paid
            </button>
          )}
          {order.status === 'Paid' && onSimulateRefund && (
            <button
              type="button"
              data-testid="demo-refund-btn"
              onClick={onSimulateRefund}
              className="btn-luxury inline-flex items-center gap-1.5 px-4 py-2 border border-[#171513]/25 bg-white text-[#171513] text-[11px] tracking-[0.14em] uppercase hover:border-[#9B322C] hover:text-[#9B322C]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Demo: Simulate Refund</span>
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}

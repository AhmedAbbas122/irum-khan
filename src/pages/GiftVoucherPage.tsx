import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Gift,
  Package,
  Sparkles,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSalon } from '../context/SalonContext';
import { LUXURY_EASE, LiveAmbientBackground } from '../components/MotionPrimitives';
import { SafeImage } from '../components/SafeImage';
import { GiftVoucherCard } from '../components/GiftVoucherCard';
import {
  PaymentCheckoutSection,
  PaymentOrderSummaryCard,
} from '../components/PaymentCheckoutSection';
import {
  FIXED_VOUCHER_AMOUNTS,
  formatPkr,
  generateDemoOrderRef,
  generateDemoVoucherCode,
  GIFT_OCCASIONS,
  PROPOSED_GIFT_PACKAGES,
  resolveGiftServicePrice,
} from '../data/giftData';
import {
  calculatePaymentBreakdown,
  createPaymentOrder,
  executeDemoPaymentOutcome,
  executeDemoPaymentRefund,
  getPaymentAdapter,
} from '../lib/payments';
import type {
  DemoPaymentOutcome,
  PaymentFlow,
  PaymentOrderType,
  PaymentProviderId,
  PaymentStatus,
} from '../types/payment';
import type {
  GiftCategoryType,
  GiftOccasion,
  GiftOrderResult,
  GiftPersonalisation,
  GiftSelection,
  VoucherFormat,
} from '../types/gifts';

type GiftStep = 'select' | 'personalise' | 'review' | 'payment' | 'confirmed';

export function GiftVoucherPage() {
  const { data, navigate } = useSalon();
  const services = data?.services || [];
  const settings = data?.settings;

  const [step, setStep] = useState<GiftStep>('select');
  const [activeCategory, setActiveCategory] =
    useState<GiftCategoryType>('package');
  const [hoveredCategory, setHoveredCategory] =
    useState<GiftCategoryType | null>(null);
  const [customVoucherAmount, setCustomVoucherAmount] = useState<string>('12000');

  const [selection, setSelection] = useState<GiftSelection | null>(null);
  const [personalisation, setPersonalisation] = useState<GiftPersonalisation>({
    purchaserName: '',
    recipientName: '',
    purchaserPhone: '',
    purchaserEmail: '',
    recipientEmail: '',
    occasion: 'Birthday',
    message: '',
    format: 'digital',
  });

  const [previewVoucherCode, setPreviewVoucherCode] = useState<string>(() =>
    generateDemoVoucherCode(),
  );
  const [draftOrderRef, setDraftOrderRef] = useState<string>(() =>
    generateDemoOrderRef('package'),
  );
  const [paymentFlow, setPaymentFlow] = useState<PaymentFlow>('online');
  const [paymentProviderId, setPaymentProviderId] =
    useState<PaymentProviderId>('safepay');
  const [onlineStatusPreview, setOnlineStatusPreview] =
    useState<PaymentStatus>('Pending');
  const [onlineOutcomeError, setOnlineOutcomeError] = useState<string | null>(
    null,
  );
  const [orderResult, setOrderResult] = useState<GiftOrderResult | null>(null);

  const showPrices = Boolean(settings?.showPrices);

  const chooseServiceAsGift = (serviceId: number) => {
    const srv = services.find((s) => s.id === serviceId);
    if (!srv) return;
    const { amount, isDemoPrice } = resolveGiftServicePrice(srv, showPrices);
    setSelection({
      type: 'service',
      id: `srv-${srv.id}`,
      title: srv.name,
      subtitle:
        amount === 0
          ? `${srv.category} · Price on consultation`
          : srv.category,
      priceAmount: amount,
      isDemoPrice,
      imageUrl: srv.imageUrl,
    });
    setDraftOrderRef(generateDemoOrderRef('service'));
    setOnlineStatusPreview('Pending');
    setOnlineOutcomeError(null);
    setStep('personalise');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const choosePackageAsGift = (pkgId: string) => {
    const pkg = PROPOSED_GIFT_PACKAGES.find((p) => p.id === pkgId);
    if (!pkg) return;
    setSelection({
      type: 'package',
      id: pkg.id,
      title: pkg.name,
      subtitle: pkg.subtitle,
      priceAmount: pkg.priceAmount,
      isDemoPrice: pkg.isProposedDemo,
      includedItems: pkg.includedServices,
      imageUrl: pkg.imageUrl,
    });
    setDraftOrderRef(generateDemoOrderRef('package'));
    setOnlineStatusPreview('Pending');
    setOnlineOutcomeError(null);
    setStep('personalise');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const chooseVoucherAmount = (amount: number) => {
    if (!Number.isFinite(amount) || amount < 1000) return;
    setSelection({
      type: 'voucher',
      id: `vch-${amount}`,
      title: `${formatPkr(amount)} Salon Gift Voucher`,
      subtitle: 'Flexible Value Voucher · G-10 & F-6',
      priceAmount: amount,
      isDemoPrice: false,
    });
    setDraftOrderRef(generateDemoOrderRef('voucher'));
    setOnlineStatusPreview('Pending');
    setOnlineOutcomeError(null);
    setStep('personalise');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const parsedCustomAmount = useMemo(() => {
    const num = Number(customVoucherAmount.replace(/[^0-9]/g, ''));
    return Number.isFinite(num) ? num : 0;
  }, [customVoucherAmount]);

  const giftOrderType: PaymentOrderType =
    selection?.type === 'package' ? 'package' : 'gift_voucher';

  const giftBreakdown = useMemo(() => {
    if (!selection) {
      return calculatePaymentBreakdown([]);
    }
    return calculatePaymentBreakdown([
      {
        id: selection.id,
        name: selection.title,
        category: selection.subtitle,
        quantity: 1,
        unitAmountPkr: selection.priceAmount,
        isEstimatedPricing: selection.isDemoPrice,
      },
    ]);
  }, [selection]);

  const personalisationValid =
    personalisation.purchaserName.trim().length >= 2 &&
    personalisation.recipientName.trim().length >= 2 &&
    personalisation.purchaserPhone.replace(/[^0-9]/g, '').length >= 7 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(personalisation.purchaserEmail.trim()) &&
    personalisation.message.trim().length >= 3;

  const completeSimulatedOrder = (
    flow: PaymentFlow,
    providerId: PaymentProviderId,
    outcome: DemoPaymentOutcome,
  ) => {
    if (!selection) return;
    setOnlineOutcomeError(null);

    const adapter = getPaymentAdapter(providerId);
    const draftOrder = createPaymentOrder({
      orderType: giftOrderType,
      providerId,
      flow,
      linkedEntityRef: previewVoucherCode,
      items: giftBreakdown.lineItems,
      customer: {
        fullName: personalisation.purchaserName,
        phone: personalisation.purchaserPhone,
        email: personalisation.purchaserEmail,
      },
      metadata: {
        recipientName: personalisation.recipientName,
        occasion: personalisation.occasion,
        voucherFormat: personalisation.format,
      },
    });

    const settledOrder = executeDemoPaymentOutcome(draftOrder, outcome);

    if (settledOrder.status === 'Failed') {
      setOnlineStatusPreview('Failed');
      setOnlineOutcomeError(
        `${adapter.meta.name} payment was not completed. Please try another option or choose Pay at Salon.`,
      );
      return;
    }

    const result: GiftOrderResult = {
      orderRef: settledOrder.orderRef,
      voucherCode: previewVoucherCode,
      selection,
      personalisation,
      paymentFlow: flow,
      paymentProviderId: providerId,
      paymentStatus: settledOrder.status,
      paymentOrder: settledOrder,
      createdAtIso: settledOrder.createdAtIso,
      expiryPlaceholder: 'Valid for 6 months from salon confirmation',
    };
    setOrderResult(result);
    setStep('confirmed');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSimulateOrderRefund = () => {
    if (!orderResult) return;
    const refundedOrder = executeDemoPaymentRefund(orderResult.paymentOrder);
    setOrderResult({
      ...orderResult,
      paymentStatus: refundedOrder.status,
      paymentOrder: refundedOrder,
    });
  };

  const handleCompletePendingOrder = () => {
    if (!orderResult) return;
    const paidOrder = executeDemoPaymentOutcome(
      orderResult.paymentOrder,
      'paid',
    );
    setOrderResult({
      ...orderResult,
      paymentStatus: paidOrder.status,
      paymentOrder: paidOrder,
    });
  };

  const resetGiftFlow = () => {
    setSelection(null);
    setOrderResult(null);
    setOnlineOutcomeError(null);
    setOnlineStatusPreview('Pending');
    setPreviewVoucherCode(generateDemoVoucherCode());
    setDraftOrderRef(generateDemoOrderRef('package'));
    setStep('select');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const stepOrder: Array<{ key: GiftStep; label: string }> = [
    { key: 'select', label: '1. Choose Gift' },
    { key: 'personalise', label: '2. Personalise' },
    { key: 'review', label: '3. Review Order' },
    { key: 'payment', label: '4. Payment' },
    { key: 'confirmed', label: '5. Confirmation' },
  ];

  const activeStepIdx = stepOrder.findIndex((s) => s.key === step);

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      {/* Header Banner */}
      <section className="relative overflow-hidden bg-[#171513] text-[#F5EFE8] py-14 sm:py-20 print:hidden">
        <LiveAmbientBackground variant="dark" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: LUXURY_EASE }}
          className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
              Irum Khan Salon &amp; Academy · Gift Vouchers
            </p>
          </div>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-normal headline-balance">
            Gift Vouchers &amp; Experiences
          </h1>
          <p className="text-sm sm:text-base text-[#E8D5C4]/85 max-w-2xl">
            Share a salon service, hair and skin package, or flexible value voucher with someone special—personalised with your message and ready to share.
          </p>
        </motion.div>
      </section>

      {/* Progress Indicator */}
      <div className="liquid-glass-light border-b border-[#171513]/10 print:hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center gap-4 sm:gap-8">
          {stepOrder.map((item, idx) => {
            const active = idx === activeStepIdx;
            const done = idx < activeStepIdx;
            return (
              <div
                key={item.key}
                className={`flex items-center gap-2 text-xs tracking-[0.14em] uppercase whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#9B322C] font-medium'
                    : done
                      ? 'text-[#171513]'
                      : 'text-[#A99586]'
                }`}
              >
                {done && <Check className="w-3.5 h-3.5 text-[#171513]" />}
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <AnimatePresence mode="wait">
        {/* STEP 1: CHOOSE GIFT CATEGORY */}
        {step === 'select' && (
          <motion.div
            key="gift-step-select"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="space-y-12"
          >
            {/* Category Tabs */}
            <div
              onMouseLeave={() => setHoveredCategory(null)}
              className="flex flex-wrap items-center gap-2 border-b border-[#171513]/12 pb-6"
            >
              <button
                type="button"
                onClick={() => setActiveCategory('package')}
                onMouseEnter={() => setHoveredCategory('package')}
                className={`relative liquid-hover rounded-xl inline-flex items-center gap-2 px-5 py-3 text-xs tracking-[0.15em] uppercase border transition-colors ${
                  activeCategory === 'package'
                    ? 'text-[#F5EFE8] border-[#9B322C]'
                    : 'bg-white/80 text-[#171513]/80 border-[#171513]/15 hover:text-[#171513]'
                }`}
              >
                {activeCategory === 'package' ? (
                  <motion.span
                    layoutId="gift-category-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="absolute inset-0 rounded-xl bg-[#9B322C]"
                  />
                ) : (
                  hoveredCategory === 'package' && (
                    <motion.span
                      layoutId="gift-category-hover-glass"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="absolute inset-0 liquid-glass-light rounded-xl"
                    />
                  )
                )}
                <Package className="w-4 h-4 relative z-10" />
                <span className="relative z-10">Gift Experiences (Packages)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory('service')}
                onMouseEnter={() => setHoveredCategory('service')}
                className={`relative liquid-hover rounded-xl inline-flex items-center gap-2 px-5 py-3 text-xs tracking-[0.15em] uppercase border transition-colors ${
                  activeCategory === 'service'
                    ? 'text-[#F5EFE8] border-[#9B322C]'
                    : 'bg-white/80 text-[#171513]/80 border-[#171513]/15 hover:text-[#171513]'
                }`}
              >
                {activeCategory === 'service' ? (
                  <motion.span
                    layoutId="gift-category-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="absolute inset-0 rounded-xl bg-[#9B322C]"
                  />
                ) : (
                  hoveredCategory === 'service' && (
                    <motion.span
                      layoutId="gift-category-hover-glass"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="absolute inset-0 liquid-glass-light rounded-xl"
                    />
                  )
                )}
                <Sparkles className="w-4 h-4 relative z-10" />
                <span className="relative z-10">Gift a Service</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory('voucher')}
                onMouseEnter={() => setHoveredCategory('voucher')}
                className={`relative liquid-hover rounded-xl inline-flex items-center gap-2 px-5 py-3 text-xs tracking-[0.15em] uppercase border transition-colors ${
                  activeCategory === 'voucher'
                    ? 'text-[#F5EFE8] border-[#9B322C]'
                    : 'bg-white/80 text-[#171513]/80 border-[#171513]/15 hover:text-[#171513]'
                }`}
              >
                {activeCategory === 'voucher' ? (
                  <motion.span
                    layoutId="gift-category-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className="absolute inset-0 rounded-xl bg-[#9B322C]"
                  />
                ) : (
                  hoveredCategory === 'voucher' && (
                    <motion.span
                      layoutId="gift-category-hover-glass"
                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                      className="absolute inset-0 liquid-glass-light rounded-xl"
                    />
                  )
                )}
                <Gift className="w-4 h-4 relative z-10" />
                <span className="relative z-10">Gift a Voucher (PKR Value)</span>
              </button>
            </div>

            {/* Category B: Gift Experiences (Bundle Packages) */}
            {activeCategory === 'package' && (
              <div className="space-y-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
                      Gift Packages · G-10 &amp; F-6
                    </p>
                    <h2 className="font-serif-editorial text-3xl sm:text-5xl text-[#171513]">
                      Salon Gift Packages
                    </h2>
                    <p className="text-sm text-[#171513]/75">
                      Thoughtfully paired hair, makeup, skin, and nail visits ready to gift. Contact your preferred branch to confirm final package pricing before payment.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {PROPOSED_GIFT_PACKAGES.map((pkg) => (
                    <article
                      key={pkg.id}
                      className="group liquid-card-hover bg-white border border-[#171513]/12 flex flex-col justify-between hover:-translate-y-1 hover:shadow-[0_20px_42px_-24px_rgba(23,21,19,0.28)]"
                    >
                      <div>
                        <div className="aspect-[16/10] bg-[#171513] overflow-hidden relative">
                          <SafeImage
                            src={pkg.imageUrl}
                            alt={pkg.name}
                            fallbackTitle={pkg.name}
                            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        </div>
                        <div className="p-6 sm:p-8 space-y-4">
                          <p className="text-xs tracking-[0.16em] uppercase text-[#9B322C]">
                            {pkg.subtitle}
                          </p>
                          <h3 className="font-serif-editorial text-3xl text-[#171513]">
                            {pkg.name}
                          </h3>
                          <p className="text-sm leading-relaxed text-[#171513]/75">
                            {pkg.description}
                          </p>
                          <div className="pt-2 border-t border-[#171513]/10 space-y-2">
                            <p className="text-xs tracking-[0.15em] uppercase text-[#A99586]">
                              Included Services
                            </p>
                            <ul className="space-y-1.5 text-sm text-[#171513]/85">
                              {pkg.includedServices.map((item) => (
                                <li
                                  key={item}
                                  className="flex items-start gap-2"
                                >
                                  <Check className="w-4 h-4 text-[#9B322C] mt-0.5 shrink-0" />
                                  <span>{item}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>

                      <div className="px-6 sm:px-8 pb-6 sm:pb-8 pt-4 border-t border-[#171513]/10 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                            Package Price
                          </p>
                          <p className="font-serif-editorial text-2xl text-[#171513] tabular-nums">
                            {pkg.priceAmount > 0
                              ? formatPkr(pkg.priceAmount)
                              : 'Price on consultation'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => choosePackageAsGift(pkg.id)}
                          className="min-h-[46px] px-6 py-3 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium whitespace-nowrap"
                        >
                          <span className="relative z-10">Select This Package</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Category A: Gift a Service */}
            {activeCategory === 'service' && (
              <div className="space-y-8">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
                    Individual Salon Services
                  </p>
                  <h2 className="font-serif-editorial text-3xl sm:text-5xl text-[#171513]">
                    Gift a Service
                  </h2>
                  <p className="text-sm text-[#171513]/75">
                    Choose an individual service from our menu. Approved prices are shown below; services without a published price are marked Price on consultation.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {services.map((srv) => {
                    const { amount, displayLabel } = resolveGiftServicePrice(
                      srv,
                      showPrices,
                    );
                    return (
                      <article
                        key={srv.id}
                        className="group liquid-card-hover bg-white border border-[#171513]/12 flex flex-col justify-between hover:-translate-y-1 hover:shadow-[0_20px_42px_-24px_rgba(23,21,19,0.28)]"
                      >
                        <div>
                          <div className="aspect-[4/3] bg-[#171513] overflow-hidden">
                            <SafeImage
                              src={srv.imageUrl}
                              alt={srv.name}
                              fallbackTitle={srv.name}
                              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                            />
                          </div>
                          <div className="p-6 space-y-3">
                            <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                              {srv.category}
                            </p>
                            <h3 className="font-serif-editorial text-2xl text-[#171513]">
                              {srv.name}
                            </h3>
                            <p className="text-sm leading-relaxed text-[#171513]/75">
                              {srv.shortDescription}
                            </p>
                          </div>
                        </div>

                        <div className="px-6 pb-6 pt-4 border-t border-[#171513]/10 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-[10px] tracking-[0.14em] uppercase text-[#A99586]">
                              {amount > 0 ? 'Price' : 'Pricing'}
                            </p>
                            <p className="text-sm font-semibold text-[#171513] tabular-nums">
                              {displayLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => chooseServiceAsGift(srv.id)}
                            className="min-h-[42px] px-4 py-2.5 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.14em] uppercase font-medium whitespace-nowrap"
                          >
                            <span className="relative z-10">Select as a Gift</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Category C: Fixed-Value Gift Voucher */}
            {activeCategory === 'voucher' && (
              <div className="space-y-8 max-w-4xl">
                <div className="space-y-2">
                  <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
                    Flexible Gift Credit
                  </p>
                  <h2 className="font-serif-editorial text-3xl sm:text-5xl text-[#171513]">
                    Gift a Value Voucher
                  </h2>
                  <p className="text-sm text-[#171513]/75">
                    Allow your recipient to choose their preferred hair, makeup, skin, or nail experience. Redeemable towards eligible salon services, subject to the salon&apos;s eventual voucher policy.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {FIXED_VOUCHER_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => chooseVoucherAmount(amt)}
                      className="liquid-glass-light liquid-hover rounded-xl text-left border border-[#171513]/15 p-6 hover:border-[#9B322C] group space-y-3"
                    >
                      <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586] relative z-10">
                        Gift Voucher
                      </p>
                      <p className="font-serif-editorial text-3xl text-[#171513] tabular-nums group-hover:text-[#9B322C] transition-colors relative z-10">
                        {formatPkr(amt)}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase text-[#9B322C] relative z-10">
                        <span>Select Voucher</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                      </span>
                    </button>
                  ))}
                </div>

                {/* Custom Amount Card */}
                <div className="bg-[#E8D5C4] border border-[#171513]/15 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                  <div className="space-y-2 flex-1">
                    <label className="block text-xs tracking-[0.16em] uppercase text-[#171513]">
                      Or Enter Custom Amount (PKR 2,500 – PKR 200,000)
                    </label>
                    <input
                      type="number"
                      min={2500}
                      max={200000}
                      step={500}
                      value={customVoucherAmount}
                      onChange={(e) => setCustomVoucherAmount(e.target.value)}
                      className="w-full sm:max-w-xs h-12 px-4 bg-white border border-[#171513]/20 text-base tabular-nums focus:outline-none focus:border-[#9B322C]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={
                      parsedCustomAmount < 2500 || parsedCustomAmount > 200000
                    }
                    onClick={() => chooseVoucherAmount(parsedCustomAmount)}
                    className="btn-luxury min-h-[48px] px-7 py-3 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium hover:bg-[#9B322C] disabled:opacity-40 whitespace-nowrap"
                  >
                    Select Custom Voucher
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* STEP 2: GIFT PERSONALISATION + LIVE VOUCHER PREVIEW */}
        {step === 'personalise' && selection && (
          <motion.div
            key="gift-step-personalise"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="space-y-8"
          >
            <button
              type="button"
              onClick={() => setStep('select')}
              className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#171513]/70 hover:text-[#9B322C]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change Gift Selection</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-6 bg-white border border-[#171513]/12 p-6 sm:p-8 space-y-6">
                <div className="space-y-1">
                  <p className="text-xs tracking-[0.18em] uppercase text-[#9B322C]">
                    Step 2 · Personalisation
                  </p>
                  <h2 className="font-serif-editorial text-3xl text-[#171513]">
                    Personalise Your Gift
                  </h2>
                  <p className="text-sm text-[#171513]/70">
                    Selected: <span className="font-medium text-[#171513]">{selection.title}</span> (
                    {selection.priceAmount > 0
                      ? formatPkr(selection.priceAmount)
                      : 'Price on consultation'}
                    )
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                      Purchaser&apos;s Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={personalisation.purchaserName}
                      onChange={(e) =>
                        setPersonalisation({
                          ...personalisation,
                          purchaserName: e.target.value,
                        })
                      }
                      placeholder="Your full name"
                      className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                      Recipient&apos;s Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={personalisation.recipientName}
                      onChange={(e) =>
                        setPersonalisation({
                          ...personalisation,
                          recipientName: e.target.value,
                        })
                      }
                      placeholder="Recipient's name"
                      className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                      Purchaser Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={personalisation.purchaserPhone}
                      onChange={(e) =>
                        setPersonalisation({
                          ...personalisation,
                          purchaserPhone: e.target.value,
                        })
                      }
                      placeholder="+92 3XX XXXXXXX"
                      className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                      Purchaser Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={personalisation.purchaserEmail}
                      onChange={(e) =>
                        setPersonalisation({
                          ...personalisation,
                          purchaserEmail: e.target.value,
                        })
                      }
                      placeholder="you@example.com"
                      className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                      Recipient Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={personalisation.recipientEmail}
                      onChange={(e) =>
                        setPersonalisation({
                          ...personalisation,
                          recipientEmail: e.target.value,
                        })
                      }
                      placeholder="recipient@example.com"
                      className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                      Occasion *
                    </label>
                    <select
                      value={personalisation.occasion}
                      onChange={(e) =>
                        setPersonalisation({
                          ...personalisation,
                          occasion: e.target.value as GiftOccasion,
                        })
                      }
                      className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm bg-white focus:outline-none focus:border-[#9B322C]"
                    >
                      {GIFT_OCCASIONS.map((occ) => (
                        <option key={occ} value={occ}>
                          {occ}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                    Personal Gift Message *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={personalisation.message}
                    onChange={(e) =>
                      setPersonalisation({
                        ...personalisation,
                        message: e.target.value,
                      })
                    }
                    placeholder="Write your personal note to appear on the gift voucher..."
                    className="w-full p-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                  />
                </div>

                {/* Format Selection */}
                <div className="space-y-2">
                  <p className="text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                    Voucher Format *
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          value: 'digital',
                          title: 'Digital Gift Voucher',
                          desc: 'Printable & downloadable digital card',
                        },
                        {
                          value: 'printed',
                          title: 'Printed Gift Voucher',
                          desc: 'Printed voucher ready for pickup at G-10 or F-6',
                        },
                      ] as Array<{
                        value: VoucherFormat;
                        title: string;
                        desc: string;
                      }>
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setPersonalisation({
                            ...personalisation,
                            format: opt.value,
                          })
                        }
                        className={`text-left p-4 rounded-xl border liquid-hover ${
                          personalisation.format === opt.value
                            ? 'liquid-glass-blush border-[#9B322C]'
                            : 'border-[#171513]/15 hover:border-[#171513]/50 bg-white'
                        }`}
                      >
                        <p className="text-sm font-medium text-[#171513] relative z-10">
                          {opt.title}
                        </p>
                        <p className="text-xs text-[#171513]/70 mt-0.5 relative z-10">
                          {opt.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    disabled={!personalisationValid}
                    onClick={() => {
                      setStep('review');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="min-h-[48px] px-7 py-3 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium disabled:opacity-40"
                  >
                    <span className="relative z-10">Review Gift Order</span>
                  </button>
                </div>
              </div>

              {/* Live Preview Column */}
              <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-28">
                <p className="text-xs tracking-[0.18em] uppercase text-[#A99586]">
                  Live Gift Voucher Preview
                </p>
                <GiftVoucherCard
                  selection={selection}
                  personalisation={personalisation}
                  voucherCode={previewVoucherCode}
                />
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 3: REVIEW ORDER */}
        {step === 'review' && selection && (
          <motion.div
            key="gift-step-review"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="max-w-4xl mx-auto space-y-8"
          >
            <button
              type="button"
              onClick={() => setStep('personalise')}
              className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#171513]/70 hover:text-[#9B322C]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Edit Personalisation</span>
            </button>

            <div className="bg-white border border-[#171513]/12 p-6 sm:p-10 space-y-8">
              <div className="space-y-1">
                <p className="text-xs tracking-[0.18em] uppercase text-[#9B322C]">
                  Step 3 · Review Order
                </p>
                <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#171513]">
                  Review Your Gift Summary
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#F5EFE8] border border-[#171513]/10 p-6 text-sm">
                <div className="space-y-3">
                  <div>
                    <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                      Selected Gift
                    </p>
                    <p className="font-medium text-[#171513] mt-0.5">
                      {selection.title}
                    </p>
                    <p className="text-xs text-[#171513]/70">
                      {selection.subtitle}
                    </p>
                  </div>
                  {selection.includedItems && (
                    <ul className="text-xs text-[#171513]/80 space-y-1 pt-1">
                      {selection.includedItems.map((inc) => (
                        <li key={inc}>· {inc}</li>
                      ))}
                    </ul>
                  )}
                  <div>
                    <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                      Format &amp; Occasion
                    </p>
                    <p className="text-[#171513] mt-0.5">
                      {personalisation.format === 'printed'
                        ? 'Printed Gift Voucher'
                        : 'Digital Gift Voucher'}{' '}
                      · {personalisation.occasion}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                      Recipient
                    </p>
                    <p className="font-medium text-[#171513] mt-0.5">
                      {personalisation.recipientName}
                    </p>
                    {personalisation.recipientEmail && (
                      <p className="text-xs text-[#171513]/70">
                        {personalisation.recipientEmail}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                      Purchaser Contact
                    </p>
                    <p className="text-[#171513] mt-0.5">
                      {personalisation.purchaserName}
                    </p>
                    <p className="text-xs text-[#171513]/70 tabular-nums">
                      {personalisation.purchaserPhone} ·{' '}
                      {personalisation.purchaserEmail}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#171513]/12 flex items-baseline justify-between">
                    <span className="text-xs tracking-[0.15em] uppercase text-[#A99586]">
                      Order Total
                    </span>
                    <span className="font-serif-editorial text-3xl text-[#9B322C] tabular-nums">
                      {selection.priceAmount > 0
                        ? formatPkr(selection.priceAmount)
                        : 'Price on consultation'}
                    </span>
                  </div>
                </div>
              </div>

              <GiftVoucherCard
                selection={selection}
                personalisation={personalisation}
                voucherCode={previewVoucherCode}
              />

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setStep('payment');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="min-h-[48px] px-8 py-3.5 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium"
                >
                  <span className="relative z-10">Proceed to Payment Options</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 4: PAYMENT OPTIONS (ONLINE DEMO VS CASH PENDING) */}
        {step === 'payment' && selection && (
          <motion.div
            key="gift-step-payment"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="max-w-4xl mx-auto space-y-8"
          >
            <button
              type="button"
              onClick={() => setStep('review')}
              className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#171513]/70 hover:text-[#9B322C]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Order Review</span>
            </button>

            <div className="bg-white border border-[#171513]/12 p-6 sm:p-10 space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#171513]/10 pb-6">
                <div>
                  <p className="text-xs tracking-[0.18em] uppercase text-[#9B322C]">
                    Step 4 · Payment Method
                  </p>
                  <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#171513] mt-1">
                    Select How You Would Like to Pay
                  </h2>
                </div>
                <p className="sm:text-right">
                  <span className="block text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                    Total Order Amount
                  </span>
                  <span className="block font-serif-editorial text-3xl text-[#171513] tabular-nums">
                    {selection.priceAmount > 0
                      ? formatPkr(selection.priceAmount)
                      : 'Price on consultation'}
                  </span>
                </p>
              </div>

              <PaymentCheckoutSection
                orderType={giftOrderType}
                orderRefPreview={draftOrderRef}
                breakdown={giftBreakdown}
                flow={paymentFlow}
                selectedProviderId={paymentProviderId}
                onSelectFlow={(nextFlow) => {
                  setPaymentFlow(nextFlow);
                  setOnlineOutcomeError(null);
                }}
                onSelectProvider={(nextProvider) => {
                  setPaymentProviderId(nextProvider);
                  setOnlineOutcomeError(null);
                }}
                onSimulateOnlineOutcome={(outcome) =>
                  completeSimulatedOrder('online', paymentProviderId, outcome)
                }
                onSubmitCashOrder={() =>
                  completeSimulatedOrder(
                    'cash_at_salon',
                    'cash_salon',
                    'awaiting_cash',
                  )
                }
                onlineStatusPreview={onlineStatusPreview}
                outcomeError={onlineOutcomeError}
                salonAddress={
                  settings?.address ||
                  'G-10 (Centre Power Market) or F-6 Markaz, Islamabad'
                }
                primaryOnlineLabel="Save Voucher Request"
                primaryPendingLabel="Hold Pending Confirmation"
                primaryCashLabel="Pay at Salon (Save Request)"
              />
            </div>
          </motion.div>
        )}

        {/* STEP 5: ORDER CONFIRMATION */}
        {step === 'confirmed' && orderResult && (
          <motion.div
            key="gift-step-confirmed"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            className="max-w-4xl mx-auto space-y-8"
          >
            <div className="bg-white border border-[#171513]/12 p-6 sm:p-10 space-y-8 print:border-0 print:p-0">
              {/* Honest Confirmation Notice */}
              <div className="p-4 bg-[#E8D5C4]/70 border border-[#171513]/15 text-xs sm:text-sm text-[#171513] leading-relaxed print:hidden">
                <strong className="font-medium">Payment Notice:</strong>{' '}
                Online card and wallet payments are not charged on this website. Please confirm and complete payment directly with our G-10 (0333 4113322) or F-6 (0331 4113322) branch to activate your voucher.
              </div>

              {/* Status Banner */}
              <div className="space-y-2 print:hidden">
                <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
                  Status · {orderResult.paymentStatus}
                </p>
                <h2 className="font-serif-editorial text-3xl sm:text-5xl text-[#171513]">
                  {orderResult.paymentStatus === 'Awaiting Cash Payment'
                    ? 'Gift Voucher Request — Pay at Salon'
                    : orderResult.paymentStatus === 'Pending'
                      ? 'Gift Voucher Request — Pending Confirmation'
                      : orderResult.paymentStatus === 'Refunded'
                        ? 'Gift Voucher Request — Refunded'
                        : 'Gift Voucher Summary Ready'}
                </h2>

                {orderResult.paymentStatus === 'Awaiting Cash Payment' && (
                  <p className="text-sm leading-relaxed text-[#171513]/85 pt-2">
                    Your gift voucher preview is ready. Visit our G-10 or F-6 branch or message us on WhatsApp to complete payment and activate your voucher code.
                  </p>
                )}
              </div>

              {/* Modular Payment Summary */}
              <div className="print:hidden">
                <PaymentOrderSummaryCard
                  order={orderResult.paymentOrder}
                  onSimulateRefund={handleSimulateOrderRefund}
                  onSimulatePaidFromPending={handleCompletePendingOrder}
                />
              </div>

              {/* Recipient & Gift Details Grid */}
              <div className="bg-[#F5EFE8] border border-[#171513]/10 p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-sm print:hidden">
                <div>
                  <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                    Purchaser
                  </p>
                  <p className="font-medium mt-0.5">
                    {orderResult.personalisation.purchaserName}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                    Recipient
                  </p>
                  <p className="font-medium mt-0.5">
                    {orderResult.personalisation.recipientName}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                    Gifted Selection
                  </p>
                  <p className="font-medium mt-0.5">
                    {orderResult.selection.title}
                  </p>
                </div>
                <div className="sm:col-span-2 lg:col-span-3 pt-3 border-t border-[#171513]/10">
                  <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                    Personal Gift Message
                  </p>
                  <p className="italic mt-1 text-[#171513]/85">
                    &ldquo;{orderResult.personalisation.message}&rdquo;
                  </p>
                </div>
              </div>

              {/* Printable / Downloadable Gift Voucher */}
              <div className="space-y-3">
                <p className="text-xs tracking-[0.18em] uppercase text-[#A99586] print:hidden">
                  Digital Voucher Preview
                </p>
                <GiftVoucherCard
                  selection={orderResult.selection}
                  personalisation={orderResult.personalisation}
                  voucherCode={orderResult.voucherCode}
                  paymentStatus={orderResult.paymentStatus}
                  expiryPlaceholder={orderResult.expiryPlaceholder}
                  showActions
                />
              </div>

              <div className="pt-4 border-t border-[#171513]/10 flex flex-wrap items-center justify-between gap-4 print:hidden">
                <button
                  type="button"
                  onClick={resetGiftFlow}
                  className="editorial-link-underline text-xs tracking-[0.16em] uppercase text-[#9B322C] hover:text-[#171513]"
                >
                  Create Another Gift Voucher
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="editorial-link-underline text-xs tracking-[0.16em] uppercase text-[#171513]/75 hover:text-[#171513]"
                >
                  Return to Salon Home
                </button>
              </div>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </section>
    </div>
  );
}

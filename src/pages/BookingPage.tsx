import { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Award,
  CalendarCheck,
  CalendarPlus,
  Check,
  Clock,
  Layers,
  MessageCircle,
  Package,
  Plus,
  Search,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSalon } from '../context/SalonContext';
import {
  LUXURY_EASE,
  LiquidGlass,
  LiveAmbientBackground,
} from '../components/MotionPrimitives';
import { formatTimeDisplay } from '../lib/api';
import { checkAvailability, createSalonBooking } from '../lib/salon-db';
import { INITIAL_LOYALTY_CONFIG } from '../data/loyaltyData';
import { getBranchById, SALON_BRANCHES } from '../data/salonBranches';
import { BookingCalendar } from '../components/BookingCalendar';
import { SafeImage } from '../components/SafeImage';
import { OtpLookupGate } from '../components/OtpLookupGate';
import {
  PaymentCheckoutSection,
  PaymentOrderSummaryCard,
} from '../components/PaymentCheckoutSection';
import {
  PROPOSED_GIFT_PACKAGES,
  PACKAGE_SERVICE_SLUGS,
  formatPkr,
  resolveGiftServicePrice,
} from '../data/giftData';
import {
  calculatePaymentBreakdown,
  createPaymentOrder,
  executeDemoPaymentOutcome,
  generateOrderReference,
} from '../lib/payments';
import type {
  DemoPaymentOutcome,
  PaymentFlow,
  PaymentOrder,
  PaymentOrderType,
  PaymentProviderId,
  PaymentStatus,
} from '../types/payment';
import type {
  BlockedDate,
  BookingDetailsMetadata,
  BookingSelectionType,
  BranchId,
  SalonService,
  StaffMember,
  WorkingHour,
} from '../types';
import type { GiftPackage } from '../types/gifts';

const EMPTY_SERVICES: SalonService[] = [];
const EMPTY_STAFF: StaffMember[] = [];
const EMPTY_WORKING_HOURS: WorkingHour[] = [];
const EMPTY_BLOCKED_DATES: BlockedDate[] = [];

interface AvailabilitySlot {
  time: string;
  endTime: string;
  available: boolean;
}

interface AvailabilityResponse {
  date: string;
  durationMinutes: number;
  isOpen: boolean;
  reason: string | null;
  slots: AvailabilitySlot[];
}

interface BookingConfirmation {
  booking: {
    bookingRef: string;
    branchId?: BranchId;
    branchName?: string;
    serviceId: number;
    serviceName: string;
    staffName: string | null;
    appointmentDate: string;
    startTime: string;
    endTime: string;
    durationMinutes: number;
    bookingType?: string;
    serviceDetails?: string | null;
    estimatedTotal?: number | null;
    status: string;
  };
  whatsappUrl: string | null;
  calendarDownloadUrl: string;
}

type SelectionTab = 'services' | 'packages' | 'custom_package';

function parseServiceDetails(raw?: string | null): BookingDetailsMetadata | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as BookingDetailsMetadata;
  } catch {
    return null;
  }
}

export function BookingPage() {
  const { data, preselectedServiceSlug, setPreselectedServiceSlug, navigate } =
    useSalon();

  const services = data?.services ?? EMPTY_SERVICES;
  const staff = data?.staff ?? EMPTY_STAFF;
  const workingHours = data?.workingHours ?? EMPTY_WORKING_HOURS;
  const blockedDates = data?.blockedDates ?? EMPTY_BLOCKED_DATES;
  const settings = data?.settings;
  const showPrices = Boolean(settings?.showPrices);

  const [mode, setMode] = useState<'new' | 'manage'>('new');
  const [step, setStep] = useState<number>(1);
  const [selectedBranchId, setSelectedBranchId] = useState<BranchId | null>(null);
  const selectedBranch = useMemo(
    () => (selectedBranchId ? getBranchById(selectedBranchId) : null),
    [selectedBranchId],
  );

  // Enhanced service & package selection state
  const [selectionTab, setSelectionTab] = useState<SelectionTab>('services');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [serviceSearch, setServiceSearch] = useState<string>('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<GiftPackage | null>(
    null,
  );
  const [customPackageName, setCustomPackageName] = useState<string>('');

  const [selectedStaffId, setSelectedStaffId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(
    null,
  );
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(
    null,
  );
  const [paymentFlow, setPaymentFlow] = useState<PaymentFlow>('online');
  const [paymentProviderId, setPaymentProviderId] =
    useState<PaymentProviderId>('safepay');
  const [onlineStatusPreview, setOnlineStatusPreview] =
    useState<PaymentStatus>('Pending');
  const [paymentOutcomeError, setPaymentOutcomeError] = useState<string | null>(
    null,
  );
  const [confirmedPaymentOrder, setConfirmedPaymentOrder] =
    useState<PaymentOrder | null>(null);
  const [orderRefSeeds, setOrderRefSeeds] = useState<{
    appointment: string;
    package: string;
  }>(() => ({
    appointment: generateOrderReference('appointment'),
    package: generateOrderReference('package'),
  }));

  // Digital stamp card rules from admin
  const loyaltyConfig = data?.loyalty?.config || INITIAL_LOYALTY_CONFIG;
  const stampMinSpend = loyaltyConfig.stampMinSpendPkr ?? 3000;
  const stampReward1Count = loyaltyConfig.stampReward1Count ?? 5;
  const stampReward1Label =
    loyaltyConfig.stampReward1Label || 'Free hair wash and blow-dry';
  const stampReward2Count = loyaltyConfig.stampReward2Count ?? 10;
  const stampReward2Label =
    loyaltyConfig.stampReward2Label || 'Free manicure or pedicure';
  const [joinStampCardNote, setJoinStampCardNote] = useState(false);

  // Preselect service when navigating from a service card or detail page
  useEffect(() => {
    if (!services.length || !preselectedServiceSlug) return;
    const matched = services.find((s) => s.slug === preselectedServiceSlug);
    if (matched) {
      setSelectionTab('services');
      setSelectedPackage(null);
      setSelectedServiceIds((prev) =>
        prev.includes(matched.id) ? prev : [...prev, matched.id],
      );
      setPreselectedServiceSlug(null);
    }
  }, [services, preselectedServiceSlug, setPreselectedServiceSlug]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ['All', ...unique];
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return services.filter((s) => {
      if (activeCategory !== 'All' && s.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q)
      );
    });
  }, [services, activeCategory, serviceSearch]);

  const selectedServices: SalonService[] = useMemo(() => {
    return selectedServiceIds
      .map((id) => services.find((s) => s.id === id))
      .filter((s): s is SalonService => Boolean(s));
  }, [services, selectedServiceIds]);

  const resolvePackageServiceIds = (pkg: GiftPackage): number[] => {
    const mapping = PACKAGE_SERVICE_SLUGS[pkg.id];
    if (!mapping || services.length === 0) {
      return services[0] ? [services[0].id] : [];
    }
    const matched = mapping.slugs
      .map((slug) => services.find((s) => s.slug === slug)?.id)
      .filter((id): id is number => Boolean(id));
    if (matched.length > 0) return matched;
    return services[0] ? [services[0].id] : [];
  };

  // Compute active booking selection summary
  const activeBookingType: BookingSelectionType = useMemo(() => {
    if (selectionTab === 'packages' && selectedPackage) return 'package';
    if (selectionTab === 'custom_package') return 'custom_package';
    return selectedServices.length > 1 ? 'multiple' : 'single';
  }, [selectionTab, selectedPackage, selectedServices.length]);

  const effectiveServiceIds: number[] = useMemo(() => {
    if (selectionTab === 'packages' && selectedPackage) {
      return resolvePackageServiceIds(selectedPackage);
    }
    return selectedServiceIds;
  }, [selectionTab, selectedPackage, selectedServiceIds, services]);

  const combinedDurationMinutes: number = useMemo(() => {
    if (selectionTab === 'packages' && selectedPackage) {
      return PACKAGE_SERVICE_SLUGS[selectedPackage.id]?.durationMinutes ?? 180;
    }
    return selectedServices.reduce(
      (sum, s) => sum + s.bookingDurationMinutes,
      0,
    );
  }, [selectionTab, selectedPackage, selectedServices]);

  const pricingSummary = useMemo(() => {
    if (selectionTab === 'packages' && selectedPackage) {
      return {
        totalAmount: selectedPackage.priceAmount,
        hasUnapprovedPricing: selectedPackage.priceAmount === 0,
        itemBreakdown: [] as Array<{
          service: SalonService;
          amount: number;
          displayLabel: string;
          isFree: boolean;
        }>,
      };
    }
    const itemBreakdown = selectedServices.map((service) => {
      const resolved = resolveGiftServicePrice(service, showPrices);
      return {
        service,
        amount: resolved.amount,
        displayLabel: resolved.displayLabel,
        isFree: resolved.isFree,
      };
    });
    const totalAmount = itemBreakdown.reduce((sum, item) => sum + item.amount, 0);
    const hasUnapprovedPricing = itemBreakdown.some(
      (item) => item.amount === 0 && !item.isFree,
    );
    return { totalAmount, hasUnapprovedPricing, itemBreakdown };
  }, [selectionTab, selectedPackage, selectedServices, showPrices]);

  const qualifiesForStamp = pricingSummary.totalAmount >= stampMinSpend;

  const bookingOrderType: PaymentOrderType =
    activeBookingType === 'package' || activeBookingType === 'custom_package'
      ? 'package'
      : 'appointment';

  const bookingOrderRefPreview =
    bookingOrderType === 'package'
      ? orderRefSeeds.package
      : orderRefSeeds.appointment;

  const bookingPaymentBreakdown = useMemo(() => {
    if (activeBookingType === 'package' && selectedPackage) {
      return calculatePaymentBreakdown([
        {
          id: selectedPackage.id,
          name: selectedPackage.name,
          category: 'Salon Package',
          quantity: 1,
          unitAmountPkr: selectedPackage.priceAmount,
          isEstimatedPricing: selectedPackage.priceAmount === 0,
          durationMinutes: combinedDurationMinutes,
        },
      ]);
    }
    return calculatePaymentBreakdown(
      pricingSummary.itemBreakdown.map(({ service, amount, isFree }) => ({
        id: `srv-${service.id}`,
        name: service.name,
        category: service.category,
        quantity: 1,
        unitAmountPkr: amount,
        isEstimatedPricing: amount === 0 && !isFree,
        durationMinutes: service.bookingDurationMinutes,
      })),
    );
  }, [
    activeBookingType,
    selectedPackage,
    combinedDurationMinutes,
    pricingSummary.itemBreakdown,
  ]);

  const canProceedFromStep1 = useMemo(() => {
    if (!selectedBranchId) return false;
    if (selectionTab === 'packages') {
      return Boolean(selectedPackage) && effectiveServiceIds.length > 0;
    }
    if (selectionTab === 'custom_package') {
      return selectedServices.length >= 2;
    }
    return selectedServices.length >= 1;
  }, [
    selectedBranchId,
    selectionTab,
    selectedPackage,
    effectiveServiceIds.length,
    selectedServices.length,
  ]);

  const selectedStaff = useMemo(
    () => staff.find((m) => m.id === selectedStaffId) || null,
    [staff, selectedStaffId],
  );

  const showStaffStep =
    Boolean(settings?.allowStaffSelection) && staff.length > 0;

  const toggleServiceSelection = (id: number) => {
    setSelectedPackage(null);
    setSelectedTime('');
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectPackage = (pkg: GiftPackage) => {
    setSelectedPackage(pkg);
    setSelectedTime('');
  };

  const handleSwitchSelectionTab = (nextTab: SelectionTab) => {
    setSelectionTab(nextTab);
    setSelectedTime('');
    if (nextTab === 'packages') {
      // Keep any selectedPackage if already picked
      return;
    }
    if (selectedPackage) {
      setSelectedPackage(null);
    }
  };

  // Fetch branch-specific availability whenever branch, services, staff, or date changes
  useEffect(() => {
    if (!selectedBranchId || effectiveServiceIds.length === 0 || !selectedDate) {
      setAvailability((prev) => (prev === null ? prev : null));
      return;
    }

    let cancelled = false;
    setLoadingSlots(true);
    setSlotsError(null);

    checkAvailability({
      date: selectedDate,
      branchId: selectedBranchId,
      durationMinutes: Math.max(15, combinedDurationMinutes),
      staffId: selectedStaffId,
      workingHours,
      blockedDates,
      staff,
    })
      .then((res) => {
        if (!cancelled) {
          setAvailability(res);
          if (
            selectedTime &&
            !res.slots.some((s) => s.time === selectedTime && s.available)
          ) {
            setSelectedTime('');
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSlotsError(
            err instanceof Error ? err.message : 'Unable to load available times',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    selectedBranchId,
    effectiveServiceIds,
    combinedDurationMinutes,
    selectedStaffId,
    selectedDate,
    workingHours,
    blockedDates,
    staff,
  ]);

  const handleConfirmBooking = async (
    targetFlow: PaymentFlow = paymentFlow,
    targetProviderId: PaymentProviderId = paymentProviderId,
    targetOutcome: DemoPaymentOutcome = targetFlow === 'cash_at_salon'
      ? 'awaiting_cash'
      : 'pending',
  ) => {
    if (
      !selectedBranchId ||
      effectiveServiceIds.length === 0 ||
      !selectedDate ||
      !selectedTime ||
      !data
    ) {
      return;
    }

    setSubmitError(null);
    setPaymentOutcomeError(null);

    const draftOrder = createPaymentOrder({
      orderType: bookingOrderType,
      providerId: targetProviderId,
      flow: targetFlow,
      items: bookingPaymentBreakdown.lineItems,
      customer: {
        fullName: customerName,
        phone: customerPhone,
        email: customerEmail,
      },
      metadata: {
        branchId: selectedBranchId,
        bookingType: activeBookingType,
        appointmentDate: selectedDate,
        startTime: selectedTime,
      },
    });
    const settledOrder = executeDemoPaymentOutcome(draftOrder, targetOutcome);

    setSubmitting(true);
    try {
      const activeNotes = joinStampCardNote
        ? `${notes.trim() ? `${notes.trim()} · ` : ''}[Interested in Digital Stamp Card]`
        : notes;

      const result = await createSalonBooking({
        branchId: selectedBranchId,
        serviceIds: effectiveServiceIds,
        bookingType: activeBookingType,
        packageTitle:
          activeBookingType === 'package' && selectedPackage
            ? selectedPackage.name
            : activeBookingType === 'custom_package'
              ? customPackageName.trim() || 'Custom Salon Package'
              : undefined,
        includedItems:
          activeBookingType === 'package' && selectedPackage
            ? selectedPackage.includedServices
            : undefined,
        packagePriceAmount:
          activeBookingType === 'package' && selectedPackage
            ? selectedPackage.priceAmount
            : undefined,
        packageDurationMinutes:
          activeBookingType === 'package' && selectedPackage
            ? combinedDurationMinutes
            : undefined,
        staffId: selectedStaffId,
        appointmentDate: selectedDate,
        startTime: selectedTime,
        customerName,
        customerPhone,
        customerEmail,
        notes: activeNotes,
        catalog: data,
      });

      setConfirmedPaymentOrder({
        ...settledOrder,
        linkedEntityRef: result.booking.bookingRef,
      });
      setConfirmation(result);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not save your booking. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const detailsValid =
    customerName.trim().length >= 2 &&
    customerPhone.replace(/[^0-9]/g, '').length >= 7 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim());

  const stepLabels = showStaffStep
    ? ['Services', 'Specialist', 'Date & Time', 'Your Details', 'Review']
    : ['Services', 'Date & Time', 'Your Details', 'Review'];

  const activeVisualStep = (() => {
    if (showStaffStep) return step;
    if (step === 1) return 1;
    if (step === 3) return 2;
    if (step === 4) return 3;
    return 4;
  })();

  const resetForNewBooking = () => {
    setConfirmation(null);
    setConfirmedPaymentOrder(null);
    setPaymentOutcomeError(null);
    setOnlineStatusPreview('Pending');
    setOrderRefSeeds({
      appointment: generateOrderReference('appointment'),
      package: generateOrderReference('package'),
    });
    setStep(1);
    setSelectedTime('');
    setNotes('');
    setSubmitError(null);
  };

  const confirmationDetails = useMemo(
    () => parseServiceDetails(confirmation?.booking.serviceDetails),
    [confirmation],
  );

  const selectionSummaryLabel = useMemo(() => {
    if (activeBookingType === 'package' && selectedPackage) {
      return selectedPackage.name;
    }
    if (activeBookingType === 'custom_package') {
      const title = customPackageName.trim() || 'Custom Salon Package';
      return `${title} (${selectedServices.length} services)`;
    }
    if (selectedServices.length === 1) {
      return selectedServices[0].name;
    }
    if (selectedServices.length > 1) {
      return `${selectedServices.length} Selected Services`;
    }
    return 'Not selected yet';
  }, [activeBookingType, selectedPackage, customPackageName, selectedServices]);

  const exceedsSingleDayThreshold = combinedDurationMinutes > 420;

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      <section className="relative overflow-hidden bg-[#171513] text-[#F5EFE8] py-14 sm:py-20">
        <LiveAmbientBackground variant="dark" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="space-y-3 max-w-2xl"
          >
            <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
              Reservations
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-normal headline-balance">
              Book an Appointment
            </h1>
            <p className="text-sm sm:text-base text-[#E8D5C4]/85">
              Choose your branch first (G-10 or F-6), pick one or more services, and choose a time that suits you.
            </p>
          </motion.div>

          <div className="inline-flex liquid-glass-dark rounded-2xl p-1.5 gap-1 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`liquid-hover min-h-[44px] px-4 py-2.5 rounded-xl text-xs tracking-[0.14em] uppercase transition-colors whitespace-nowrap ${
                mode === 'new'
                  ? 'liquid-glass-crimson text-[#F5EFE8]'
                  : 'text-[#E8D5C4]/80 hover:text-[#F5EFE8]'
              }`}
            >
              <span className="relative z-10">New Booking</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('manage')}
              className={`liquid-hover min-h-[44px] px-4 py-2.5 rounded-xl text-xs tracking-[0.14em] uppercase transition-colors whitespace-nowrap ${
                mode === 'manage'
                  ? 'liquid-glass-crimson text-[#F5EFE8]'
                  : 'text-[#E8D5C4]/80 hover:text-[#F5EFE8]'
              }`}
            >
              <span className="relative z-10">Manage Booking</span>
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <AnimatePresence mode="wait">
        {mode === 'manage' ? (
          <motion.div
            key="manage-mode"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            className="max-w-3xl mx-auto"
          >
            <OtpLookupGate
              purpose="booking"
              heading="Check, Reschedule or Cancel a Booking"
              description="For your privacy, we do not show booking details from just a reference number or email. Verify first or message your branch on WhatsApp."
              whatsappContext="my booking"
            />
          </motion.div>
        ) : confirmation ? (
          /* Booking Confirmation */
          <motion.div
            key="booking-confirmed"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3, ease: LUXURY_EASE }}
            className="max-w-3xl mx-auto bg-white border border-[#171513]/12 p-8 sm:p-12 space-y-8 shadow-[0_18px_48px_-24px_rgba(23,21,19,0.28)]"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-[#9B322C] text-[#F5EFE8] flex items-center justify-center shrink-0">
                <CalendarCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
                  Reservation Recorded · Status: {confirmation.booking.status}
                </p>
                <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#171513]">
                  Thank You, {customerName}.
                </h2>
                <p className="text-sm text-[#171513]/75">
                  Your time slot request has been saved. Our {confirmation.booking.branchName || selectedBranch?.shortName || 'branch'} team will confirm it shortly.
                </p>
              </div>
            </div>

            <div className="bg-[#F5EFE8] border border-[#171513]/10 p-6 space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                    Branch
                  </p>
                  <p className="font-medium text-base text-[#171513] mt-0.5">
                    {confirmation.booking.branchName || selectedBranch?.shortName || 'G-10'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                    Booking Reference
                  </p>
                  <p className="font-medium text-base text-[#171513] tabular-nums mt-0.5">
                    {confirmation.booking.bookingRef}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                    Date &amp; Time Window
                  </p>
                  <p className="font-medium text-[#171513] tabular-nums mt-0.5">
                    {confirmation.booking.appointmentDate} ·{' '}
                    {formatTimeDisplay(confirmation.booking.startTime)} –{' '}
                    {formatTimeDisplay(confirmation.booking.endTime)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                    Selected Service
                  </p>
                  <p className="font-medium text-[#171513] mt-0.5">
                    {confirmation.booking.serviceName}
                  </p>
                </div>
              </div>

              {confirmationDetails && (
                <div className="pt-4 border-t border-[#171513]/10 space-y-2.5">
                  <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                    Services &amp; Pricing
                  </p>
                  {confirmationDetails.includedItems &&
                  confirmationDetails.includedItems.length > 0 ? (
                    <ul className="space-y-1 text-xs text-[#171513]/85">
                      {confirmationDetails.includedItems.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#9B322C]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="space-y-1.5 text-xs text-[#171513]/85">
                      {confirmationDetails.services.map((srv) => (
                        <li
                          key={srv.id}
                          className="flex items-center justify-between gap-4"
                        >
                          <span>
                            {srv.name}{' '}
                            <span className="text-[#A99586]">
                              (~{srv.durationMinutes} min)
                            </span>
                          </span>
                          <span className="tabular-nums font-medium">
                            {srv.isFree
                              ? 'Free'
                              : srv.priceAmount > 0
                                ? formatPkr(srv.priceAmount)
                                : 'Price on consultation'}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="pt-2 border-t border-[#171513]/10 flex items-center justify-between text-sm font-medium text-[#171513]">
                    <span>
                      Total ({confirmation.booking.durationMinutes} min)
                    </span>
                    <span className="tabular-nums text-[#9B322C]">
                      {confirmationDetails.estimatedTotal > 0
                        ? formatPkr(confirmationDetails.estimatedTotal)
                        : confirmationDetails.services.every((s) => s.isFree)
                          ? 'Free'
                          : 'Price on consultation'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {confirmedPaymentOrder && (
              <div className="space-y-3">
                <PaymentOrderSummaryCard order={confirmedPaymentOrder} />
              </div>
            )}

            <div className="space-y-4">
              {qualifiesForStamp && (
                <div className="rounded-2xl bg-[#E8D5C4]/65 border border-[#171513]/12 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[11px] tracking-[0.18em] uppercase text-[#9B322C] font-medium">
                      Digital Stamp Card
                    </p>
                    <p className="font-serif-editorial text-2xl text-[#171513]">
                      This visit qualifies for 1 digital stamp
                    </p>
                    <p className="text-xs text-[#171513]/75">
                      Share your mobile number at reception after payment. {stampReward1Count} stamps: {stampReward1Label}. {stampReward2Count} stamps: {stampReward2Label}.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/rewards')}
                    className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase hover:bg-[#9B322C] transition-colors whitespace-nowrap"
                  >
                    <Award className="w-4 h-4" />
                    <span>See Stamp Card</span>
                  </button>
                </div>
              )}

              <p className="text-xs tracking-[0.16em] uppercase text-[#A99586]">
                Confirmation &amp; Reminder Options
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href={confirmation.calendarDownloadUrl}
                  download={`${confirmation.booking.bookingRef}.ics`}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.15em] uppercase hover:bg-[#9B322C] transition-colors"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Add to Calendar (.ics)</span>
                </a>
                {confirmation.whatsappUrl && (
                  <a
                    href={confirmation.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.15em] uppercase hover:bg-[#822823] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Confirm via WhatsApp</span>
                  </a>
                )}
              </div>
              <p className="text-xs text-[#171513]/65 leading-relaxed">
                Keep your Booking Reference ({confirmation.booking.bookingRef}) to check status, reschedule, or cancel online.
              </p>
            </div>

            <div className="pt-4 border-t border-[#171513]/10 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={resetForNewBooking}
                className="editorial-link-underline text-xs tracking-[0.16em] uppercase text-[#9B322C] hover:text-[#171513]"
              >
                Book Another Appointment
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="editorial-link-underline text-xs tracking-[0.16em] uppercase text-[#171513]/70 hover:text-[#171513]"
              >
                Return Home
              </button>
            </div>
          </motion.div>
        ) : (
          /* Guided Booking Stepper */
          <motion.div
            key="guided-stepper"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            className="space-y-10"
          >
            {/* Step Progress Header */}
            <div className="liquid-glass-light rounded-2xl px-5 py-4 flex flex-wrap items-center gap-6">
              {stepLabels.map((label, idx) => {
                const num = idx + 1;
                const active = activeVisualStep === num;
                const done = activeVisualStep > num;
                return (
                  <div
                    key={label}
                    className={`flex items-center gap-2.5 text-xs tracking-[0.14em] uppercase transition-colors ${
                      active
                        ? 'text-[#9B322C] font-medium'
                        : done
                          ? 'text-[#171513]'
                          : 'text-[#A99586]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 flex items-center justify-center border text-[11px] tabular-nums transition-colors ${
                        active
                          ? 'border-[#9B322C] bg-[#9B322C] text-[#F5EFE8]'
                          : done
                            ? 'border-[#171513] bg-[#171513] text-[#F5EFE8]'
                            : 'border-[#171513]/20'
                      }`}
                    >
                      {done ? <Check className="w-3 h-3" /> : num}
                    </span>
                    <span className="whitespace-nowrap">{label}</span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Main Step Workspace */}
              <div className="lg:col-span-8 bg-white border border-[#171513]/12 p-5 sm:p-8 space-y-7 shadow-[0_14px_40px_-24px_rgba(23,21,19,0.2)]">
                <AnimatePresence mode="wait">
                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: LUXURY_EASE }}
                    className="space-y-6"
                  >
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#171513]">
                          1. Which branch?
                        </h2>
                        <p className="text-sm text-[#171513]/70">
                          Choose G-10 or F-6 first. Time slots are kept separate for each branch.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {SALON_BRANCHES.map((branch) => {
                          const isSelected = selectedBranchId === branch.id;
                          return (
                            <button
                              key={branch.id}
                              type="button"
                              data-testid={`select-branch-${branch.id}`}
                              onClick={() => {
                                setSelectedBranchId(branch.id);
                                setSelectedTime('');
                              }}
                              className={`text-left p-5 rounded-2xl border liquid-hover space-y-2 transition-colors ${
                                isSelected
                                  ? 'liquid-glass-blush border-[#9B322C]'
                                  : 'border-[#171513]/15 bg-white hover:border-[#171513]/50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-2 font-serif-editorial text-2xl text-[#171513]">
                                  <MapPin className="w-4 h-4 text-[#9B322C] shrink-0" />
                                  <span>{branch.shortName} Branch</span>
                                </span>
                                {isSelected && (
                                  <span className="inline-flex items-center gap-1 text-[11px] tracking-[0.12em] uppercase text-[#9B322C] font-medium">
                                    <Check className="w-3.5 h-3.5" />
                                    Selected
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-[#171513]/75 leading-relaxed">
                                {branch.address}
                              </p>
                              <p className="text-xs text-[#A99586] tabular-nums">
                                WhatsApp: {branch.whatsappDisplay}
                                {branch.phoneDisplay
                                  ? ` · Tel: ${branch.phoneDisplay}`
                                  : ''}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#171513]/10 space-y-1.5">
                      <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#171513]">
                        Now Select Your Services
                      </h3>
                      <p className="text-sm text-[#171513]/70">
                        Pick a single service, combine multiple services for one visit, choose a package, or build your own.
                      </p>
                    </div>

                    {/* Mode Switcher: Individual/Multiple Services | Salon Packages | Create Your Own Package */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 rounded-2xl border border-[#171513]/15 bg-[#F5EFE8]/60 p-1 gap-1">
                      <button
                        type="button"
                        onClick={() => handleSwitchSelectionTab('services')}
                        className={`relative liquid-hover rounded-xl min-h-[46px] px-4 py-2.5 text-xs tracking-[0.12em] uppercase inline-flex items-center justify-center gap-2 transition-colors ${
                          selectionTab === 'services'
                            ? 'text-[#F5EFE8] font-medium'
                            : 'text-[#171513]/80 hover:bg-white/70'
                        }`}
                      >
                        {selectionTab === 'services' && (
                          <motion.span
                            layoutId="booking-selection-tab"
                            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                            className="absolute inset-0 rounded-xl bg-[#171513]"
                          />
                        )}
                        <Layers className="w-3.5 h-3.5 relative z-10" />
                        <span className="relative z-10">All Services</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchSelectionTab('packages')}
                        className={`relative liquid-hover rounded-xl min-h-[46px] px-4 py-2.5 text-xs tracking-[0.12em] uppercase inline-flex items-center justify-center gap-2 transition-colors ${
                          selectionTab === 'packages'
                            ? 'text-[#F5EFE8] font-medium'
                            : 'text-[#171513]/80 hover:bg-white/70'
                        }`}
                      >
                        {selectionTab === 'packages' && (
                          <motion.span
                            layoutId="booking-selection-tab"
                            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                            className="absolute inset-0 rounded-xl bg-[#171513]"
                          />
                        )}
                        <Package className="w-3.5 h-3.5 relative z-10" />
                        <span className="relative z-10">Salon Packages</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleSwitchSelectionTab('custom_package')
                        }
                        className={`relative liquid-hover rounded-xl min-h-[46px] px-4 py-2.5 text-xs tracking-[0.12em] uppercase inline-flex items-center justify-center gap-2 transition-colors ${
                          selectionTab === 'custom_package'
                            ? 'text-[#F5EFE8] font-medium'
                            : 'text-[#171513]/80 hover:bg-white/70'
                        }`}
                      >
                        {selectionTab === 'custom_package' && (
                          <motion.span
                            layoutId="booking-selection-tab"
                            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                            className="absolute inset-0 rounded-xl bg-[#9B322C]"
                          />
                        )}
                        <Sparkles className="w-3.5 h-3.5 relative z-10" />
                        <span className="relative z-10">Create Your Own</span>
                      </button>
                    </div>

                    {/* TAB A & C: Individual/Multiple Services OR Create Your Own Package */}
                    {(selectionTab === 'services' ||
                      selectionTab === 'custom_package') && (
                      <div className="space-y-6">
                        {selectionTab === 'custom_package' ? (
                          <div className="bg-[#F5EFE8] border border-[#171513]/12 p-5 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div>
                                <p className="text-xs tracking-[0.16em] uppercase text-[#9B322C]">
                                  Build Your Own Package
                                </p>
                                <p className="text-sm text-[#171513]/80 mt-0.5">
                                  Combine 2 or more services across any category into one visit.
                                </p>
                              </div>
                              <span className="text-xs tabular-nums text-[#171513]/75 whitespace-nowrap">
                                {selectedServices.length} / 2+ selected
                              </span>
                            </div>
                            <div className="space-y-1.5">
                              <label className="block text-[11px] tracking-[0.15em] uppercase text-[#171513]/70">
                                Name Your Custom Package (Optional)
                              </label>
                              <input
                                type="text"
                                maxLength={80}
                                value={customPackageName}
                                onChange={(e) =>
                                  setCustomPackageName(e.target.value)
                                }
                                placeholder="e.g., Pre-Wedding Glow Day, Weekend Hair & Spa Suite"
                                className="w-full h-11 px-3.5 bg-white border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F5EFE8]/70 border border-[#171513]/10 px-4 py-3 text-xs text-[#171513]/80">
                            <span>
                              Select any single treatment or click multiple services to combine them into one seamless appointment.
                            </span>
                            <span className="font-medium tabular-nums text-[#9B322C]">
                              {selectedServices.length} selected
                            </span>
                          </div>
                        )}

                        {/* Category Filters & Search */}
                        <div className="space-y-3">
                          <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                            <div className="relative flex-1 max-w-sm">
                              <Search className="w-4 h-4 text-[#A99586] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="search"
                                value={serviceSearch}
                                onChange={(e) =>
                                  setServiceSearch(e.target.value)
                                }
                                placeholder="Search bridal, balayage, facial, nails..."
                                className="w-full h-11 pl-10 pr-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                              />
                            </div>
                            <p className="text-xs text-[#A99586] tabular-nums">
                              Showing {filteredServices.length} of {services.length}{' '}
                              services
                            </p>
                          </div>

                          <div
                            onMouseLeave={() => setHoveredCategory(null)}
                            className="flex flex-wrap gap-2"
                          >
                            {categories.map((cat) => {
                              const isActive = activeCategory === cat;
                              const isHovered = hoveredCategory === cat;
                              return (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => setActiveCategory(cat)}
                                  onMouseEnter={() => setHoveredCategory(cat)}
                                  className={`relative liquid-hover rounded-xl min-h-[38px] px-3.5 py-1.5 text-[11px] tracking-[0.14em] uppercase border transition-colors ${
                                    isActive
                                      ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                                      : 'bg-white/80 text-[#171513]/75 border-[#171513]/15 hover:text-[#171513]'
                                  }`}
                                >
                                  {isHovered && !isActive && (
                                    <motion.span
                                      layoutId="booking-category-hover-glass"
                                      transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                                      className="absolute inset-0 liquid-glass-light rounded-xl"
                                    />
                                  )}
                                  <span className="relative z-10">{cat}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Complete Service Catalogue Grid */}
                        {filteredServices.length === 0 ? (
                          <div className="p-8 text-center border border-dashed border-[#171513]/20 text-sm text-[#A99586]">
                            No salon services matched your search. Try clearing the filter.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {filteredServices.map((service) => {
                              const isSelected = selectedServiceIds.includes(
                                service.id,
                              );
                              const { displayLabel } = resolveGiftServicePrice(
                                service,
                                showPrices,
                              );
                              return (
                                <button
                                  key={service.id}
                                  type="button"
                                  onClick={() =>
                                    toggleServiceSelection(service.id)
                                  }
                                  className={`text-left p-5 rounded-2xl border liquid-hover flex flex-col justify-between space-y-3 min-h-[168px] ${
                                    isSelected
                                      ? 'liquid-glass-blush border-[#9B322C]'
                                      : 'border-[#171513]/12 hover:border-[#171513]/45 hover:shadow-[0_12px_28px_-18px_rgba(23,21,19,0.28)] bg-white'
                                  }`}
                                >
                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                                        {service.category}
                                      </span>
                                      <span
                                        className={`inline-flex items-center gap-1 text-[11px] tracking-[0.12em] uppercase font-medium ${
                                          isSelected
                                            ? 'text-[#9B322C]'
                                            : 'text-[#171513]/70'
                                        }`}
                                      >
                                        {isSelected ? (
                                          <>
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Selected</span>
                                          </>
                                        ) : (
                                          <>
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Add</span>
                                          </>
                                        )}
                                      </span>
                                    </div>
                                    <p className="font-serif-editorial text-2xl text-[#171513] leading-snug">
                                      {service.name}
                                    </p>
                                    <p className="text-xs text-[#171513]/70 line-clamp-2 leading-relaxed">
                                      {service.shortDescription}
                                    </p>
                                  </div>
                                  <div className="pt-2.5 border-t border-[#171513]/10 flex items-center justify-between text-xs tabular-nums">
                                    <span className="font-medium text-[#171513]">
                                      {displayLabel}
                                    </span>
                                    <span className="text-[#171513]/70">
                                      {service.durationConfirmed &&
                                      service.durationMinutes
                                        ? `${service.durationMinutes} min`
                                        : `~${service.bookingDurationMinutes} min`}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB B: Predefined Salon Bundles & Packages */}
                    {selectionTab === 'packages' && (
                      <div className="space-y-5">
                        <div className="bg-[#F5EFE8]/70 border border-[#171513]/10 px-4 py-3 text-xs text-[#171513]/80">
                          Curated salon bundles pairing complementary skin, hair, makeup, and nail treatments in a single seamless booking.
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          {PROPOSED_GIFT_PACKAGES.map((pkg) => {
                            const isSelected = selectedPackage?.id === pkg.id;
                            const estMins =
                              PACKAGE_SERVICE_SLUGS[pkg.id]?.durationMinutes ??
                              180;
                            return (
                              <div
                                key={pkg.id}
                                className={`group liquid-card-hover rounded-3xl overflow-hidden border flex flex-col justify-between hover:-translate-y-0.5 ${
                                  isSelected
                                    ? 'liquid-glass-blush border-[#9B322C]'
                                    : 'border-[#171513]/12 bg-white hover:border-[#171513]/40 hover:shadow-[0_14px_32px_-20px_rgba(23,21,19,0.28)]'
                                }`}
                              >
                                <div>
                                  <div className="aspect-[16/9] overflow-hidden bg-[#E8D5C4]">
                                    <SafeImage
                                      src={pkg.imageUrl}
                                      alt={pkg.name}
                                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                                    />
                                  </div>
                                  <div className="p-5 space-y-3">
                                    <div>
                                      <p className="text-[11px] tracking-[0.15em] uppercase text-[#A99586]">
                                        {pkg.subtitle}
                                      </p>
                                      <h3 className="font-serif-editorial text-2xl text-[#171513] mt-1">
                                        {pkg.name}
                                      </h3>
                                    </div>
                                    <p className="text-xs text-[#171513]/75 leading-relaxed">
                                      {pkg.description}
                                    </p>
                                    <ul className="space-y-1 pt-1">
                                      {pkg.includedServices.map((item) => (
                                        <li
                                          key={item}
                                          className="text-xs text-[#171513]/85 flex items-center gap-2"
                                        >
                                          <Check className="w-3.5 h-3.5 text-[#9B322C] shrink-0" />
                                          <span>{item}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>

                                <div className="p-5 pt-3 border-t border-[#171513]/10 flex items-center justify-between gap-3">
                                  <div className="tabular-nums">
                                    <p className="text-sm font-medium text-[#171513]">
                                      {pkg.priceAmount > 0
                                        ? formatPkr(pkg.priceAmount)
                                        : 'Price on consultation'}
                                    </p>
                                    <p className="text-[11px] text-[#A99586]">
                                      ~{estMins} min
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleSelectPackage(pkg)}
                                    className={`liquid-hover rounded-xl min-h-[44px] px-4 py-2 text-xs tracking-[0.14em] uppercase transition-colors ${
                                      isSelected
                                        ? 'liquid-glass-crimson text-[#F5EFE8]'
                                        : 'liquid-glass-dark text-[#F5EFE8]'
                                    }`}
                                  >
                                    <span className="relative z-10">
                                      {isSelected ? 'Selected' : 'Select Package'}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Review Selected Services Tray (Quick Review / Add / Remove inside Step 1) */}
                    {(selectedServices.length > 0 || selectedPackage) && (
                      <div className="border border-[#171513]/15 bg-[#F5EFE8]/80 p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs tracking-[0.16em] uppercase text-[#9B322C] font-medium">
                              Your Current Selection
                            </p>
                            <p className="text-xs text-[#171513]/75 mt-0.5 tabular-nums">
                              Combined Duration: ~{combinedDurationMinutes} min · Est. Total:{' '}
                              <span className="font-semibold text-[#171513]">
                                {formatPkr(pricingSummary.totalAmount)}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedServiceIds([]);
                              setSelectedPackage(null);
                              setCustomPackageName('');
                            }}
                            className="text-xs tracking-[0.12em] uppercase text-[#171513]/65 hover:text-[#9B322C]"
                          >
                            Clear All
                          </button>
                        </div>

                        {selectionTab === 'packages' && selectedPackage ? (
                          <div className="bg-white border border-[#171513]/10 p-3.5 flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm font-medium text-[#171513]">
                                {selectedPackage.name}
                              </p>
                              <p className="text-xs text-[#A99586]">
                                {selectedPackage.includedServices.join(' · ')}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSelectedPackage(null)}
                              aria-label={`Remove ${selectedPackage.name}`}
                              className="min-w-[38px] min-h-[38px] flex items-center justify-center border border-[#171513]/15 text-[#171513]/70 hover:text-[#9B322C] hover:border-[#9B322C]"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <AnimatePresence initial={false}>
                            {pricingSummary.itemBreakdown.map(
                              ({ service, displayLabel }) => (
                                <motion.div
                                  key={service.id}
                                  initial={{ opacity: 0, y: 6 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -6 }}
                                  transition={{ duration: 0.18, ease: LUXURY_EASE }}
                                  className="bg-white border border-[#171513]/10 px-3.5 py-2.5 flex items-center justify-between gap-3"
                                >
                                  <div className="min-w-0">
                                    <p className="text-sm font-medium text-[#171513] truncate">
                                      {service.name}
                                    </p>
                                    <p className="text-xs text-[#A99586] tabular-nums">
                                      ~{service.bookingDurationMinutes} min ·{' '}
                                      {displayLabel}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleServiceSelection(service.id)
                                    }
                                    aria-label={`Remove ${service.name}`}
                                    className="btn-luxury min-w-[38px] min-h-[38px] flex items-center justify-center border border-[#171513]/15 text-[#171513]/70 hover:text-[#9B322C] hover:border-[#9B322C] shrink-0"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </motion.div>
                              ),
                            )}
                            </AnimatePresence>
                          </div>
                        )}

                        {exceedsSingleDayThreshold && (
                          <p className="text-xs text-[#9B322C]">
                            Your combined services take more than 7 hours. We may split them into two visits—please message us on WhatsApp if needed.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[#171513]/65">
                        {!selectedBranchId
                          ? 'Please select G-10 or F-6 branch first.'
                          : selectionTab === 'custom_package' &&
                              selectedServices.length < 2
                            ? 'Select at least 2 services for your custom package.'
                            : pricingSummary.hasUnapprovedPricing
                              ? 'Final price confirmed at consultation.'
                              : 'Prices match our published salon menu.'}
                      </p>
                      <button
                        type="button"
                        disabled={!canProceedFromStep1}
                        onClick={() => setStep(showStaffStep ? 2 : 3)}
                        className="min-h-[48px] px-8 py-3 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium disabled:opacity-40 whitespace-nowrap"
                      >
                        <span className="relative z-10">Continue</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 2 && showStaffStep && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: LUXURY_EASE }}
                    className="space-y-6"
                  >
                    <div className="space-y-1">
                      <h2 className="font-serif-editorial text-3xl text-[#171513]">
                        2. Preferred Specialist
                      </h2>
                      <p className="text-sm text-[#171513]/70">
                        Select a specialist or allow us to match you with the next available artist.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <button
                        type="button"
                        onClick={() => setSelectedStaffId(null)}
                        className={`text-left p-5 rounded-xl border liquid-hover space-y-1.5 ${
                          selectedStaffId === null
                            ? 'liquid-glass-blush border-[#9B322C]'
                            : 'border-[#171513]/12 hover:border-[#171513]/50 bg-white'
                        }`}
                      >
                        <UserCheck className="w-5 h-5 text-[#9B322C] relative z-10" />
                        <p className="font-serif-editorial text-2xl text-[#171513] relative z-10">
                          Next Available Specialist
                        </p>
                        <p className="text-xs text-[#171513]/70 relative z-10">
                          Widest appointment availability across our salon team.
                        </p>
                      </button>

                      {staff.map((member) => (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => setSelectedStaffId(member.id)}
                          className={`text-left p-5 rounded-xl border liquid-hover space-y-1.5 ${
                            selectedStaffId === member.id
                              ? 'liquid-glass-blush border-[#9B322C]'
                              : 'border-[#171513]/12 hover:border-[#171513]/50 bg-white'
                          }`}
                        >
                          <p className="text-[11px] tracking-[0.15em] uppercase text-[#9B322C] relative z-10">
                            {member.role}
                          </p>
                          <p className="font-serif-editorial text-2xl text-[#171513] relative z-10">
                            {member.name}
                          </p>
                          <p className="text-xs text-[#171513]/70 relative z-10">
                            {member.specialties}
                          </p>
                        </button>
                      ))}
                    </div>

                    <div className="pt-4 flex justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="btn-luxury rounded-xl min-h-[46px] px-6 py-3 border border-[#171513]/20 text-xs tracking-[0.16em] uppercase"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="min-h-[46px] px-7 py-3 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium"
                      >
                        <span className="relative z-10">Continue</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: LUXURY_EASE }}
                    className="space-y-6"
                  >
                    <div className="space-y-1">
                      <h2 className="font-serif-editorial text-3xl text-[#171513]">
                        {showStaffStep ? '3.' : '2.'} Choose Date &amp; Time
                      </h2>
                      <p className="text-sm text-[#171513]/70 tabular-nums">
                        Showing open slots with {combinedDurationMinutes} consecutive minutes available for your selection.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                      <div className="md:col-span-7">
                        <BookingCalendar
                          selectedDate={selectedDate}
                          onSelectDate={(d) => {
                            setSelectedDate(d);
                            setSelectedTime('');
                          }}
                          workingHours={workingHours}
                          blockedDates={blockedDates}
                          selectedStaffId={selectedStaffId}
                        />
                      </div>

                      <div className="md:col-span-5 space-y-4">
                        <div className="flex items-center gap-2 text-xs tracking-[0.15em] uppercase text-[#171513]/70">
                          <Clock className="w-4 h-4 text-[#9B322C]" />
                          <span>
                            {selectedDate
                              ? `Availability · ${selectedDate}`
                              : 'Select a Date'}
                          </span>
                        </div>

                        {!selectedDate && (
                          <p className="text-sm text-[#A99586] border border-dashed border-[#171513]/20 p-5">
                            Pick a day on the calendar to inspect open appointment times.
                          </p>
                        )}

                        {selectedDate && loadingSlots && (
                          <div className="grid grid-cols-2 gap-2">
                            {Array.from({ length: 6 }).map((_, i) => (
                              <div
                                key={i}
                                className="h-11 bg-[#F5EFE8] animate-pulse"
                              />
                            ))}
                          </div>
                        )}

                        {selectedDate && !loadingSlots && slotsError && (
                          <p className="text-sm text-[#9B322C]">{slotsError}</p>
                        )}

                        {selectedDate &&
                          !loadingSlots &&
                          availability &&
                          !availability.isOpen && (
                            <div className="p-4 bg-[#F5EFE8] border border-[#171513]/15 text-sm text-[#171513]/80">
                              {availability.reason ||
                                'No appointments available on this date.'}
                            </div>
                          )}

                        {selectedDate &&
                          !loadingSlots &&
                          availability &&
                          availability.isOpen && (
                            <>
                              {availability.slots.filter((s) => s.available)
                                .length === 0 ? (
                                <div className="p-4 bg-[#F5EFE8] border border-[#171513]/15 text-sm text-[#171513]/80">
                                  No continuous {combinedDurationMinutes}-minute window is open on {selectedDate}. Try another date or adjust selected services.
                                </div>
                              ) : (
                                <div className="grid grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                                  {availability.slots.map((slot) => (
                                    <button
                                      key={slot.time}
                                      type="button"
                                      disabled={!slot.available}
                                      onClick={() => setSelectedTime(slot.time)}
                                      className={`btn-luxury h-11 px-3 text-xs tabular-nums border ${
                                        selectedTime === slot.time
                                          ? 'bg-[#9B322C] text-[#F5EFE8] border-[#9B322C] font-medium'
                                          : !slot.available
                                            ? 'bg-[#F5EFE8]/60 text-[#A99586]/60 border-transparent line-through cursor-not-allowed'
                                            : 'bg-white text-[#171513] border-[#171513]/15 hover:border-[#171513]'
                                      }`}
                                    >
                                      {formatTimeDisplay(slot.time)}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                      </div>
                    </div>

                    <div className="pt-4 flex justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(showStaffStep ? 2 : 1)}
                        className="btn-luxury min-h-[46px] px-6 py-3 border border-[#171513]/20 text-xs tracking-[0.16em] uppercase"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={!selectedDate || !selectedTime}
                        onClick={() => setStep(4)}
                        className="min-h-[46px] px-7 py-3 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium disabled:opacity-40"
                      >
                        <span className="relative z-10">Continue</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 4 && (
                  <motion.div
                    key="step-4"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: LUXURY_EASE }}
                    className="space-y-6"
                  >
                    <div className="space-y-1">
                      <h2 className="font-serif-editorial text-3xl text-[#171513]">
                        {showStaffStep ? '4.' : '3.'} Your Contact Details
                      </h2>
                      <p className="text-sm text-[#171513]/70">
                        Your information is kept strictly private and used only to manage your appointment.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                          Phone / WhatsApp Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+92 3XX XXXXXXX"
                          className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={customerEmail}
                          onChange={(e) => setCustomerEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full h-11 px-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="block text-xs tracking-[0.14em] uppercase text-[#171513]/75">
                          Optional Notes (Event, Hair History, Preferences)
                        </label>
                        <textarea
                          rows={3}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Share any preferences, bridal event date, or allergies..."
                          className="w-full p-3.5 border border-[#171513]/20 text-sm focus:outline-none focus:border-[#9B322C]"
                        />
                      </div>

                      {/* Digital Stamp Card */}
                      <div className="sm:col-span-2 rounded-2xl bg-[#F5EFE8] border border-[#171513]/12 p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <Award className="w-4 h-4 text-[#9B322C]" />
                            <p className="text-xs tracking-[0.16em] uppercase font-medium text-[#171513]">
                              Digital Stamp Card
                            </p>
                          </div>
                          {qualifiesForStamp && (
                            <span className="text-xs font-medium text-[#9B322C]">
                              Qualifies for +1 stamp
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#171513]/80 leading-relaxed">
                          Collect 1 stamp for every paid visit of PKR{' '}
                          <span className="tabular-nums font-medium">
                            {stampMinSpend.toLocaleString('en-PK')}
                          </span>{' '}
                          or more. {stampReward1Count} stamps: {stampReward1Label}. {stampReward2Count} stamps: {stampReward2Label}.
                        </p>
                        <label className="flex items-center gap-2.5 text-xs text-[#171513]/85 cursor-pointer pt-1">
                          <input
                            type="checkbox"
                            checked={joinStampCardNote}
                            onChange={(e) => setJoinStampCardNote(e.target.checked)}
                            className="accent-[#9B322C]"
                          />
                          <span>
                            Please add me to the digital stamp card at reception when I visit.
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className="pt-4 flex justify-between">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="btn-luxury min-h-[46px] px-6 py-3 border border-[#171513]/20 text-xs tracking-[0.16em] uppercase"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={!detailsValid}
                        onClick={() => setStep(5)}
                        className="min-h-[46px] px-7 py-3 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium disabled:opacity-40"
                      >
                        <span className="relative z-10">Review Reservation</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {step === 5 && (
                  <motion.div
                    key="step-5"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: LUXURY_EASE }}
                    className="space-y-6"
                  >
                    <div className="space-y-1">
                      <h2 className="font-serif-editorial text-3xl text-[#171513]">
                        {showStaffStep ? '5.' : '4.'} Review &amp; Confirm
                      </h2>
                      <p className="text-sm text-[#171513]/70">
                        Review your selected treatments, estimated cost, and appointment time below before submitting.
                      </p>
                    </div>

                    <div className="bg-[#F5EFE8] border border-[#171513]/10 p-6 space-y-4 text-sm">
                      <div className="flex justify-between gap-4 border-b border-[#171513]/10 pb-3">
                        <span className="text-[#A99586]">Branch</span>
                        <span className="font-medium text-right text-[#171513]">
                          {selectedBranch?.shortName || 'Not selected'}
                        </span>
                      </div>

                      <div className="border-b border-[#171513]/10 pb-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-[#A99586]">
                            {activeBookingType === 'package'
                              ? 'Salon Package'
                              : activeBookingType === 'custom_package'
                                ? 'Custom Package'
                                : 'Selected Services'}
                          </span>
                          <span className="font-medium text-right">
                            {selectionSummaryLabel}
                          </span>
                        </div>

                        {activeBookingType === 'package' && selectedPackage ? (
                          <ul className="space-y-1 pt-2 border-t border-[#171513]/10 text-xs text-[#171513]/80">
                            {selectedPackage.includedServices.map((inc) => (
                              <li key={inc} className="flex items-center gap-2">
                                <Check className="w-3 h-3 text-[#9B322C] shrink-0" />
                                <span>{inc}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <ul className="space-y-1.5 pt-2 border-t border-[#171513]/10 text-xs text-[#171513]/85">
                            {pricingSummary.itemBreakdown.map(
                              ({ service, displayLabel }) => (
                                <li
                                  key={service.id}
                                  className="flex items-center justify-between gap-4"
                                >
                                  <span>
                                    {service.name} (~
                                    {service.bookingDurationMinutes} min)
                                  </span>
                                  <span className="tabular-nums font-medium">
                                    {displayLabel}
                                  </span>
                                </li>
                              ),
                            )}
                          </ul>
                        )}
                      </div>

                      <div className="flex justify-between gap-4 border-b border-[#171513]/10 pb-3">
                        <span className="text-[#A99586]">
                          Total &amp; Time
                        </span>
                        <span className="font-semibold text-[#9B322C] tabular-nums text-right">
                          {pricingSummary.totalAmount > 0
                            ? formatPkr(pricingSummary.totalAmount)
                            : pricingSummary.itemBreakdown.length > 0 &&
                                pricingSummary.itemBreakdown.every((i) => i.isFree)
                              ? 'Free'
                              : 'Price on consultation'}{' '}
                          · ~{combinedDurationMinutes} min
                        </span>
                      </div>

                      <div className="flex justify-between gap-4 border-b border-[#171513]/10 pb-3">
                        <span className="text-[#A99586]">Specialist</span>
                        <span className="font-medium text-right">
                          {selectedStaff?.name || 'Next Available Specialist'}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4 border-b border-[#171513]/10 pb-3">
                        <span className="text-[#A99586]">Date &amp; Time</span>
                        <span className="font-medium tabular-nums text-right">
                          {selectedDate} · {formatTimeDisplay(selectedTime)}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4 border-b border-[#171513]/10 pb-3">
                        <span className="text-[#A99586]">Client</span>
                        <span className="font-medium text-right">
                          {customerName}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4">
                        <span className="text-[#A99586]">Contact</span>
                        <span className="font-medium text-right tabular-nums">
                          {customerPhone} · {customerEmail}
                        </span>
                      </div>
                    </div>

                    <PaymentCheckoutSection
                      orderType={bookingOrderType}
                      orderRefPreview={bookingOrderRefPreview}
                      breakdown={bookingPaymentBreakdown}
                      flow={paymentFlow}
                      selectedProviderId={paymentProviderId}
                      onSelectFlow={(nextFlow) => {
                        setPaymentFlow(nextFlow);
                        setPaymentOutcomeError(null);
                      }}
                      onSelectProvider={(nextProvider) => {
                        setPaymentProviderId(nextProvider);
                        setPaymentOutcomeError(null);
                      }}
                      onSimulateOnlineOutcome={(outcome) =>
                        handleConfirmBooking('online', paymentProviderId, outcome)
                      }
                      onSubmitCashOrder={() =>
                        handleConfirmBooking(
                          'cash_at_salon',
                          'cash_salon',
                          'awaiting_cash',
                        )
                      }
                      onlineStatusPreview={onlineStatusPreview}
                      outcomeError={paymentOutcomeError}
                      salonAddress={
                        selectedBranch?.address ||
                        'G-10 (Centre Power Market) or F-6 Markaz, Islamabad'
                      }
                      busy={submitting}
                      primaryOnlineLabel={
                        submitting
                          ? 'Saving Booking...'
                          : 'Confirm Booking Request'
                      }
                      primaryPendingLabel={
                        submitting
                          ? 'Saving...'
                          : 'Hold Pending Confirmation'
                      }
                      primaryCashLabel={
                        submitting
                          ? 'Saving Booking...'
                          : 'Book & Pay at Salon'
                      }
                    />

                    <p className="text-xs leading-relaxed text-[#171513]/70">
                      {settings?.bookingNoticeText ||
                        'Appointments may be rescheduled or cancelled up to 24 hours before your visit.'}
                    </p>

                    {submitError && (
                      <div className="p-4 bg-[#9B322C]/10 border border-[#9B322C]/30 text-sm text-[#9B322C]">
                        {submitError}
                      </div>
                    )}

                    <div className="pt-2 flex justify-start">
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="btn-luxury min-h-[46px] px-6 py-3 border border-[#171513]/20 text-xs tracking-[0.16em] uppercase"
                      >
                        Back
                      </button>
                    </div>
                  </motion.div>
                )}
                </AnimatePresence>
              </div>

              {/* Sticky Summary Sidebar (Dark Liquid Glass) */}
              <aside className="lg:col-span-4 lg:sticky lg:top-28">
                <LiquidGlass
                  variant="dark"
                  className="rounded-2xl bg-[#171513]/92 text-[#F5EFE8] p-6 sm:p-8 space-y-6"
                >
                  <div className="space-y-1">
                    <p className="text-xs tracking-[0.2em] uppercase text-[#B99A78]">
                      Reservation Summary
                    </p>
                    <h3 className="font-serif-editorial text-2xl text-[#F5EFE8]">
                      Irum Khan Salon &amp; Academy
                    </h3>
                  </div>

                  <div className="space-y-4 text-sm border-t border-white/10 pt-5 mt-5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                        {activeBookingType === 'package'
                          ? 'Salon Package'
                          : activeBookingType === 'custom_package'
                            ? 'Custom Package'
                            : 'Selected Services'}
                      </p>
                      {step !== 1 && (
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="text-[11px] tracking-[0.12em] uppercase text-[#B99A78] hover:text-[#F5EFE8]"
                        >
                          Edit
                        </button>
                      )}
                    </div>

                    {selectionTab === 'packages' && selectedPackage ? (
                      <div className="bg-white/5 border border-white/10 p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[#F5EFE8] font-medium">
                            {selectedPackage.name}
                          </p>
                          {step === 1 && (
                            <button
                              type="button"
                              onClick={() => setSelectedPackage(null)}
                              aria-label="Remove package"
                              className="text-[#A99586] hover:text-[#F5EFE8]"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <ul className="space-y-1 text-xs text-[#E8D5C4]/75">
                          {selectedPackage.includedServices.map((item) => (
                            <li key={item}>· {item}</li>
                          ))}
                        </ul>
                      </div>
                    ) : selectedServices.length > 0 ? (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {activeBookingType === 'custom_package' &&
                          customPackageName.trim() && (
                            <p className="text-xs text-[#B99A78] italic">
                              &ldquo;{customPackageName.trim()}&rdquo;
                            </p>
                          )}
                        {pricingSummary.itemBreakdown.map(
                          ({ service, displayLabel }) => (
                            <div
                              key={service.id}
                              className="flex items-start justify-between gap-3 bg-white/5 border border-white/10 px-3 py-2.5"
                            >
                              <div className="min-w-0">
                                <p className="text-xs text-[#F5EFE8] font-medium leading-snug">
                                  {service.name}
                                </p>
                                <p className="text-[11px] text-[#A99586] tabular-nums mt-0.5">
                                  ~{service.bookingDurationMinutes} min ·{' '}
                                  {displayLabel}
                                </p>
                              </div>
                              {step === 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleServiceSelection(service.id)
                                  }
                                  aria-label={`Remove ${service.name}`}
                                  className="text-[#A99586] hover:text-[#F5EFE8] p-0.5 shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ),
                        )}
                      </div>
                    ) : (
                      <p className="text-[#E8D5C4]/65 text-xs">
                        No services selected yet. Choose from our full menu or packages.
                      </p>
                    )}
                  </div>

                  {/* Combined Total & Duration */}
                  {(selectedServices.length > 0 || selectedPackage) && (
                    <div className="border-t border-white/10 pt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#E8D5C4]/80">
                        <span>Estimated Duration</span>
                        <span className="tabular-nums">
                          ~{combinedDurationMinutes} min
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-base font-medium text-[#F5EFE8]">
                        <span>Total</span>
                        <span className="tabular-nums text-[#B99A78]">
                          {pricingSummary.totalAmount > 0
                            ? formatPkr(pricingSummary.totalAmount)
                            : pricingSummary.itemBreakdown.length > 0 &&
                                pricingSummary.itemBreakdown.every((i) => i.isFree)
                              ? 'Free'
                              : 'Price on consultation'}
                        </span>
                      </div>
                      {qualifiesForStamp && (
                        <div className="flex items-center justify-between text-xs text-[#E8D5C4]">
                          <span className="flex items-center gap-1.5">
                            <Award className="w-3.5 h-3.5 text-[#B99A78]" />
                            <span>Digital Stamp Card</span>
                          </span>
                          <span className="font-medium text-[#B99A78]">
                            +1 stamp
                          </span>
                        </div>
                      )}
                      {pricingSummary.hasUnapprovedPricing && (
                        <p className="text-[11px] text-[#A99586] leading-snug">
                          Final price confirmed during consultation at your branch.
                        </p>
                      )}
                    </div>
                  )}

                  {showStaffStep && (
                    <div className="border-t border-white/10 pt-4">
                      <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                        Specialist
                      </p>
                      <p className="text-[#F5EFE8] mt-0.5">
                        {selectedStaff?.name || 'Next Available Specialist'}
                      </p>
                    </div>
                  )}

                  <div className="border-t border-white/10 pt-4">
                    <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                      Date &amp; Time
                    </p>
                    <p className="text-[#F5EFE8] tabular-nums mt-0.5">
                      {selectedDate
                        ? `${selectedDate}${selectedTime ? ` · ${formatTimeDisplay(selectedTime)}` : ''}`
                        : 'Not selected yet'}
                    </p>
                  </div>

                  <div className="border-t border-white/10 pt-4">
                    <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                      Branch
                    </p>
                    <p className="text-[#F5EFE8] font-medium mt-0.5">
                      {selectedBranch
                        ? `${selectedBranch.shortName} Branch`
                        : 'Choose G-10 or F-6 in step 1'}
                    </p>
                    {selectedBranch && (
                      <p className="text-[#E8D5C4]/80 text-xs leading-relaxed mt-0.5">
                        {selectedBranch.address}
                      </p>
                    )}
                  </div>
                  </div>
                </LiquidGlass>
              </aside>
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </section>
    </div>
  );
}

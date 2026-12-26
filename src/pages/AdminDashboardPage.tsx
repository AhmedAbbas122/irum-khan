import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  AlertCircle,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  GraduationCap,
  Image as ImageIcon,
  LogOut,
  Mail,
  MessageSquare,
  Plus,
  Scissors,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { auth, googleAuthProvider } from '../lib/firebase';
import { formatTimeDisplay } from '../lib/api';
import { AdminRewardsTab } from '../components/AdminRewardsTab';
import {
  adminAwardOrAdjustMemberPoints,
  adminCreateMemberFromPortal,
  calculatePointsFromSpend,
  fetchAdminLoyaltyOverview,
  lookupLoyaltyMember,
} from '../lib/loyalty-db';
import { INITIAL_LOYALTY_CONFIG } from '../data/loyaltyData';
import {
  INITIAL_GALLERY_ITEMS,
  INITIAL_SALON_SETTINGS,
  INITIAL_SERVICES,
  INITIAL_WORKING_HOURS,
} from '../data/initialSalonData';
import {
  adminCreateBlockedDate,
  adminCreateGalleryItem,
  adminCreateProduct,
  adminCreateService,
  adminCreateStaff,
  adminCreateTestimonial,
  adminDeleteBlockedDate,
  adminDeleteGalleryItem,
  adminDeleteNewsletterSubscriber,
  adminDeleteProduct,
  adminDeleteService,
  adminDeleteStaff,
  adminDeleteTestimonial,
  adminFetchAcademyEnquiries,
  adminFetchProducts,
  adminSaveSettings,
  adminSaveWorkingHours,
  adminUpdateAcademyEnquiryStatus,
  adminUpdateBooking,
  adminUpdateMessageStatus,
  adminUpdateNewsletterStatus,
  adminUpdateProduct,
  adminUpdateService,
  fetchAdminOverview,
  verifyAdminAccess,
} from '../lib/salon-db';
import {
  buildNewsletterCsv,
  formatNewsletterBccList,
  NEWSLETTER_BRAND,
  NEWSLETTER_INTERESTS,
} from '../lib/newsletter';
import { fetchNewsletterProviderStatus } from '../lib/newsletter-api';
import { useSalon } from '../context/SalonContext';
import type {
  AcademyEnquiry,
  AdminBooking,
  BlockedDate,
  ContactMessage,
  GalleryItem,
  NewsletterProviderStatus,
  NewsletterStatus,
  NewsletterSubscriber,
  ProductItem,
  SalonService,
  SalonSettings,
  StaffMember,
  Testimonial,
  WorkingHour,
} from '../types';

interface AdminOverviewResponse {
  bookings: AdminBooking[];
  services: SalonService[];
  staff: StaffMember[];
  workingHours: WorkingHour[];
  blockedDates: BlockedDate[];
  gallery: GalleryItem[];
  testimonials: Testimonial[];
  messages: ContactMessage[];
  newsletterSubscribers: NewsletterSubscriber[];
  settings: SalonSettings | null;
}

type AdminTab =
  | 'bookings'
  | 'rewards'
  | 'services'
  | 'products'
  | 'academy'
  | 'staff'
  | 'schedule'
  | 'gallery'
  | 'newsletter'
  | 'settings';

export function AdminDashboardPage() {
  const { data: publicData, refreshPublicData, navigate } = useSalon();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('preview') === '1',
  );

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('bookings');
  const [toast, setToast] = useState<string | null>(null);
  const [brevoStatus, setBrevoStatus] =
    useState<NewsletterProviderStatus | null>(null);

  useEffect(() => {
    if (activeTab !== 'newsletter') return;
    let active = true;
    fetchNewsletterProviderStatus()
      .then((res) => {
        if (active) setBrevoStatus(res);
      })
      .catch(() => {
        if (active) setBrevoStatus(null);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  // Bookings filter & reschedule modal
  const [bookingFilter, setBookingFilter] = useState<string>('all');
  const [bookingSearch, setBookingSearch] = useState('');
  const [editingBooking, setEditingBooking] = useState<AdminBooking | null>(
    null,
  );
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('');
  const [reschedStaffId, setReschedStaffId] = useState<string>('');

  // Quick credit visit points from booking
  const [creditBooking, setCreditBooking] = useState<AdminBooking | null>(null);
  const [creditMember, setCreditMember] = useState<
    import('../types').LoyaltyMember | null
  >(null);
  const [creditSpendPkr, setCreditSpendPkr] = useState('');
  const [creditConfig, setCreditConfig] = useState(INITIAL_LOYALTY_CONFIG);
  const [creditLoading, setCreditLoading] = useState(false);

  // Service form state
  const [newService, setNewService] = useState({
    name: '',
    category: 'Hair Atelier',
    shortDescription: '',
    fullDescription: '',
    bookingDurationMinutes: 60,
    durationConfirmed: false,
    priceAmount: '',
    priceDisplay: '',
    imageUrl: '/src/assets/images/service_hair_atelier_1796500249883.jpg',
    featured: false,
  });

  // Staff form
  const [newStaff, setNewStaff] = useState({
    name: '',
    role: '',
    specialties: '',
    bio: '',
  });

  // Blocked date form
  const [newBlock, setNewBlock] = useState({
    blockedDate: '',
    reason: '',
    allDay: true,
    startTime: '12:00',
    endTime: '14:00',
    staffId: '',
  });

  // Working hours draft
  const [hoursDraft, setHoursDraft] = useState<WorkingHour[]>([]);

  // Gallery form
  const [newGallery, setNewGallery] = useState({
    title: '',
    category: 'Bridal',
    imageUrl: '',
    caption: '',
    isPlaceholder: false,
  });

  // Testimonial form
  const [newTestimonial, setNewTestimonial] = useState({
    clientName: '',
    serviceCategory: 'Bridal & Makeup',
    quote: '',
  });

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<SalonSettings | null>(
    null,
  );

  // Newsletter filter & search
  const [newsletterFilter, setNewsletterFilter] = useState<
    'all' | 'subscribed' | 'unsubscribed'
  >('all');
  const [newsletterInterestFilter, setNewsletterInterestFilter] =
    useState<string>('all');
  const [newsletterSearch, setNewsletterSearch] = useState('');

  // Academy enquiries & Products state
  const [academyEnquiries, setAcademyEnquiries] = useState<AcademyEnquiry[]>([]);
  const [loadingAcademy, setLoadingAcademy] = useState(false);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: 'Kevin Murphy',
    description: '',
    priceAmount: '',
    priceDisplay: '',
    imageUrl: '',
    inStock: true,
    active: true,
  });

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }, []);

  const handleOpenCreditBooking = async (booking: AdminBooking) => {
    setCreditBooking(booking);
    setCreditSpendPkr(
      booking.estimatedTotal && booking.estimatedTotal > 0
        ? String(booking.estimatedTotal)
        : '5000',
    );
    setCreditMember(null);
    setCreditLoading(true);
    try {
      const [overviewRes, memberSnap] = await Promise.all([
        fetchAdminLoyaltyOverview(),
        lookupLoyaltyMember(booking.customerPhone).catch(() => null),
      ]);
      setCreditConfig(overviewRes.config);
      setCreditMember(memberSnap ? memberSnap.member : null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to check member.');
    } finally {
      setCreditLoading(false);
    }
  };

  const handleConfirmCreditBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creditBooking) return;
    setCreditLoading(true);
    try {
      let targetMember = creditMember;
      if (!targetMember) {
        targetMember = await adminCreateMemberFromPortal({
          fullName: creditBooking.customerName,
          phone: creditBooking.customerPhone,
          email: creditBooking.customerEmail,
          config: creditConfig,
        });
      }
      const spent = Math.max(0, Number(creditSpendPkr) || 0);
      const res = await adminAwardOrAdjustMemberPoints({
        member: targetMember,
        config: creditConfig,
        mode: 'visit_spend',
        category: 'visit',
        amountSpentPkr: spent,
        bookingRef: creditBooking.bookingRef,
        description: `${creditBooking.serviceName} (${creditBooking.bookingRef})`,
      });
      notify(
        spent >= (creditConfig.stampMinSpendPkr || 3000)
          ? `Recorded visit (+${res.pointsChanged} stamp/credit) for ${targetMember.rewardsId}`
          : `Recorded visit below PKR ${(creditConfig.stampMinSpendPkr || 3000).toLocaleString('en-PK')} minimum for ${targetMember.rewardsId}`,
      );
      setCreditBooking(null);
      setCreditMember(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update stamp card.');
    } finally {
      setCreditLoading(false);
    }
  };

  const loadAcademyAndProducts = useCallback(async () => {
    setLoadingAcademy(true);
    setLoadingProducts(true);
    try {
      const [enq, prods] = await Promise.all([
        adminFetchAcademyEnquiries().catch(() => [] as AcademyEnquiry[]),
        adminFetchProducts().catch(() => [] as ProductItem[]),
      ]);
      setAcademyEnquiries(enq);
      setProducts(prods);
    } finally {
      setLoadingAcademy(false);
      setLoadingProducts(false);
    }
  }, []);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await fetchAdminOverview();
      setOverview(res);
      setHoursDraft(res.workingHours);
      setSettingsDraft(res.settings);
      await loadAcademyAndProducts();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to load admin data',
      );
    } finally {
      setLoadingOverview(false);
    }
  }, [loadAcademyAndProducts]);

  const isPreviewOnly = previewMode && !(firebaseUser && authorized);

  const buildPreviewOverview = useCallback((): AdminOverviewResponse => {
    const services = publicData?.services?.length
      ? publicData.services
      : INITIAL_SERVICES;
    const workingHours = publicData?.workingHours?.length
      ? publicData.workingHours
      : INITIAL_WORKING_HOURS;
    const gallery = publicData?.gallery?.length
      ? publicData.gallery
      : INITIAL_GALLERY_ITEMS;
    const settings = publicData?.settings || INITIAL_SALON_SETTINGS;
    return {
      bookings: [],
      services,
      staff: publicData?.staff || [],
      workingHours,
      blockedDates: publicData?.blockedDates || [],
      gallery,
      testimonials: publicData?.testimonials || [],
      messages: [],
      newsletterSubscribers: [],
      settings,
    };
  }, [publicData]);

  const enterPreviewMode = useCallback(() => {
    const preview = buildPreviewOverview();
    setPreviewMode(true);
    setOverview(preview);
    setHoursDraft(preview.workingHours);
    setSettingsDraft(preview.settings);
  }, [buildPreviewOverview]);

  useEffect(() => {
    if (isPreviewOnly && !overview) {
      const preview = buildPreviewOverview();
      setOverview(preview);
      setHoursDraft(preview.workingHours);
      setSettingsDraft(preview.settings);
    }
  }, [isPreviewOnly, overview, buildPreviewOverview]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (!user) {
        setAuthorized(false);
        setAuthReady(true);
        return;
      }
      try {
        await verifyAdminAccess(user);
        setAuthorized(true);
        setPreviewMode(false);
        await Promise.all([loadOverview(), refreshPublicData()]);
      } catch (err) {
        setAuthorized(false);
        setAuthError(
          err instanceof Error ? err.message : 'Administrator access denied',
        );
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [loadOverview, refreshPublicData]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In failed',
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setAuthorized(false);
    setPreviewMode(false);
    setOverview(null);
  };

  const filteredBookings = useMemo(() => {
    if (!overview) return [];
    return overview.bookings.filter((b) => {
      if (bookingFilter !== 'all' && b.status !== bookingFilter) return false;
      if (bookingSearch.trim()) {
        const q = bookingSearch.toLowerCase();
        return (
          b.customerName.toLowerCase().includes(q) ||
          b.bookingRef.toLowerCase().includes(q) ||
          b.serviceName.toLowerCase().includes(q) ||
          b.customerPhone.toLowerCase().includes(q) ||
          (b.branchName || '').toLowerCase().includes(q) ||
          (b.branchId || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [overview, bookingFilter, bookingSearch]);

  const stats = useMemo(() => {
    const list = overview?.bookings || [];
    const today = new Date().toISOString().slice(0, 10);
    return {
      total: list.length,
      pending: list.filter((b) => b.status === 'pending').length,
      upcomingConfirmed: list.filter(
        (b) => b.status === 'confirmed' && b.appointmentDate >= today,
      ).length,
      unreadMessages: (overview?.messages || []).filter(
        (m) => m.status === 'unread',
      ).length,
      activeSubscribers: (overview?.newsletterSubscribers || []).filter(
        (n) => n.status === 'subscribed',
      ).length,
    };
  }, [overview]);

  const filteredNewsletterSubscribers = useMemo(() => {
    const list = overview?.newsletterSubscribers || [];
    return list.filter((sub) => {
      if (newsletterFilter !== 'all' && sub.status !== newsletterFilter) {
        return false;
      }
      if (
        newsletterInterestFilter !== 'all' &&
        sub.interest !== newsletterInterestFilter
      ) {
        return false;
      }
      if (newsletterSearch.trim()) {
        const q = newsletterSearch.trim().toLowerCase();
        return (
          sub.email.toLowerCase().includes(q) ||
          (sub.fullName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [
    overview?.newsletterSubscribers,
    newsletterFilter,
    newsletterInterestFilter,
    newsletterSearch,
  ]);

  const guardPreviewWrite = useCallback(() => {
    if (!isPreviewOnly) return false;
    notify(
      'Read-only preview: Sign in with Google as an administrator to save changes.',
    );
    return true;
  }, [isPreviewOnly, notify]);

  const updateBookingStatus = async (booking: AdminBooking, status: string) => {
    if (guardPreviewWrite()) return;
    try {
      await adminUpdateBooking(
        booking,
        { status },
        overview?.staff || [],
      );
      await loadOverview();
      notify(`Booking updated to ${status}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update booking');
    }
  };

  const handleSaveBookingEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPreviewWrite()) return;
    if (!editingBooking) return;
    try {
      await adminUpdateBooking(
        editingBooking,
        {
          appointmentDate: reschedDate,
          startTime: reschedTime,
          staffId: reschedStaffId ? Number(reschedStaffId) : null,
        },
        overview?.staff || [],
      );
      setEditingBooking(null);
      await loadOverview();
      notify('Booking schedule updated');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save booking');
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPreviewWrite()) return;
    try {
      await adminCreateService(
        {
          ...newService,
          priceAmount: newService.priceAmount
            ? Number(newService.priceAmount)
            : null,
        },
        overview?.services || [],
      );
      setNewService({
        name: '',
        category: 'Hair Atelier',
        shortDescription: '',
        fullDescription: '',
        bookingDurationMinutes: 60,
        durationConfirmed: false,
        priceAmount: '',
        priceDisplay: '',
        imageUrl: '/src/assets/images/service_hair_atelier_1796500249883.jpg',
        featured: false,
      });
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Service added');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add service');
    }
  };

  const handleQuickUpdateService = async (
    service: SalonService,
    patch: Partial<SalonService>,
  ) => {
    if (guardPreviewWrite()) return;
    try {
      await adminUpdateService(service, patch);
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify(`Updated ${service.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleDeleteService = async (id: number) => {
    if (guardPreviewWrite()) return;
    try {
      await adminDeleteService(id, overview?.bookings || []);
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Service removed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPreviewWrite()) return;
    try {
      await adminCreateStaff(newStaff);
      setNewStaff({ name: '', role: '', specialties: '', bio: '' });
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Specialist added');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add specialist');
    }
  };

  const handleRemoveStaff = async (id: number) => {
    if (guardPreviewWrite()) return;
    try {
      await adminDeleteStaff(id, overview?.bookings || []);
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Specialist removed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to remove');
    }
  };

  const handleSaveHours = async () => {
    if (guardPreviewWrite()) return;
    try {
      await adminSaveWorkingHours(hoursDraft);
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Working hours saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save hours');
    }
  };

  const handleBlockDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPreviewWrite()) return;
    try {
      await adminCreateBlockedDate({
        ...newBlock,
        staffId: newBlock.staffId ? Number(newBlock.staffId) : null,
      });
      setNewBlock({
        blockedDate: '',
        reason: '',
        allDay: true,
        startTime: '12:00',
        endTime: '14:00',
        staffId: '',
      });
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Unavailable date saved');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to block date');
    }
  };

  const handleRemoveBlock = async (id: number) => {
    if (guardPreviewWrite()) return;
    try {
      await adminDeleteBlockedDate(id);
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Blocked date removed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to remove');
    }
  };

  const handleAddGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPreviewWrite()) return;
    try {
      await adminCreateGalleryItem(newGallery);
      setNewGallery({
        title: '',
        category: 'Bridal',
        imageUrl: '',
        caption: '',
        isPlaceholder: false,
      });
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Gallery photograph added');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add photo');
    }
  };

  const handleDeleteGallery = async (id: number) => {
    if (guardPreviewWrite()) return;
    try {
      await adminDeleteGalleryItem(id);
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Gallery item removed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPreviewWrite()) return;
    try {
      await adminCreateTestimonial(newTestimonial);
      setNewTestimonial({
        clientName: '',
        serviceCategory: 'Bridal & Makeup',
        quote: '',
      });
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Verified review published');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish review');
    }
  };

  const handleDeleteTestimonial = async (id: number) => {
    if (guardPreviewWrite()) return;
    try {
      await adminDeleteTestimonial(id);
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Review removed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPreviewWrite()) return;
    if (!settingsDraft || !overview?.settings) return;
    try {
      await adminSaveSettings(settingsDraft, overview.settings);
      await Promise.all([loadOverview(), refreshPublicData()]);
      notify('Salon settings updated');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update settings');
    }
  };

  const handleMarkMessage = async (id: number, status: string) => {
    if (guardPreviewWrite()) return;
    try {
      await adminUpdateMessageStatus(id, status);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed');
    }
  };

  const handleAcademyStatusChange = async (docId: string, status: string) => {
    if (guardPreviewWrite()) return;
    try {
      await adminUpdateAcademyEnquiryStatus(docId, status);
      await loadAcademyAndProducts();
      notify(`Academy enquiry marked ${status}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update enquiry');
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (guardPreviewWrite()) return;
    try {
      await adminCreateProduct({
        name: newProduct.name,
        brand: newProduct.brand,
        description: newProduct.description,
        priceAmount: newProduct.priceAmount
          ? Number(newProduct.priceAmount)
          : null,
        priceDisplay: newProduct.priceDisplay,
        imageUrl: newProduct.imageUrl,
        inStock: newProduct.inStock,
        active: newProduct.active,
      });
      setNewProduct({
        name: '',
        brand: 'Kevin Murphy',
        description: '',
        priceAmount: '',
        priceDisplay: '',
        imageUrl: '',
        inStock: true,
        active: true,
      });
      await Promise.all([loadAcademyAndProducts(), refreshPublicData()]);
      notify('Product added');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add product');
    }
  };

  const handleToggleProduct = async (
    prod: ProductItem,
    patch: Partial<ProductItem>,
  ) => {
    if (guardPreviewWrite() || !prod.docId) return;
    try {
      await adminUpdateProduct(prod.docId, patch);
      await Promise.all([loadAcademyAndProducts(), refreshPublicData()]);
      notify(`Updated ${prod.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update product');
    }
  };

  const handleDeleteProduct = async (prod: ProductItem) => {
    if (guardPreviewWrite() || !prod.docId) return;
    try {
      await adminDeleteProduct(prod.docId);
      await Promise.all([loadAcademyAndProducts(), refreshPublicData()]);
      notify(`Removed ${prod.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to remove product');
    }
  };

  const handleToggleNewsletterStatus = async (
    sub: NewsletterSubscriber,
    nextStatus: NewsletterStatus,
  ) => {
    if (guardPreviewWrite()) return;
    try {
      await adminUpdateNewsletterStatus(sub.subscriberKey, nextStatus);
      await loadOverview();
      notify(`${sub.email} marked ${nextStatus}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update subscriber');
    }
  };

  const handleDeleteNewsletterSubscriber = async (
    sub: NewsletterSubscriber,
  ) => {
    if (guardPreviewWrite()) return;
    try {
      await adminDeleteNewsletterSubscriber(sub.subscriberKey);
      await loadOverview();
      notify(`Removed ${sub.email}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const handleCopyActiveNewsletterEmails = async () => {
    const list = filteredNewsletterSubscribers.length
      ? filteredNewsletterSubscribers
      : overview?.newsletterSubscribers || [];
    const bcc = formatNewsletterBccList(list);
    if (!bcc) {
      notify('No active subscribed emails to copy.');
      return;
    }
    try {
      await navigator.clipboard.writeText(bcc);
      notify('Copied active emails for Gmail / mailer BCC');
    } catch {
      notify('Unable to copy automatically — please use Export CSV.');
    }
  };

  const handleDownloadNewsletterCsv = () => {
    const list = filteredNewsletterSubscribers;
    if (list.length === 0) {
      notify('No newsletter subscribers to export.');
      return;
    }
    const csv = buildNewsletterCsv(list);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `irum-khan-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('Newsletter CSV downloaded');
  };

  if (!authReady) {
    return (
      <div className="pt-32 pb-24 max-w-md mx-auto px-5 text-center">
        <p className="text-sm text-[#A99586]">Verifying administrator session...</p>
      </div>
    );
  }

  if ((!firebaseUser || !authorized) && !previewMode) {
    return (
      <div className="pt-28 pb-24 bg-[#F5EFE8] min-h-screen flex items-center justify-center px-5">
        <div className="max-w-md w-full bg-white border border-[#171513]/12 p-8 sm:p-10 space-y-6">
          <div className="space-y-2">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
              Restricted Access
            </p>
            <h1 className="font-serif-editorial text-4xl text-[#171513]">
              Salon Administration
            </h1>
            <p className="text-sm text-[#171513]/75">
              Sign in with an authorised Google administrator account to manage appointments, services, pricing, staff, working hours, and gallery content.
            </p>
          </div>

          {authError && (
            <div className="p-4 bg-[#9B322C]/10 border border-[#9B322C]/30 flex items-start gap-3 text-sm text-[#9B322C]">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {!firebaseUser ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full min-h-[48px] bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium hover:bg-[#9B322C] transition-colors"
              >
                Sign In with Google
              </button>
              <button
                type="button"
                onClick={enterPreviewMode}
                className="w-full min-h-[46px] border border-[#171513]/25 text-[#171513] text-xs tracking-[0.16em] uppercase font-medium hover:bg-[#F5EFE8] transition-colors inline-flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4" />
                <span>Preview Admin Panel (Read-Only)</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#171513]/70">
                Signed in as <span className="font-medium">{firebaseUser.email}</span>.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full min-h-[46px] border border-[#171513]/25 text-xs tracking-[0.16em] uppercase hover:bg-[#F5EFE8]"
              >
                Sign Out &amp; Switch Account
              </button>
              <button
                type="button"
                onClick={enterPreviewMode}
                className="w-full min-h-[46px] border border-[#171513]/25 text-[#171513] text-xs tracking-[0.16em] uppercase font-medium hover:bg-[#F5EFE8] transition-colors inline-flex items-center justify-center gap-2"
              >
                <Eye className="w-4 h-4" />
                <span>Preview Admin Panel (Read-Only)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'bookings', label: 'Bookings', icon: <Calendar className="w-4 h-4" /> },
    { id: 'rewards', label: 'Stamp Card', icon: <Award className="w-4 h-4" /> },
    { id: 'services', label: 'Services & Pricing', icon: <Scissors className="w-4 h-4" /> },
    { id: 'products', label: 'Products', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'academy', label: 'Academy', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'staff', label: 'Staff', icon: <Users className="w-4 h-4" /> },
    { id: 'schedule', label: 'Hours & Blocks', icon: <Clock className="w-4 h-4" /> },
    { id: 'gallery', label: 'Gallery & Reviews', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'newsletter', label: 'Newsletter', icon: <Mail className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings & Inbox', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      {/* Admin Top Header */}
      <div className="bg-[#171513] text-[#F5EFE8] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#B99A78]">
              Irum Khan Salon &amp; Academy · Management
            </p>
            <h1 className="font-serif-editorial text-3xl sm:text-4xl mt-1">
              Salon Operations Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isPreviewOnly ? (
              <>
                <span className="px-3 py-1 border border-[#B99A78]/50 text-[#E8D5C4] text-[11px] tracking-[0.14em] uppercase">
                  Read-Only Preview
                </span>
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase hover:bg-[#B83E37] transition-colors"
                >
                  <span>Sign In with Google</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-white/20 text-xs tracking-[0.14em] uppercase hover:bg-white/10 transition-colors"
                >
                  <span>Exit Preview</span>
                </button>
              </>
            ) : (
              <>
                <span className="text-xs text-[#E8D5C4]/80">
                  {firebaseUser?.email}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-white/20 text-xs tracking-[0.14em] uppercase hover:bg-[#9B322C] hover:border-[#9B322C] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#171513] text-[#F5EFE8] px-5 py-3 text-xs tracking-[0.12em] uppercase border border-[#B99A78]/40 shadow-lg">
          {toast}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-8 space-y-8">
        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#171513]/12 p-5">
            <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
              Pending Confirmation
            </p>
            <p className="font-serif-editorial text-4xl text-[#9B322C] tabular-nums mt-2">
              {stats.pending}
            </p>
          </div>
          <div className="bg-white border border-[#171513]/12 p-5">
            <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
              Upcoming Confirmed
            </p>
            <p className="font-serif-editorial text-4xl text-[#171513] tabular-nums mt-2">
              {stats.upcomingConfirmed}
            </p>
          </div>
          <div className="bg-white border border-[#171513]/12 p-5">
            <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
              Total Reservations
            </p>
            <p className="font-serif-editorial text-4xl text-[#171513] tabular-nums mt-2">
              {stats.total}
            </p>
          </div>
          <div className="bg-white border border-[#171513]/12 p-5">
            <p className="text-xs tracking-[0.14em] uppercase text-[#A99586]">
              Unread Inquiries
            </p>
            <p className="font-serif-editorial text-4xl text-[#171513] tabular-nums mt-2">
              {stats.unreadMessages}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#171513]/12 pb-4">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs tracking-[0.14em] uppercase border transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                  : 'bg-white text-[#171513]/80 border-[#171513]/15 hover:border-[#171513]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {loadingOverview && !overview ? (
          <div className="p-12 text-center text-sm text-[#A99586] bg-white border border-[#171513]/12">
            Loading salon records...
          </div>
        ) : (
          <>
            {/* TAB 1: BOOKINGS */}
            {activeTab === 'bookings' && (
              <div className="bg-white border border-[#171513]/12 p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {['all', 'pending', 'confirmed', 'completed', 'cancelled', 'rejected'].map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setBookingFilter(st)}
                          className={`px-3 py-1.5 text-xs tracking-[0.12em] uppercase border ${
                            bookingFilter === st
                              ? 'bg-[#9B322C] text-[#F5EFE8] border-[#9B322C]'
                              : 'border-[#171513]/15 text-[#171513]/75'
                          }`}
                        >
                          {st}
                        </button>
                      ),
                    )}
                  </div>
                  <input
                    type="search"
                    value={bookingSearch}
                    onChange={(e) => setBookingSearch(e.target.value)}
                    placeholder="Search client, ref, phone..."
                    className="h-10 px-3.5 border border-[#171513]/20 text-sm w-full sm:w-64"
                  />
                </div>

                {filteredBookings.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#A99586] border border-dashed border-[#171513]/15">
                    No appointments match the selected filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-[#171513]/15 text-xs tracking-[0.12em] uppercase text-[#A99586]">
                          <th className="py-3 pr-4">Ref</th>
                          <th className="py-3 pr-4">Branch</th>
                          <th className="py-3 pr-4">Date &amp; Time</th>
                          <th className="py-3 pr-4">Client</th>
                          <th className="py-3 pr-4">Service</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#171513]/10">
                        {filteredBookings.map((b) => (
                          <tr key={b.id} className="hover:bg-[#F5EFE8]/50">
                            <td className="py-3.5 pr-4 tabular-nums font-medium text-xs">
                              {b.bookingRef}
                            </td>
                            <td className="py-3.5 pr-4 whitespace-nowrap">
                              <span
                                className={`inline-block px-2 py-0.5 text-[11px] font-medium uppercase tracking-wider border ${
                                  b.branchId === 'f6'
                                    ? 'bg-[#F6E2E1] text-[#9B322C] border-[#9B322C]/25'
                                    : 'bg-[#F5EFE8] text-[#171513] border-[#171513]/20'
                                }`}
                              >
                                {b.branchName || (b.branchId === 'f6' ? 'F-6' : 'G-10')}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4 tabular-nums whitespace-nowrap">
                              <div>{b.appointmentDate}</div>
                              <div className="text-xs text-[#A99586]">
                                {formatTimeDisplay(b.startTime)} –{' '}
                                {formatTimeDisplay(b.endTime)}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4">
                              <div className="font-medium">{b.customerName}</div>
                              <div className="text-xs text-[#A99586] tabular-nums">
                                {b.customerPhone} · {b.customerEmail}
                              </div>
                              {b.notes && (
                                <div className="text-xs text-[#171513]/70 mt-0.5 max-w-xs truncate">
                                  Note: {b.notes}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 pr-4">
                              <div className="font-medium">{b.serviceName}</div>
                              <div className="text-xs text-[#A99586] tabular-nums">
                                {b.staffName || 'Next Available'} · {b.durationMinutes} min
                                {typeof b.estimatedTotal === 'number' &&
                                b.estimatedTotal > 0
                                  ? ` · Est. PKR ${b.estimatedTotal.toLocaleString('en-PK')}`
                                  : ''}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4">
                              <span
                                className={`text-xs tracking-[0.1em] uppercase font-medium ${
                                  b.status === 'confirmed'
                                    ? 'text-emerald-800'
                                    : b.status === 'pending'
                                      ? 'text-amber-700'
                                      : b.status === 'cancelled' ||
                                          b.status === 'rejected'
                                        ? 'text-[#9B322C]'
                                        : 'text-[#171513]'
                                }`}
                              >
                                {b.status}
                              </span>
                            </td>
                            <td className="py-3.5 text-right whitespace-nowrap space-x-2">
                              {b.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBookingStatus(b, 'confirmed')
                                    }
                                    className="px-2.5 py-1 text-xs bg-[#171513] text-[#F5EFE8] hover:bg-emerald-800"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBookingStatus(b, 'rejected')
                                    }
                                    className="px-2.5 py-1 text-xs border border-[#9B322C] text-[#9B322C] hover:bg-[#9B322C] hover:text-white"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {b.status === 'confirmed' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBookingStatus(b, 'completed')
                                  }
                                  className="px-2.5 py-1 text-xs bg-[#171513] text-[#F5EFE8]"
                                >
                                  Complete
                                </button>
                              )}
                              {(b.status === 'confirmed' ||
                                b.status === 'completed') && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenCreditBooking(b)}
                                  className="px-2.5 py-1 text-xs bg-[#E8D5C4] text-[#171513] hover:bg-[#9B322C] hover:text-[#F5EFE8]"
                                >
                                  Add Stamp
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingBooking(b);
                                  setReschedDate(b.appointmentDate);
                                  setReschedTime(b.startTime);
                                  setReschedStaffId(
                                    b.staffId ? String(b.staffId) : '',
                                  );
                                }}
                                className="px-2.5 py-1 text-xs border border-[#171513]/20 hover:border-[#171513]"
                              >
                                Reschedule
                              </button>
                              {b.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBookingStatus(b, 'cancelled')
                                  }
                                  className="px-2.5 py-1 text-xs text-[#9B322C] hover:underline"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 1B: IRUM KHAN REWARDS */}
            {activeTab === 'rewards' && (
              <AdminRewardsTab
                onNotify={notify}
                onRefreshPublic={refreshPublicData}
                previewMode={isPreviewOnly}
              />
            )}

            {/* TAB 2: SERVICES & PRICING */}
            {activeTab === 'services' && overview && (
              <div className="space-y-8">
                <div className="bg-white border border-[#171513]/12 p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171513]/10 pb-4">
                    <div>
                      <h2 className="font-serif-editorial text-2xl">
                        Price Visibility Control
                      </h2>
                      <p className="text-xs text-[#171513]/70">
                        Hide prices globally to show &ldquo;Price on consultation&rdquo; or display approved prices on both Services and Booking pages.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (guardPreviewWrite()) return;
                        if (!settingsDraft || !overview?.settings) return;
                        const updated = {
                          ...settingsDraft,
                          showPrices: !settingsDraft.showPrices,
                        };
                        setSettingsDraft(updated);
                        await adminSaveSettings(updated, overview.settings);
                        await Promise.all([loadOverview(), refreshPublicData()]);
                        notify(
                          updated.showPrices
                            ? 'Public prices enabled'
                            : 'Public prices hidden',
                        );
                      }}
                      className={`px-4 py-2 text-xs tracking-[0.14em] uppercase border ${
                        settingsDraft?.showPrices
                          ? 'bg-[#9B322C] text-[#F5EFE8] border-[#9B322C]'
                          : 'bg-[#F5EFE8] text-[#171513] border-[#171513]/20'
                      }`}
                    >
                      {settingsDraft?.showPrices
                        ? 'Prices Visible Publicly'
                        : 'Prices Hidden Publicly'}
                    </button>
                  </div>

                  <div className="space-y-3">
                    {overview.services.map((srv) => (
                      <div
                        key={srv.id}
                        className="border border-[#171513]/12 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 max-w-md">
                          <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                            {srv.category}
                          </p>
                          <p className="font-serif-editorial text-xl">
                            {srv.name}
                          </p>
                          <p className="text-xs text-[#171513]/70">
                            {srv.shortDescription}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <label className="text-xs text-[#A99586] flex flex-col gap-1">
                            <span>Price (PKR)</span>
                            <input
                              type="number"
                              defaultValue={srv.priceAmount ?? ''}
                              placeholder="Unset"
                              onBlur={(e) => {
                                const val = e.target.value.trim();
                                const num = val ? Number(val) : null;
                                if (num !== srv.priceAmount) {
                                  handleQuickUpdateService(srv, {
                                    priceAmount: num,
                                  });
                                }
                              }}
                              className="w-28 h-9 px-2.5 border border-[#171513]/20 text-xs tabular-nums text-[#171513]"
                            />
                          </label>

                          <label className="text-xs text-[#A99586] flex flex-col gap-1">
                            <span>Slot Mins</span>
                            <input
                              type="number"
                              min={15}
                              max={480}
                              defaultValue={srv.bookingDurationMinutes}
                              onBlur={(e) => {
                                const num = Number(e.target.value);
                                if (
                                  num >= 15 &&
                                  num !== srv.bookingDurationMinutes
                                ) {
                                  handleQuickUpdateService(srv, {
                                    bookingDurationMinutes: num,
                                  });
                                }
                              }}
                              className="w-24 h-9 px-2.5 border border-[#171513]/20 text-xs tabular-nums text-[#171513]"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() =>
                              handleQuickUpdateService(srv, {
                                durationConfirmed: !srv.durationConfirmed,
                              })
                            }
                            className={`h-9 px-3 text-xs border ${
                              srv.durationConfirmed
                                ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                                : 'border-[#171513]/20 text-[#171513]/70'
                            }`}
                          >
                            {srv.durationConfirmed
                              ? 'Duration Public'
                              : 'By Consultation'}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleQuickUpdateService(srv, {
                                featured: !srv.featured,
                              })
                            }
                            className={`h-9 px-3 text-xs border ${
                              srv.featured
                                ? 'bg-[#E8D5C4] border-[#171513]/40'
                                : 'border-[#171513]/20 text-[#171513]/70'
                            }`}
                          >
                            {srv.featured ? 'Featured' : 'Standard'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteService(srv.id)}
                            aria-label={`Remove ${srv.name}`}
                            className="h-9 w-9 flex items-center justify-center border border-[#9B322C]/30 text-[#9B322C] hover:bg-[#9B322C] hover:text-white"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add Service Form */}
                <form
                  onSubmit={handleCreateService}
                  className="bg-white border border-[#171513]/12 p-6 space-y-5"
                >
                  <h3 className="font-serif-editorial text-2xl">
                    Add New Service
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="Service Name"
                      value={newService.name}
                      onChange={(e) =>
                        setNewService({ ...newService, name: e.target.value })
                      }
                      className="h-11 px-3 border border-[#171513]/20 text-sm"
                    />
                    <select
                      value={newService.category}
                      onChange={(e) =>
                        setNewService({
                          ...newService,
                          category: e.target.value,
                        })
                      }
                      className="h-11 px-3 border border-[#171513]/20 text-sm bg-white"
                    >
                      <option>Bridal &amp; Makeup</option>
                      <option>Hair Atelier</option>
                      <option>Skin &amp; Spa</option>
                      <option>Nails &amp; Lashes</option>
                      <option>Academy</option>
                    </select>
                    <input
                      type="number"
                      min={15}
                      max={480}
                      placeholder="Slot Duration (minutes)"
                      value={newService.bookingDurationMinutes}
                      onChange={(e) =>
                        setNewService({
                          ...newService,
                          bookingDurationMinutes: Number(e.target.value),
                        })
                      }
                      className="h-11 px-3 border border-[#171513]/20 text-sm tabular-nums"
                    />
                    <input
                      type="number"
                      placeholder="Optional Price (PKR)"
                      value={newService.priceAmount}
                      onChange={(e) =>
                        setNewService({
                          ...newService,
                          priceAmount: e.target.value,
                        })
                      }
                      className="h-11 px-3 border border-[#171513]/20 text-sm tabular-nums"
                    />
                    <input
                      type="text"
                      placeholder="Image URL (/src/assets/... or https://...)"
                      value={newService.imageUrl}
                      onChange={(e) =>
                        setNewService({
                          ...newService,
                          imageUrl: e.target.value,
                        })
                      }
                      className="h-11 px-3 border border-[#171513]/20 text-sm sm:col-span-2"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Short editorial description"
                      value={newService.shortDescription}
                      onChange={(e) =>
                        setNewService({
                          ...newService,
                          shortDescription: e.target.value,
                        })
                      }
                      className="h-11 px-3 border border-[#171513]/20 text-sm sm:col-span-2 lg:col-span-3"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Service</span>
                  </button>
                </form>
              </div>
            )}

            {/* TAB 2B: PRODUCTS MANAGEMENT */}
            {activeTab === 'products' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 bg-white border border-[#171513]/12 p-6 space-y-4">
                  <div className="border-b border-[#171513]/10 pb-3">
                    <h2 className="font-serif-editorial text-2xl">
                      Salon Products Catalogue
                    </h2>
                    <p className="text-xs text-[#171513]/70">
                      The Products page stays hidden from visitors until at least one active product is listed here.
                    </p>
                  </div>
                  {loadingProducts ? (
                    <p className="text-sm text-[#A99586] py-6">Loading products...</p>
                  ) : products.length === 0 ? (
                    <p className="text-sm text-[#A99586] py-6 border border-dashed border-[#171513]/15 text-center">
                      No products added yet. Add verified products (e.g. Kevin Murphy, Thalgo, Emme) using the form.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {products.map((prod) => (
                        <div
                          key={prod.docId}
                          className="border border-[#171513]/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {prod.imageUrl ? (
                              <img
                                src={prod.imageUrl}
                                alt={prod.name}
                                className="w-16 h-16 object-cover shrink-0 border border-[#171513]/10"
                              />
                            ) : (
                              <div className="w-16 h-16 bg-[#F5EFE8] shrink-0 flex items-center justify-center text-[10px] uppercase text-[#A99586]">
                                No photo
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="text-[11px] uppercase tracking-[0.12em] text-[#9B322C]">
                                {prod.brand}
                              </p>
                              <p className="font-serif-editorial text-xl truncate">
                                {prod.name}
                              </p>
                              <p className="text-xs text-[#171513]/70 tabular-nums">
                                {prod.priceAmount && prod.priceAmount > 0
                                  ? `PKR ${prod.priceAmount.toLocaleString('en-PK')}`
                                  : prod.priceDisplay || 'Price on consultation'}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleProduct(prod, { inStock: !prod.inStock })
                              }
                              className={`h-9 px-3 text-xs border ${
                                prod.inStock
                                  ? 'bg-emerald-50 text-emerald-900 border-emerald-700/30'
                                  : 'bg-[#F5EFE8] text-[#9B322C] border-[#9B322C]/30'
                              }`}
                            >
                              {prod.inStock ? 'In Stock' : 'Out of Stock'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleProduct(prod, { active: !prod.active })
                              }
                              className={`h-9 px-3 text-xs border ${
                                prod.active
                                  ? 'bg-[#171513] text-[#F5EFE8] border-[#171513]'
                                  : 'border-[#171513]/20 text-[#171513]/65'
                              }`}
                            >
                              {prod.active ? 'Visible' : 'Hidden'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(prod)}
                              aria-label={`Delete ${prod.name}`}
                              className="h-9 w-9 flex items-center justify-center border border-[#9B322C]/30 text-[#9B322C] hover:bg-[#9B322C] hover:text-white"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleCreateProduct}
                  className="lg:col-span-5 bg-white border border-[#171513]/12 p-6 space-y-4 self-start"
                >
                  <h3 className="font-serif-editorial text-2xl">Add Product</h3>
                  <input
                    type="text"
                    required
                    placeholder="Product Name *"
                    value={newProduct.name}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, name: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                  />
                  <input
                    type="text"
                    required
                    list="salon-product-brands"
                    placeholder="Brand (e.g. Kevin Murphy) *"
                    value={newProduct.brand}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, brand: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                  />
                  <datalist id="salon-product-brands">
                    <option value="Kevin Murphy" />
                    <option value="Thalgo" />
                    <option value="Emme" />
                  </datalist>
                  <input
                    type="number"
                    min={0}
                    placeholder="Approved Price in PKR (optional)"
                    value={newProduct.priceAmount}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, priceAmount: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-[#171513]/20 text-sm tabular-nums"
                  />
                  <input
                    type="url"
                    placeholder="Photo URL (https://...)"
                    value={newProduct.imageUrl}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, imageUrl: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                  />
                  <textarea
                    rows={3}
                    placeholder="Short product description (optional)"
                    value={newProduct.description}
                    onChange={(e) =>
                      setNewProduct({
                        ...newProduct,
                        description: e.target.value,
                      })
                    }
                    className="w-full p-3 border border-[#171513]/20 text-sm"
                  />
                  <div className="flex items-center gap-6 text-xs">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={newProduct.inStock}
                        onChange={(e) =>
                          setNewProduct({
                            ...newProduct,
                            inStock: e.target.checked,
                          })
                        }
                      />
                      <span>In Stock</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={newProduct.active}
                        onChange={(e) =>
                          setNewProduct({
                            ...newProduct,
                            active: e.target.checked,
                          })
                        }
                      />
                      <span>Visible on /products</span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="w-full h-11 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase"
                  >
                    Add Product
                  </button>
                </form>
              </div>
            )}

            {/* TAB 2C: ACADEMY ENQUIRIES */}
            {activeTab === 'academy' && (
              <div className="bg-white border border-[#171513]/12 p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#171513]/10 pb-4">
                  <div>
                    <h2 className="font-serif-editorial text-2xl">
                      Academy Enquiries (Separate from Salon Bookings)
                    </h2>
                    <p className="text-xs text-[#171513]/70">
                      Students who submit the admission enquiry form on /academy appear here.
                    </p>
                  </div>
                  <span className="text-xs uppercase tracking-[0.12em] text-[#A99586] tabular-nums">
                    {academyEnquiries.length} Total Enquiries
                  </span>
                </div>
                {loadingAcademy ? (
                  <p className="text-sm text-[#A99586] py-6">Loading enquiries...</p>
                ) : academyEnquiries.length === 0 ? (
                  <p className="text-sm text-[#A99586] py-10 text-center border border-dashed border-[#171513]/15">
                    No academy enquiries received yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-[#171513]/15 text-xs tracking-[0.12em] uppercase text-[#A99586]">
                          <th className="py-3 pr-4">Student</th>
                          <th className="py-3 pr-4">Course &amp; Branch</th>
                          <th className="py-3 pr-4">Message</th>
                          <th className="py-3 pr-4">Date</th>
                          <th className="py-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#171513]/10">
                        {academyEnquiries.map((enq) => (
                          <tr key={enq.docId} className="hover:bg-[#F5EFE8]/50">
                            <td className="py-3.5 pr-4">
                              <div className="font-medium">{enq.name}</div>
                              <div className="text-xs text-[#A99586] tabular-nums">
                                <a
                                  href={`tel:${enq.phone.replace(/\s+/g, '')}`}
                                  className="underline hover:text-[#9B322C]"
                                >
                                  {enq.phone}
                                </a>
                                {enq.email ? ` · ${enq.email}` : ''}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4">
                              <div className="font-medium text-xs">
                                {enq.courseName}
                              </div>
                              <div className="text-xs text-[#9B322C]">
                                Branch: {enq.preferredBranch}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-[#171513]/75 max-w-xs">
                              {enq.message || '—'}
                            </td>
                            <td className="py-3.5 pr-4 text-xs tabular-nums text-[#A99586] whitespace-nowrap">
                              {enq.createdAt.slice(0, 10)}
                            </td>
                            <td className="py-3.5 text-right whitespace-nowrap">
                              <select
                                aria-label={`Status for ${enq.name}`}
                                value={enq.status}
                                onChange={(e) => {
                                  if (!enq.docId) return;
                                  handleAcademyStatusChange(
                                    enq.docId,
                                    e.target.value,
                                  );
                                }}
                                className="h-9 px-2.5 border border-[#171513]/20 text-xs bg-white uppercase tracking-wider"
                              >
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="enrolled">Enrolled</option>
                                <option value="closed">Closed</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: STAFF */}
            {activeTab === 'staff' && overview && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 bg-white border border-[#171513]/12 p-6 space-y-4">
                  <h2 className="font-serif-editorial text-2xl">
                    Verified Specialists
                  </h2>
                  {overview.staff.filter((s) => s.active !== false).length ===
                  0 ? (
                    <p className="text-sm text-[#A99586] py-6">
                      No individual staff members added yet. Add verified salon stylists or makeup artists to enable specialist selection during booking.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#171513]/10">
                      {overview.staff
                        .filter((s) => s.active !== false)
                        .map((member) => (
                          <div
                            key={member.id}
                            className="py-4 flex items-center justify-between gap-4"
                          >
                            <div>
                              <p className="font-serif-editorial text-xl">
                                {member.name}
                              </p>
                              <p className="text-xs tracking-[0.12em] uppercase text-[#9B322C]">
                                {member.role} · {member.specialties}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveStaff(member.id)}
                              className="p-2 text-[#9B322C] hover:bg-[#9B322C]/10"
                              aria-label={`Remove ${member.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleAddStaff}
                  className="lg:col-span-5 bg-white border border-[#171513]/12 p-6 space-y-4 self-start"
                >
                  <h3 className="font-serif-editorial text-2xl">
                    Add Specialist
                  </h3>
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={newStaff.name}
                    onChange={(e) =>
                      setNewStaff({ ...newStaff, name: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Role (e.g., Senior Hair Stylist)"
                    value={newStaff.role}
                    onChange={(e) =>
                      setNewStaff({ ...newStaff, role: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Specialties (e.g., Bridal, Balayage)"
                    value={newStaff.specialties}
                    onChange={(e) =>
                      setNewStaff({ ...newStaff, specialties: e.target.value })
                    }
                    className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                  />
                  <textarea
                    rows={3}
                    placeholder="Short verified bio (optional)"
                    value={newStaff.bio}
                    onChange={(e) =>
                      setNewStaff({ ...newStaff, bio: e.target.value })
                    }
                    className="w-full p-3 border border-[#171513]/20 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full h-11 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase"
                  >
                    Add Specialist
                  </button>
                </form>
              </div>
            )}

            {/* TAB 4: WORKING HOURS & BLOCKED DATES */}
            {activeTab === 'schedule' && overview && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 bg-white border border-[#171513]/12 p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif-editorial text-2xl">
                      Weekly Working Hours
                    </h2>
                    <button
                      type="button"
                      onClick={handleSaveHours}
                      className="px-5 py-2.5 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.14em] uppercase hover:bg-[#9B322C]"
                    >
                      Save Schedule
                    </button>
                  </div>
                  <div className="divide-y divide-[#171513]/10">
                    {hoursDraft.map((h, idx) => (
                      <div
                        key={h.dayOfWeek}
                        className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-3 w-36">
                          <input
                            type="checkbox"
                            checked={h.isOpen}
                            onChange={(e) => {
                              const copy = [...hoursDraft];
                              copy[idx] = { ...h, isOpen: e.target.checked };
                              setHoursDraft(copy);
                            }}
                          />
                          <span className="font-medium">{h.dayLabel}</span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums">
                          <input
                            type="time"
                            value={h.openTime}
                            disabled={!h.isOpen}
                            onChange={(e) => {
                              const copy = [...hoursDraft];
                              copy[idx] = { ...h, openTime: e.target.value };
                              setHoursDraft(copy);
                            }}
                            className="h-9 px-2 border border-[#171513]/20 text-xs disabled:opacity-40"
                          />
                          <span>to</span>
                          <input
                            type="time"
                            value={h.closeTime}
                            disabled={!h.isOpen}
                            onChange={(e) => {
                              const copy = [...hoursDraft];
                              copy[idx] = { ...h, closeTime: e.target.value };
                              setHoursDraft(copy);
                            }}
                            className="h-9 px-2 border border-[#171513]/20 text-xs disabled:opacity-40"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-6">
                  <form
                    onSubmit={handleBlockDate}
                    className="bg-white border border-[#171513]/12 p-6 space-y-4"
                  >
                    <h3 className="font-serif-editorial text-2xl">
                      Block Date or Holiday
                    </h3>
                    <input
                      type="date"
                      required
                      value={newBlock.blockedDate}
                      onChange={(e) =>
                        setNewBlock({ ...newBlock, blockedDate: e.target.value })
                      }
                      className="w-full h-11 px-3 border border-[#171513]/20 text-sm tabular-nums"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Reason (e.g., Eid Holiday, Private Event)"
                      value={newBlock.reason}
                      onChange={(e) =>
                        setNewBlock({ ...newBlock, reason: e.target.value })
                      }
                      className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                    />
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={newBlock.allDay}
                        onChange={(e) =>
                          setNewBlock({ ...newBlock, allDay: e.target.checked })
                        }
                      />
                      <span>Block entire day</span>
                    </label>
                    {!newBlock.allDay && (
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="time"
                          value={newBlock.startTime}
                          onChange={(e) =>
                            setNewBlock({
                              ...newBlock,
                              startTime: e.target.value,
                            })
                          }
                          className="h-10 px-2 border border-[#171513]/20 text-xs"
                        />
                        <input
                          type="time"
                          value={newBlock.endTime}
                          onChange={(e) =>
                            setNewBlock({
                              ...newBlock,
                              endTime: e.target.value,
                            })
                          }
                          className="h-10 px-2 border border-[#171513]/20 text-xs"
                        />
                      </div>
                    )}
                    <button
                      type="submit"
                      className="w-full h-11 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase"
                    >
                      Block Availability
                    </button>
                  </form>

                  <div className="bg-white border border-[#171513]/12 p-6 space-y-3">
                    <h3 className="font-serif-editorial text-2xl">
                      Blocked Dates
                    </h3>
                    {overview.blockedDates.length === 0 ? (
                      <p className="text-xs text-[#A99586]">
                        No blocked dates configured.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#171513]/10">
                        {overview.blockedDates.map((bd) => (
                          <div
                            key={bd.id}
                            className="py-2.5 flex items-center justify-between gap-3 text-xs"
                          >
                            <div>
                              <span className="font-medium tabular-nums">
                                {bd.blockedDate}
                              </span>{' '}
                              · <span>{bd.reason}</span>
                              {!bd.allDay && bd.startTime && bd.endTime && (
                                <span className="text-[#A99586]">
                                  {' '}
                                  ({bd.startTime}–{bd.endTime})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveBlock(bd.id)}
                              className="text-[#9B322C] hover:underline"
                            >
                              Unblock
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: GALLERY & VERIFIED REVIEWS */}
            {activeTab === 'gallery' && overview && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-6">
                  <div className="bg-white border border-[#171513]/12 p-6 space-y-4">
                    <h2 className="font-serif-editorial text-2xl">
                      Portfolio Photographs
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {overview.gallery.map((g) => (
                        <div
                          key={g.id}
                          className="border border-[#171513]/12 overflow-hidden"
                        >
                          <img
                            src={g.imageUrl}
                            alt={g.title}
                            className="w-full h-36 object-cover"
                          />
                          <div className="p-3 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-medium truncate">
                                {g.title}
                              </p>
                              <p className="text-[11px] text-[#A99586]">
                                {g.category}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteGallery(g.id)}
                              className="p-1.5 text-[#9B322C] hover:bg-[#9B322C]/10"
                              aria-label={`Delete ${g.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-[#171513]/12 p-6 space-y-4">
                    <h2 className="font-serif-editorial text-2xl">
                      Verified Client Reviews
                    </h2>
                    {overview.testimonials.length === 0 ? (
                      <p className="text-xs text-[#A99586]">
                        No testimonials published yet. Add verified client feedback using the form.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#171513]/10">
                        {overview.testimonials.map((t) => (
                          <div
                            key={t.id}
                            className="py-3 flex items-start justify-between gap-4 text-sm"
                          >
                            <div>
                              <p className="italic">&ldquo;{t.quote}&rdquo;</p>
                              <p className="text-xs text-[#A99586] mt-1">
                                — {t.clientName} · {t.serviceCategory}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteTestimonial(t.id)}
                              className="text-[#9B322C]"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-6">
                  <form
                    onSubmit={handleAddGallery}
                    className="bg-white border border-[#171513]/12 p-6 space-y-4"
                  >
                    <h3 className="font-serif-editorial text-2xl">
                      Add Portfolio Photograph
                    </h3>
                    <input
                      type="text"
                      required
                      placeholder="Title"
                      value={newGallery.title}
                      onChange={(e) =>
                        setNewGallery({ ...newGallery, title: e.target.value })
                      }
                      className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                    />
                    <select
                      value={newGallery.category}
                      onChange={(e) =>
                        setNewGallery({
                          ...newGallery,
                          category: e.target.value,
                        })
                      }
                      className="w-full h-11 px-3 border border-[#171513]/20 text-sm bg-white"
                    >
                      <option>Bridal</option>
                      <option>Hair</option>
                      <option>Makeup</option>
                      <option>Skin &amp; Spa</option>
                      <option>Interiors</option>
                    </select>
                    <input
                      type="url"
                      required
                      placeholder="https://... (hosted Instagram or CDN image URL)"
                      value={newGallery.imageUrl}
                      onChange={(e) =>
                        setNewGallery({
                          ...newGallery,
                          imageUrl: e.target.value,
                        })
                      }
                      className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Caption"
                      value={newGallery.caption}
                      onChange={(e) =>
                        setNewGallery({
                          ...newGallery,
                          caption: e.target.value,
                        })
                      }
                      className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full h-11 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase"
                    >
                      Add to Gallery
                    </button>
                  </form>

                  <form
                    onSubmit={handleAddTestimonial}
                    className="bg-white border border-[#171513]/12 p-6 space-y-4"
                  >
                    <h3 className="font-serif-editorial text-2xl">
                      Publish Verified Client Review
                    </h3>
                    <input
                      type="text"
                      required
                      placeholder="Client Name"
                      value={newTestimonial.clientName}
                      onChange={(e) =>
                        setNewTestimonial({
                          ...newTestimonial,
                          clientName: e.target.value,
                        })
                      }
                      className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Service Category"
                      value={newTestimonial.serviceCategory}
                      onChange={(e) =>
                        setNewTestimonial({
                          ...newTestimonial,
                          serviceCategory: e.target.value,
                        })
                      }
                      className="w-full h-11 px-3 border border-[#171513]/20 text-sm"
                    />
                    <textarea
                      rows={3}
                      required
                      placeholder="Exact verified client quote..."
                      value={newTestimonial.quote}
                      onChange={(e) =>
                        setNewTestimonial({
                          ...newTestimonial,
                          quote: e.target.value,
                        })
                      }
                      className="w-full p-3 border border-[#171513]/20 text-sm"
                    />
                    <button
                      type="submit"
                      className="w-full h-11 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase"
                    >
                      Publish Review
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 6: SETTINGS & INBOX */}
            {activeTab === 'settings' && overview && settingsDraft && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleSaveSettings}
                  className="lg:col-span-6 bg-white border border-[#171513]/12 p-6 space-y-4"
                >
                  <h2 className="font-serif-editorial text-2xl">
                    Salon Contact &amp; Booking Rules
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Salon Name
                      </span>
                      <input
                        type="text"
                        value={settingsDraft.salonName}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            salonName: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Primary Phone
                      </span>
                      <input
                        type="text"
                        value={settingsDraft.phonePrimary}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            phonePrimary: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        WhatsApp Number
                      </span>
                      <input
                        type="text"
                        value={settingsDraft.phoneWhatsapp}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            phoneWhatsapp: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Public Email (leave blank to hide)
                      </span>
                      <input
                        type="email"
                        placeholder="Optional new email address"
                        value={settingsDraft.email}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            email: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                      />
                    </label>
                    <label className="space-y-1 text-xs sm:col-span-2">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Street Address (G-10 Main Branch)
                      </span>
                      <input
                        type="text"
                        value={settingsDraft.address}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            address: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Salon Instagram Handle
                      </span>
                      <input
                        type="text"
                        value={settingsDraft.instagramHandle}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            instagramHandle: e.target.value,
                          })
                        }
                        className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                      />
                    </label>
                    <label className="space-y-1 text-xs">
                      <span className="uppercase tracking-wider text-[#A99586]">
                        Cancellation Notice (Hours)
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={168}
                        value={settingsDraft.cancellationHours}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            cancellationHours: Number(e.target.value),
                          })
                        }
                        className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
                      />
                    </label>
                    <div className="sm:col-span-2 border-t border-[#171513]/10 pt-4 mt-1">
                      <p className="text-xs uppercase tracking-wider text-[#9B322C] font-medium mb-3">
                        Meet Irum Khan Media &amp; Personal Instagram
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="space-y-1 text-xs">
                          <span className="uppercase tracking-wider text-[#A99586]">
                            Irum Khan Photo URL
                          </span>
                          <input
                            type="url"
                            placeholder="https://..."
                            value={settingsDraft.irumPhotoUrl || ''}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                irumPhotoUrl: e.target.value,
                              })
                            }
                            className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                          />
                        </label>
                        <label className="space-y-1 text-xs">
                          <span className="uppercase tracking-wider text-[#A99586]">
                            Irum Khan Short Video URL
                          </span>
                          <input
                            type="url"
                            placeholder="https://... (mp4 or video link)"
                            value={settingsDraft.irumVideoUrl || ''}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                irumVideoUrl: e.target.value,
                              })
                            }
                            className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                          />
                        </label>
                        <label className="space-y-1 text-xs">
                          <span className="uppercase tracking-wider text-[#A99586]">
                            Personal Instagram Handle
                          </span>
                          <input
                            type="text"
                            placeholder="Leave blank to hide"
                            value={settingsDraft.irumInstagramHandle || ''}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                irumInstagramHandle: e.target.value,
                              })
                            }
                            className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                          />
                        </label>
                        <label className="space-y-1 text-xs">
                          <span className="uppercase tracking-wider text-[#A99586]">
                            Personal Instagram URL
                          </span>
                          <input
                            type="url"
                            placeholder="https://www.instagram.com/..."
                            value={settingsDraft.irumInstagramUrl || ''}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                irumInstagramUrl: e.target.value,
                              })
                            }
                            className="w-full h-10 px-3 border border-[#171513]/20 text-sm"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs pt-2">
                    <input
                      type="checkbox"
                      checked={settingsDraft.allowStaffSelection}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          allowStaffSelection: e.target.checked,
                        })
                      }
                    />
                    <span>Allow clients to select preferred specialist</span>
                  </label>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#9B322C] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase"
                  >
                    Save Settings
                  </button>
                </form>

                <div className="lg:col-span-6 bg-white border border-[#171513]/12 p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#9B322C]" />
                    <h2 className="font-serif-editorial text-2xl">
                      Contact Inquiries
                    </h2>
                  </div>
                  {overview.messages.length === 0 ? (
                    <p className="text-xs text-[#A99586]">
                      No contact inquiries received yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#171513]/10 max-h-[520px] overflow-y-auto">
                      {overview.messages.map((m) => (
                        <div key={m.id} className="py-4 space-y-1.5 text-sm">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium">{m.name}</span>
                            <span className="text-xs uppercase tracking-wider text-[#A99586]">
                              {m.status}
                            </span>
                          </div>
                          <p className="text-xs text-[#A99586] tabular-nums">
                            {m.email} {m.phone ? `· ${m.phone}` : ''}
                          </p>
                          <p className="text-xs font-medium text-[#9B322C]">
                            {m.subject}
                          </p>
                          <p className="text-sm text-[#171513]/80">{m.message}</p>
                          {m.status !== 'resolved' && (
                            <button
                              type="button"
                              onClick={() => handleMarkMessage(m.id, 'resolved')}
                              className="inline-flex items-center gap-1 text-xs text-[#171513] underline pt-1"
                            >
                              <Check className="w-3 h-3" />
                              <span>Mark Resolved</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 7: THE BEAUTY EDIT NEWSLETTER (BREVO FREE PLAN) */}
            {activeTab === 'newsletter' && overview && (
              <div
                className="bg-white border border-[#171513]/12 p-6 space-y-6"
                data-testid="admin-newsletter-panel"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#171513]/10 pb-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#9B322C]" />
                      <h2 className="font-serif-editorial text-2xl">
                        {NEWSLETTER_BRAND.name}
                      </h2>
                    </div>
                    <p className="text-xs text-[#A99586]">
                      List: {NEWSLETTER_BRAND.listName} · Active subscribers:{' '}
                      {stats.activeSubscribers} · Export CSV directly formatted
                      for Brevo Free import.
                    </p>
                  </div>

                  <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate('/newsletter')}
                      className="inline-flex items-center gap-2 px-3.5 py-2.5 border border-[#171513]/20 text-xs tracking-[0.12em] uppercase whitespace-nowrap hover:border-[#171513] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Templates &amp; Setup</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyActiveNewsletterEmails}
                      className="inline-flex items-center gap-2 px-3.5 py-2.5 border border-[#171513]/20 text-xs tracking-[0.12em] uppercase whitespace-nowrap hover:border-[#171513] transition-colors"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Active Emails</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadNewsletterCsv}
                      className="inline-flex items-center gap-2 px-3.5 py-2.5 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.12em] uppercase whitespace-nowrap hover:bg-[#9B322C] transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export Brevo CSV</span>
                    </button>
                  </div>
                </div>

                {/* Live Brevo Free Plan Status Strip */}
                <div
                  data-testid="admin-brevo-status"
                  className="p-4 rounded-xl bg-[#F5EFE8] border border-[#171513]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  {brevoStatus?.configured ? (
                    <div className="flex items-start sm:items-center gap-2 text-[#171513]">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>
                        <strong>Connected:</strong> {brevoStatus.planName} ·{' '}
                        {brevoStatus.sendsRemainingToday}/
                        {brevoStatus.dailySendLimit} free sends left today ·{' '}
                        {brevoStatus.contactStorageLimit.toLocaleString()}{' '}
                        contact limit.
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-start sm:items-center gap-2 text-[#171513]">
                      <AlertCircle className="w-4 h-4 text-[#9B322C] shrink-0" />
                      <span>
                        <strong>Awaiting Free Setup:</strong> Add{' '}
                        <code>BREVO_API_KEY</code>, <code>BREVO_LIST_ID</code>,
                        and <code>BREVO_SENDER_EMAIL</code> in server secrets to
                        activate live Brevo Free plan sync (PKR 0 · 300
                        emails/day · 100,000 contacts).
                      </span>
                    </div>
                  )}
                  <span className="text-[11px] uppercase tracking-[0.12em] text-[#A99586] whitespace-nowrap">
                    Free Plan Only · PKR 0
                  </span>
                </div>

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'subscribed', 'unsubscribed'] as const).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setNewsletterFilter(st)}
                          className={`px-3 py-1.5 text-xs tracking-[0.12em] uppercase border ${
                            newsletterFilter === st
                              ? 'bg-[#9B322C] text-[#F5EFE8] border-[#9B322C]'
                              : 'border-[#171513]/15 text-[#171513]/75'
                          }`}
                        >
                          {st}
                        </button>
                      ),
                    )}
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <select
                      aria-label="Filter by category"
                      value={newsletterInterestFilter}
                      onChange={(e) =>
                        setNewsletterInterestFilter(e.target.value)
                      }
                      className="h-10 px-3 border border-[#171513]/20 text-xs bg-white"
                    >
                      <option value="all">All Categories</option>
                      {NEWSLETTER_INTERESTS.map((topic) => (
                        <option key={topic} value={topic}>
                          {topic}
                        </option>
                      ))}
                    </select>
                    <input
                      type="search"
                      value={newsletterSearch}
                      onChange={(e) => setNewsletterSearch(e.target.value)}
                      placeholder="Search email or name..."
                      className="h-10 px-3.5 border border-[#171513]/20 text-sm w-full sm:w-60"
                    />
                  </div>
                </div>

                {filteredNewsletterSubscribers.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#A99586] border border-dashed border-[#171513]/15 space-y-1">
                    {isPreviewOnly ? (
                      <>
                        <p className="font-medium text-[#171513]">
                          Read-Only Preview Mode
                        </p>
                        <p>
                          Subscriber email addresses are hidden until you sign
                          in as a verified administrator.
                        </p>
                      </>
                    ) : (
                      <p>No newsletter subscribers match the selected filter.</p>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm border-collapse">
                      <thead>
                        <tr className="border-b border-[#171513]/15 text-xs tracking-[0.12em] uppercase text-[#A99586]">
                          <th className="py-3 pr-4">Email</th>
                          <th className="py-3 pr-4">Guest Name</th>
                          <th className="py-3 pr-4">Birthday</th>
                          <th className="py-3 pr-4">Consent</th>
                          <th className="py-3 pr-4">Category</th>
                          <th className="py-3 pr-4">Source</th>
                          <th className="py-3 pr-4">Subscribed</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#171513]/10">
                        {filteredNewsletterSubscribers.map((sub) => (
                          <tr
                            key={sub.subscriberKey}
                            className="hover:bg-[#F5EFE8]/50"
                          >
                            <td className="py-3.5 pr-4 font-medium">
                              {sub.email}
                            </td>
                            <td className="py-3.5 pr-4 text-[#171513]/80">
                              {sub.fullName || '—'}
                            </td>
                            <td className="py-3.5 pr-4 text-xs tabular-nums text-[#A99586]">
                              {sub.birthday || '—'}
                            </td>
                            <td className="py-3.5 pr-4 text-xs">
                              {sub.marketingConsent ? 'Yes' : 'No'}
                            </td>
                            <td className="py-3.5 pr-4 text-xs">
                              {sub.interest}
                            </td>
                            <td className="py-3.5 pr-4 text-xs uppercase tracking-wider text-[#A99586]">
                              {sub.source}
                            </td>
                            <td className="py-3.5 pr-4 text-xs tabular-nums text-[#A99586]">
                              {sub.createdAt.slice(0, 10)}
                            </td>
                            <td className="py-3.5 pr-4">
                              <span
                                className={`text-xs uppercase tracking-[0.1em] font-medium ${
                                  sub.status === 'subscribed'
                                    ? 'text-emerald-800'
                                    : 'text-[#A99586]'
                                }`}
                              >
                                {sub.status}
                              </span>
                            </td>
                            <td className="py-3.5 text-right whitespace-nowrap space-x-2">
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleNewsletterStatus(
                                    sub,
                                    sub.status === 'subscribed'
                                      ? 'unsubscribed'
                                      : 'subscribed',
                                  )
                                }
                                className="px-2.5 py-1 text-xs border border-[#171513]/20 hover:border-[#171513]"
                              >
                                {sub.status === 'subscribed'
                                  ? 'Unsubscribe'
                                  : 'Resubscribe'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteNewsletterSubscriber(sub)
                                }
                                aria-label={`Delete ${sub.email}`}
                                className="p-1.5 text-[#9B322C] hover:bg-[#9B322C]/10 align-middle"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Reschedule Modal */}
      {editingBooking && (
        <div className="fixed inset-0 z-50 bg-[#0D0C0B]/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveBookingEdit}
            className="bg-white border border-[#171513]/15 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-2xl">
                Reschedule {editingBooking.bookingRef}
              </h3>
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="uppercase tracking-wider text-[#A99586]">
                Date
              </span>
              <input
                type="date"
                required
                value={reschedDate}
                onChange={(e) => setReschedDate(e.target.value)}
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="uppercase tracking-wider text-[#A99586]">
                Start Time
              </span>
              <input
                type="time"
                required
                value={reschedTime}
                onChange={(e) => setReschedTime(e.target.value)}
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>
            {overview && overview.staff.length > 0 && (
              <label className="block space-y-1 text-xs">
                <span className="uppercase tracking-wider text-[#A99586]">
                  Specialist
                </span>
                <select
                  value={reschedStaffId}
                  onChange={(e) => setReschedStaffId(e.target.value)}
                  className="w-full h-10 px-3 border border-[#171513]/20 text-sm bg-white"
                >
                  <option value="">Next Available Specialist</option>
                  {overview.staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingBooking(null)}
                className="px-4 py-2 text-xs uppercase border border-[#171513]/20"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs uppercase bg-[#9B322C] text-[#F5EFE8]"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Visit Stamp Modal */}
      {creditBooking && (
        <div className="fixed inset-0 z-50 bg-[#0D0C0B]/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCreditBooking}
            className="bg-white border border-[#171513]/15 max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-editorial text-2xl">
                Add Digital Stamp · {creditBooking.bookingRef}
              </h3>
              <button
                type="button"
                onClick={() => setCreditBooking(null)}
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-[#171513]/80 space-y-1 bg-[#F5EFE8] p-3.5 border border-[#171513]/10">
              <p className="font-medium text-sm text-[#171513]">
                {creditBooking.customerName}
              </p>
              <p className="tabular-nums">
                {creditBooking.customerPhone} · Branch:{' '}
                {creditBooking.branchName || (creditBooking.branchId === 'f6' ? 'F-6' : 'G-10')}
              </p>
              <p className="text-[#9B322C]">
                {creditLoading
                  ? 'Checking digital stamp card...'
                  : creditMember
                    ? `Existing Card: ${creditMember.rewardsId} (${creditMember.pointsBalance.toLocaleString()} stamps)`
                    : 'Not yet enrolled — will create a digital stamp card and record this paid visit.'}
              </p>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="uppercase tracking-wider text-[#A99586]">
                Final Paid Visit Total (PKR) *
              </span>
              <input
                type="number"
                min={100}
                required
                value={creditSpendPkr}
                onChange={(e) => setCreditSpendPkr(e.target.value)}
                className="w-full h-10 px-3 border border-[#171513]/20 text-sm tabular-nums"
              />
            </label>

            <p className="text-xs text-[#171513]/80 tabular-nums">
              Rule: 1 stamp for every paid visit of PKR{' '}
              {(creditConfig.stampMinSpendPkr || 3000).toLocaleString('en-PK')}{' '}
              or more.{' '}
              <strong className="text-[#9B322C]">
                {calculatePointsFromSpend(
                  Number(creditSpendPkr) || 0,
                  creditConfig,
                ) > 0
                  ? `+${calculatePointsFromSpend(Number(creditSpendPkr) || 0, creditConfig)} stamp(s)`
                  : 'Below minimum (0 stamps)'}
              </strong>
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCreditBooking(null)}
                className="px-4 py-2 text-xs uppercase border border-[#171513]/20"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creditLoading}
                className="px-5 py-2 text-xs uppercase bg-[#9B322C] text-[#F5EFE8] disabled:opacity-50"
              >
                {creditLoading ? 'Saving...' : 'Save Stamp'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

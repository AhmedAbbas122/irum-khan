import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  auth,
  db,
  handleFirestoreError,
  logFirestoreError,
  OperationType,
} from './firebase';
import {
  INITIAL_GALLERY_ITEMS,
  INITIAL_SALON_SETTINGS,
  INITIAL_SERVICES,
  INITIAL_WORKING_HOURS,
} from '../data/initialSalonData';
import {
  buildIcsContent,
  buildWhatsAppConfirmationUrl,
  computeAvailableSlots,
  generateBookingReference,
  getDayOfWeekFromDateStr,
  isValidDateStr,
  minutesToTime,
  timeToMinutes,
  type ExistingBookingSlot,
} from './booking-engine';
import {
  resolveApprovedServicePrice,
  resolveIndicativeServicePrice,
} from './booking-pricing';
import { getBranchById } from '../data/salonBranches';
import {
  fetchPublicLoyaltyBootstrap,
  seedInitialLoyaltyIfEmpty,
} from './loyalty-db';
import {
  computeNewsletterKey,
  resolveNewsletterInterest,
  validateNewsletterInput,
} from './newsletter';
import type {
  AcademyEnquiry,
  AdminBooking,
  BlockedDate,
  BookingDetailsMetadata,
  BookingSelectionType,
  BranchId,
  ContactMessage,
  GalleryItem,
  NewsletterSource,
  NewsletterStatus,
  NewsletterSubscriber,
  ProductItem,
  PublicBootstrapData,
  SalonService,
  SalonSettings,
  StaffMember,
  Testimonial,
  WorkingHour,
} from '../types';

const BOOTSTRAP_ADMIN_EMAIL = 'ahmed.ghulam.abbas@gmail.com';

function cleanString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 180;
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^0-9]/g, '');
  return digits.length >= 7 && digits.length <= 16;
}

function isAllowedImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/') || url.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function randomHex(bytes = 8): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateNumericId(): number {
  return Date.now() * 100 + Math.floor(Math.random() * 100);
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function computeBookingLookupKey(
  bookingRef: string,
  email: string,
): Promise<string> {
  const normalized = `${bookingRef.trim().toUpperCase()}:${email.trim().toLowerCase()}`;
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function mapServiceDoc(data: Record<string, unknown>): SalonService {
  return {
    id: Number(data.id),
    slug: String(data.slug),
    name: String(data.name),
    category: String(data.category),
    shortDescription: String(data.shortDescription),
    fullDescription: String(data.fullDescription),
    durationMinutes:
      typeof data.durationMinutes === 'number' ? data.durationMinutes : null,
    bookingDurationMinutes: Number(data.bookingDurationMinutes) || 60,
    durationConfirmed: Boolean(data.durationConfirmed),
    priceDisplay:
      typeof data.priceDisplay === 'string' ? data.priceDisplay : null,
    priceAmount:
      typeof data.priceAmount === 'number' ? data.priceAmount : null,
    imageUrl: String(data.imageUrl),
    featured: Boolean(data.featured),
    active: data.active !== false,
    sortOrder: Number(data.sortOrder) || 0,
  };
}

function mapStaffDoc(data: Record<string, unknown>): StaffMember {
  return {
    id: Number(data.id),
    name: String(data.name),
    role: String(data.role),
    specialties: String(data.specialties),
    bio: typeof data.bio === 'string' ? data.bio : null,
    active: data.active !== false,
  };
}

function mapWorkingHourDoc(data: Record<string, unknown>): WorkingHour {
  return {
    id: Number(data.id),
    dayOfWeek: Number(data.dayOfWeek),
    dayLabel: String(data.dayLabel),
    isOpen: Boolean(data.isOpen),
    openTime: String(data.openTime),
    closeTime: String(data.closeTime),
    slotIntervalMinutes: Number(data.slotIntervalMinutes) || 30,
  };
}

function mapBlockedDateDoc(data: Record<string, unknown>): BlockedDate {
  return {
    id: Number(data.id),
    blockedDate: String(data.blockedDate),
    reason: String(data.reason),
    allDay: Boolean(data.allDay),
    startTime: typeof data.startTime === 'string' ? data.startTime : null,
    endTime: typeof data.endTime === 'string' ? data.endTime : null,
    staffId: typeof data.staffId === 'number' ? data.staffId : null,
  };
}

function mapGalleryDoc(data: Record<string, unknown>): GalleryItem {
  return {
    id: Number(data.id),
    title: String(data.title),
    category: String(data.category),
    imageUrl: String(data.imageUrl),
    caption: String(data.caption || ''),
    isPlaceholder: Boolean(data.isPlaceholder),
    sortOrder: Number(data.sortOrder) || 0,
  };
}

function mapTestimonialDoc(data: Record<string, unknown>): Testimonial {
  return {
    id: Number(data.id),
    clientName: String(data.clientName),
    serviceCategory: String(data.serviceCategory),
    quote: String(data.quote),
    verified: Boolean(data.verified),
  };
}

function mapProductDoc(docId: string, data: Record<string, unknown>): ProductItem {
  return {
    id: Number(data.id) || 0,
    docId,
    name: String(data.name || ''),
    brand: String(data.brand || ''),
    description: String(data.description || ''),
    priceAmount:
      typeof data.priceAmount === 'number' ? data.priceAmount : null,
    priceDisplay:
      typeof data.priceDisplay === 'string' && data.priceDisplay.trim()
        ? data.priceDisplay
        : null,
    inStock: data.inStock !== false,
    imageUrl: String(data.imageUrl || ''),
    active: data.active !== false,
    sortOrder: Number(data.sortOrder) || 0,
    createdAt: timestampToIso(data.createdAt),
  };
}

function mapAcademyEnquiryDoc(
  docId: string,
  data: Record<string, unknown>,
): AcademyEnquiry {
  return {
    id: Number(data.id) || 0,
    docId,
    name: String(data.name || ''),
    phone: String(data.phone || ''),
    email: String(data.email || ''),
    courseName: String(data.courseName || '10-day Professional Makeup Course'),
    preferredBranch: String(data.preferredBranch || 'G-10'),
    message: String(data.message || ''),
    status: String(data.status || 'new'),
    createdAt: timestampToIso(data.createdAt),
  };
}

function mapBookingDoc(
  docId: string,
  data: Record<string, unknown>,
): AdminBooking {
  const detailsObj =
    data.serviceDetailsData && typeof data.serviceDetailsData === 'object'
      ? (data.serviceDetailsData as BookingDetailsMetadata)
      : null;
  const rawBranch = data.branchId === 'f6' ? 'f6' : 'g10';
  const branch = getBranchById(rawBranch);

  return {
    id: Number(data.id),
    docId,
    slotId: typeof data.slotId === 'string' ? data.slotId : undefined,
    bookingRef: String(data.bookingRef),
    branchId: rawBranch,
    branchName:
      typeof data.branchName === 'string' && data.branchName.trim()
        ? data.branchName
        : branch.shortName,
    serviceId: Number(data.serviceId),
    serviceName: String(data.serviceName),
    staffId: typeof data.staffId === 'number' ? data.staffId : null,
    staffName: typeof data.staffName === 'string' ? data.staffName : null,
    appointmentDate: String(data.appointmentDate),
    startTime: String(data.startTime),
    endTime: String(data.endTime),
    durationMinutes: Number(data.durationMinutes),
    customerName: String(data.customerName),
    customerPhone: String(data.customerPhone),
    customerEmail: String(data.customerEmail),
    notes: typeof data.notes === 'string' ? data.notes : null,
    bookingType:
      typeof data.bookingType === 'string' ? data.bookingType : 'single',
    serviceDetails: detailsObj ? JSON.stringify(detailsObj) : null,
    estimatedTotal:
      typeof data.estimatedTotal === 'number' ? data.estimatedTotal : null,
    status: String(data.status),
    createdAt: timestampToIso(data.createdAt),
  };
}

// ============================================================================
// PUBLIC DATA & AVAILABILITY
// ============================================================================

export async function fetchPublicBootstrap(): Promise<PublicBootstrapData> {
  const today = new Date().toISOString().slice(0, 10);

  let settings: SalonSettings = INITIAL_SALON_SETTINGS;
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'main'));
    if (settingsSnap.exists()) {
      const d = settingsSnap.data();
      const rawEmail = typeof d.email === 'string' ? d.email.trim() : '';
      const cleanEmail =
        rawEmail.toLowerCase() === 'info@irumkhan.com' ? '' : rawEmail;
      const rawHandle =
        typeof d.instagramHandle === 'string' ? d.instagramHandle.trim() : '';
      const cleanHandle =
        !rawHandle || rawHandle.toLowerCase() === '@official.irumkhan'
          ? INITIAL_SALON_SETTINGS.instagramHandle
          : rawHandle;
      settings = {
        id: Number(d.id) || 1,
        salonName: String(d.salonName || INITIAL_SALON_SETTINGS.salonName),
        tagline: String(d.tagline || INITIAL_SALON_SETTINGS.tagline),
        phonePrimary: String(d.phonePrimary || INITIAL_SALON_SETTINGS.phonePrimary),
        phoneWhatsapp: String(d.phoneWhatsapp || INITIAL_SALON_SETTINGS.phoneWhatsapp),
        email: cleanEmail,
        address: String(d.address || INITIAL_SALON_SETTINGS.address),
        instagramHandle: cleanHandle,
        instagramUrl: String(d.instagramUrl || INITIAL_SALON_SETTINGS.instagramUrl),
        irumPhotoUrl: typeof d.irumPhotoUrl === 'string' ? d.irumPhotoUrl : '',
        irumVideoUrl: typeof d.irumVideoUrl === 'string' ? d.irumVideoUrl : '',
        irumInstagramHandle:
          typeof d.irumInstagramHandle === 'string' ? d.irumInstagramHandle : '',
        irumInstagramUrl:
          typeof d.irumInstagramUrl === 'string' ? d.irumInstagramUrl : '',
        showPrices: Boolean(d.showPrices),
        allowStaffSelection: Boolean(d.allowStaffSelection),
        cancellationHours: Number(d.cancellationHours ?? 24),
        bookingNoticeText: String(
          d.bookingNoticeText || INITIAL_SALON_SETTINGS.bookingNoticeText,
        ),
      };
    }
  } catch (err) {
    logFirestoreError(err, OperationType.GET, 'settings/main');
  }

  let servicesList: SalonService[] = [];
  try {
    const srvSnap = await getDocs(
      query(collection(db, 'services'), where('active', '==', true), limit(100)),
    );
    servicesList = srvSnap.docs
      .map((d) => mapServiceDoc(d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, 'services');
  }
  if (servicesList.length === 0) {
    servicesList = INITIAL_SERVICES;
  }

  let staffList: StaffMember[] = [];
  try {
    const stfSnap = await getDocs(
      query(collection(db, 'staff'), where('active', '==', true), limit(50)),
    );
    staffList = stfSnap.docs
      .map((d) => mapStaffDoc(d.data()))
      .sort((a, b) => a.id - b.id);
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, 'staff');
  }

  let hoursList: WorkingHour[] = [];
  try {
    const hrsSnap = await getDocs(
      query(
        collection(db, 'workingHours'),
        where('dayOfWeek', '>=', 0),
        limit(7),
      ),
    );
    hoursList = hrsSnap.docs
      .map((d) => mapWorkingHourDoc(d.data()))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, 'workingHours');
  }
  if (hoursList.length === 0) {
    hoursList = INITIAL_WORKING_HOURS;
  }

  let blockedList: BlockedDate[] = [];
  try {
    const blkSnap = await getDocs(
      query(
        collection(db, 'blockedDates'),
        where('blockedDate', '>=', today),
        limit(100),
      ),
    );
    blockedList = blkSnap.docs
      .map((d) => mapBlockedDateDoc(d.data()))
      .sort((a, b) => a.blockedDate.localeCompare(b.blockedDate));
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, 'blockedDates');
  }

  let galleryList: GalleryItem[] = [];
  try {
    const galSnap = await getDocs(
      query(
        collection(db, 'gallery'),
        where('sortOrder', '>=', 0),
        limit(100),
      ),
    );
    galleryList = galSnap.docs
      .map((d) => mapGalleryDoc(d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, 'gallery');
  }
  if (galleryList.length === 0) {
    galleryList = INITIAL_GALLERY_ITEMS;
  }

  let testimonialsList: Testimonial[] = [];
  try {
    const revSnap = await getDocs(
      query(
        collection(db, 'testimonials'),
        where('verified', '==', true),
        limit(100),
      ),
    );
    testimonialsList = revSnap.docs
      .map((d) => mapTestimonialDoc(d.data()))
      .sort((a, b) => b.id - a.id);
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, 'testimonials');
  }

  let productsList: ProductItem[] = [];
  try {
    const prodSnap = await getDocs(
      query(collection(db, 'products'), where('active', '==', true), limit(100)),
    );
    productsList = prodSnap.docs
      .map((d) => mapProductDoc(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  } catch (err) {
    logFirestoreError(err, OperationType.LIST, 'products');
  }

  const loyalty = await fetchPublicLoyaltyBootstrap();

  return {
    settings,
    services: servicesList,
    staff: staffList,
    workingHours: hoursList,
    blockedDates: blockedList,
    gallery: galleryList,
    testimonials: testimonialsList,
    products: productsList,
    loyalty,
  };
}

async function fetchDaySlots(
  date: string,
  branchId?: BranchId,
): Promise<ExistingBookingSlot[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'bookingSlots'),
        where('appointmentDate', '==', date),
        limit(200),
      ),
    );
    return snap.docs
      .map((d) => {
        const data = d.data();
        const slotBranch: BranchId = data.branchId === 'f6' ? 'f6' : 'g10';
        return {
          id: Number(data.id),
          branchId: slotBranch,
          staffId: typeof data.staffId === 'number' ? data.staffId : null,
          startTime: String(data.startTime),
          endTime: String(data.endTime),
          status: String(data.status),
        };
      })
      .filter((s) => (!branchId ? true : s.branchId === branchId));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'bookingSlots');
  }
}

export async function checkAvailability(params: {
  date: string;
  branchId?: BranchId;
  durationMinutes: number;
  staffId: number | null;
  workingHours: WorkingHour[];
  blockedDates: BlockedDate[];
  staff: StaffMember[];
  excludeBookingId?: number;
}) {
  if (!isValidDateStr(params.date)) {
    throw new Error('Valid date is required');
  }

  const dayOfWeek = getDayOfWeekFromDateStr(params.date);
  const hourRow = params.workingHours.find((w) => w.dayOfWeek === dayOfWeek);
  const blockedForDay = params.blockedDates
    .filter((b) => b.blockedDate === params.date)
    .map((b) => ({
      id: b.id,
      blockedDate: b.blockedDate,
      reason: b.reason,
      allDay: b.allDay,
      startTime: b.startTime ?? null,
      endTime: b.endTime ?? null,
      staffId: b.staffId,
    }));

  const dayBookings = await fetchDaySlots(params.date, params.branchId);
  const activeStaff = params.staff
    .filter((s) => s.active !== false)
    .map((s) => ({ id: s.id, name: s.name, active: true }));

  const result = computeAvailableSlots({
    date: params.date,
    branchId: params.branchId,
    durationMinutes: Math.min(480, Math.max(15, Math.round(params.durationMinutes))),
    staffId: params.staffId,
    workingHour: hourRow,
    blockedDatesForDay: blockedForDay,
    bookingsForDay: dayBookings,
    activeStaff,
    excludeBookingId: params.excludeBookingId,
  });

  return {
    date: params.date,
    branchId: params.branchId || 'g10',
    durationMinutes: params.durationMinutes,
    ...result,
  };
}

// ============================================================================
// BOOKINGS (PII-ISOLATED + ATOMIC SLOT SYNC)
// ============================================================================

export async function createSalonBooking(params: {
  branchId: BranchId;
  serviceIds: number[];
  bookingType: BookingSelectionType;
  packageTitle?: string;
  includedItems?: string[];
  packagePriceAmount?: number;
  packageDurationMinutes?: number;
  staffId: number | null;
  appointmentDate: string;
  startTime: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes?: string;
  catalog: PublicBootstrapData;
}) {
  const branch = getBranchById(params.branchId);
  const uniqueServiceIds = Array.from(new Set(params.serviceIds)).slice(0, 20);
  const appointmentDate = cleanString(params.appointmentDate, 10);
  const startTime = cleanString(params.startTime, 5);
  const customerName = cleanString(params.customerName, 120);
  const customerPhone = cleanString(params.customerPhone, 32);
  const customerEmail = cleanString(params.customerEmail, 180).toLowerCase();
  const notes = cleanString(params.notes, 600);
  const packageTitle = cleanString(params.packageTitle, 120);
  const includedItems = Array.isArray(params.includedItems)
    ? params.includedItems.map((i) => cleanString(i, 120)).filter(Boolean).slice(0, 12)
    : [];

  if (uniqueServiceIds.length === 0) {
    throw new Error('Please select at least one valid service');
  }
  if (!isValidDateStr(appointmentDate) || timeToMinutes(startTime) < 0) {
    throw new Error('Please select a valid date and time');
  }
  if (customerName.length < 2) {
    throw new Error('Please provide your full name');
  }
  if (!isValidPhone(customerPhone)) {
    throw new Error('Please provide a valid phone number');
  }
  if (!isValidEmail(customerEmail)) {
    throw new Error('Please provide a valid email address');
  }

  const orderedServices = uniqueServiceIds
    .map((id) => params.catalog.services.find((s) => s.id === id))
    .filter((s): s is SalonService => Boolean(s));

  if (orderedServices.length !== uniqueServiceIds.length) {
    throw new Error('One or more selected services are unavailable');
  }

  const requestedPackageDuration =
    params.bookingType === 'package' && params.packageDurationMinutes
      ? Math.min(480, Math.max(30, Math.round(params.packageDurationMinutes)))
      : null;

  const combinedDurationMinutes =
    requestedPackageDuration ??
    Math.min(
      480,
      Math.max(
        15,
        orderedServices.reduce((sum, s) => sum + s.bookingDurationMinutes, 0),
      ),
    );

  const showPrices = Boolean(params.catalog.settings?.showPrices);
  const serviceItems = orderedServices.map((s) => {
    const approved = resolveApprovedServicePrice(s, showPrices);
    const resolved = resolveIndicativeServicePrice(s, showPrices);
    return {
      id: Math.trunc(s.id),
      name: s.name,
      category: s.category,
      durationMinutes: Math.trunc(s.bookingDurationMinutes),
      priceAmount: Math.trunc(resolved.amount),
      isDemoPrice: false,
      isApprovedPrice: approved.isApproved,
      isFree: approved.isFree,
    };
  });

  const computedTotal =
    params.bookingType === 'package' &&
    typeof params.packagePriceAmount === 'number' &&
    params.packagePriceAmount > 0
      ? Math.max(0, Math.round(params.packagePriceAmount))
      : serviceItems.reduce((sum, item) => sum + item.priceAmount, 0);

  const hasUnapprovedPricing = serviceItems.some(
    (item) => !item.isApprovedPrice && !item.isFree,
  );

  let displayServiceName = orderedServices[0].name;
  if (params.bookingType === 'package' && packageTitle) {
    displayServiceName = `${packageTitle} (Salon Package)`;
  } else if (params.bookingType === 'custom_package') {
    const label = packageTitle || 'Custom Salon Package';
    displayServiceName = `${label} (${orderedServices.length} services)`;
  } else if (orderedServices.length > 1) {
    const joined = orderedServices.map((s) => s.name).join(' + ');
    displayServiceName =
      joined.length <= 140
        ? joined
        : `${orderedServices[0].name} + ${orderedServices.length - 1} more services`;
  }
  displayServiceName = cleanString(displayServiceName, 200);

  const serviceDetailsData: Record<string, unknown> = {
    bookingType: params.bookingType,
    services: serviceItems,
    estimatedTotal: Math.trunc(computedTotal),
    hasDemoPricing: false,
    hasUnapprovedPricing,
  };
  if (packageTitle) serviceDetailsData.packageTitle = packageTitle;
  if (includedItems.length > 0) serviceDetailsData.includedItems = includedItems;

  let resolvedStaffName: string | null = null;
  if (params.staffId !== null) {
    const staffMember = params.catalog.staff.find((m) => m.id === params.staffId);
    if (!staffMember) {
      throw new Error('Selected team member is unavailable');
    }
    resolvedStaffName = staffMember.name;
  }

  const availability = await checkAvailability({
    date: appointmentDate,
    branchId: branch.id,
    durationMinutes: combinedDurationMinutes,
    staffId: params.staffId,
    workingHours: params.catalog.workingHours,
    blockedDates: params.catalog.blockedDates,
    staff: params.catalog.staff,
  });

  if (!availability.isOpen) {
    throw new Error(availability.reason || 'Selected date is unavailable');
  }

  const matchingSlot = availability.slots.find((s) => s.time === startTime);
  if (!matchingSlot || !matchingSlot.available) {
    throw new Error(
      'That time slot was just reserved or is unavailable at this branch. Please choose another time.',
    );
  }

  const startMins = timeToMinutes(startTime);
  const endTime = minutesToTime(startMins + combinedDurationMinutes);
  const bookingRef = generateBookingReference();
  const numericId = generateNumericId();
  const slotId = `slot_${randomHex(12)}`;
  const bookingKey = await computeBookingLookupKey(bookingRef, customerEmail);

  const nowTs = serverTimestamp();

  const batch = writeBatch(db);
  batch.set(doc(db, 'bookingSlots', slotId), {
    id: Math.trunc(numericId),
    branchId: branch.id,
    appointmentDate,
    startTime,
    endTime,
    staffId: params.staffId !== null ? Math.trunc(params.staffId) : null,
    status: 'pending',
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  batch.set(doc(db, 'bookingSlots', slotId, 'auth', 'token'), {
    bookingKey,
    createdAt: nowTs,
  });

  batch.set(doc(db, 'bookings', bookingKey), {
    id: Math.trunc(numericId),
    slotId,
    bookingRef,
    branchId: branch.id,
    branchName: branch.shortName,
    serviceId: Math.trunc(orderedServices[0].id),
    serviceName: displayServiceName,
    staffId: params.staffId !== null ? Math.trunc(params.staffId) : null,
    staffName: resolvedStaffName,
    appointmentDate,
    startTime,
    endTime,
    durationMinutes: Math.trunc(combinedDurationMinutes),
    customerName,
    customerPhone,
    customerEmail,
    notes: notes || null,
    bookingType: params.bookingType,
    serviceDetailsData,
    estimatedTotal: Math.trunc(computedTotal),
    status: 'pending',
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bookings/${bookingKey}`);
  }

  const settings = params.catalog.settings || INITIAL_SALON_SETTINGS;
  const whatsappUrl = buildWhatsAppConfirmationUrl({
    phoneWhatsapp: branch.whatsappDigits,
    bookingRef,
    branchName: branch.shortName,
    serviceName: displayServiceName,
    appointmentDate,
    startTime,
    customerName,
  });

  const ics = buildIcsContent({
    bookingRef,
    salonName: `${settings.salonName} (${branch.shortName})`,
    address: branch.address,
    serviceName: displayServiceName,
    appointmentDate,
    startTime,
    endTime,
  });
  const calendarDownloadUrl = `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;

  return {
    booking: {
      bookingRef,
      branchId: branch.id,
      branchName: branch.shortName,
      serviceId: orderedServices[0].id,
      serviceName: displayServiceName,
      staffName: resolvedStaffName,
      appointmentDate,
      startTime,
      endTime,
      durationMinutes: combinedDurationMinutes,
      bookingType: params.bookingType,
      serviceDetails: JSON.stringify(serviceDetailsData),
      estimatedTotal: computedTotal,
      status: 'pending',
    },
    whatsappUrl,
    calendarDownloadUrl,
  };
}

export async function lookupSalonBooking(
  _bookingRefInput: string,
  _emailInput: string,
  _cancellationHours = 24,
): Promise<never> {
  throw new Error(
    'To protect your privacy, please message your branch on WhatsApp (G-10: 0333 4113322 or F-6: 0331 4113322) to check or update your booking.',
  );
}

export async function cancelSalonBooking(
  _bookingRefInput: string,
  _emailInput: string,
  _cancellationHours = 24,
): Promise<never> {
  throw new Error(
    'To protect your privacy, please message your branch on WhatsApp (G-10: 0333 4113322 or F-6: 0331 4113322) to cancel your booking.',
  );
}

export async function rescheduleSalonBooking(_params: {
  bookingRef: string;
  email: string;
  newDate: string;
  newStartTime: string;
  catalog: PublicBootstrapData;
}): Promise<never> {
  throw new Error(
    'To protect your privacy, please message your branch on WhatsApp (G-10: 0333 4113322 or F-6: 0331 4113322) to reschedule your booking.',
  );
}

// ============================================================================
// CONTACT FORM
// ============================================================================

export async function submitAcademyEnquiry(input: {
  name: string;
  phone: string;
  email?: string;
  courseName?: string;
  preferredBranch?: string;
  message?: string;
}) {
  const name = cleanString(input.name, 120);
  const phone = cleanString(input.phone, 32);
  const email = cleanString(input.email, 180).toLowerCase();
  const courseName =
    cleanString(input.courseName, 160) || '10-day Professional Makeup Course';
  const preferredBranch = cleanString(input.preferredBranch, 40) || 'G-10';
  const message = cleanString(input.message, 1500);

  if (name.length < 2 || !isValidPhone(phone)) {
    throw new Error('Please enter your name and a valid phone or WhatsApp number');
  }
  if (email && !isValidEmail(email)) {
    throw new Error('Please enter a valid email address');
  }

  const id = generateNumericId();
  const docId = `acad_${id}_${randomHex(4)}`;
  try {
    await setDoc(doc(db, 'academyEnquiries', docId), {
      id: Math.trunc(id),
      name,
      phone,
      email,
      courseName,
      preferredBranch,
      message,
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `academyEnquiries/${docId}`);
  }
}

export async function adminFetchAcademyEnquiries(): Promise<AcademyEnquiry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'academyEnquiries'), limit(200)));
    return snap.docs
      .map((d) => mapAcademyEnquiryDoc(d.id, d.data()))
      .sort((a, b) => b.id - a.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'academyEnquiries');
  }
}

export async function adminUpdateAcademyEnquiryStatus(
  docId: string,
  status: string,
) {
  if (!['new', 'contacted', 'enrolled', 'closed'].includes(status)) {
    throw new Error('Invalid enquiry status');
  }
  try {
    await updateDoc(doc(db, 'academyEnquiries', docId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `academyEnquiries/${docId}`);
  }
}

export async function adminFetchProducts(): Promise<ProductItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'products'), limit(200)));
    return snap.docs
      .map((d) => mapProductDoc(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || b.id - a.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'products');
  }
}

export async function adminCreateProduct(input: {
  name: string;
  brand: string;
  description?: string;
  priceAmount: number | null;
  priceDisplay?: string;
  inStock: boolean;
  imageUrl?: string;
  active?: boolean;
}) {
  const name = cleanString(input.name, 140);
  const brand = cleanString(input.brand, 100);
  const description = cleanString(input.description, 600);
  const priceAmount =
    input.priceAmount !== null && !Number.isNaN(Number(input.priceAmount))
      ? Math.trunc(Math.max(0, Number(input.priceAmount)))
      : null;
  const priceDisplay = cleanString(input.priceDisplay, 80) || null;
  const rawImage = cleanString(input.imageUrl, 500);
  const imageUrl = rawImage && isAllowedImageUrl(rawImage) ? rawImage : '';

  if (name.length < 2 || brand.length < 2) {
    throw new Error('Product name and brand are required');
  }

  const id = generateNumericId();
  const docId = `prod_${id}`;
  try {
    await setDoc(doc(db, 'products', docId), {
      id: Math.trunc(id),
      name,
      brand,
      description,
      priceAmount,
      priceDisplay,
      inStock: Boolean(input.inStock),
      imageUrl,
      active: input.active !== false,
      sortOrder: 50,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `products/${docId}`);
  }
}

export async function adminUpdateProduct(
  docId: string,
  patch: Partial<ProductItem>,
) {
  const data: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.name !== undefined) data.name = cleanString(patch.name, 140);
  if (patch.brand !== undefined) data.brand = cleanString(patch.brand, 100);
  if (patch.description !== undefined)
    data.description = cleanString(patch.description, 600);
  if (patch.inStock !== undefined) data.inStock = Boolean(patch.inStock);
  if (patch.active !== undefined) data.active = Boolean(patch.active);
  if (patch.priceAmount !== undefined) {
    data.priceAmount =
      patch.priceAmount === null
        ? null
        : Math.trunc(Math.max(0, Number(patch.priceAmount)));
  }
  if (patch.priceDisplay !== undefined) {
    data.priceDisplay = cleanString(patch.priceDisplay, 80) || null;
  }
  if (patch.imageUrl !== undefined) {
    const clean = cleanString(patch.imageUrl, 500);
    data.imageUrl = clean && isAllowedImageUrl(clean) ? clean : '';
  }

  try {
    await updateDoc(doc(db, 'products', docId), data);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `products/${docId}`);
  }
}

export async function adminDeleteProduct(docId: string) {
  try {
    await deleteDoc(doc(db, 'products', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `products/${docId}`);
  }
}

export async function submitContactInquiry(input: {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}) {
  const name = cleanString(input.name, 120);
  const email = cleanString(input.email, 180).toLowerCase();
  const phone = cleanString(input.phone, 32);
  const subject = cleanString(input.subject, 160) || 'General Salon Inquiry';
  const message = cleanString(input.message, 2000);

  if (name.length < 2 || !isValidEmail(email) || message.length < 5) {
    throw new Error('Please complete your name, valid email, and message');
  }

  const id = generateNumericId();
  const msgId = `msg_${id}_${randomHex(4)}`;
  try {
    await setDoc(doc(db, 'contactMessages', msgId), {
      id: Math.trunc(id),
      name,
      email,
      phone: phone || null,
      subject,
      message,
      status: 'unread',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `contactMessages/${msgId}`);
  }
}

// ============================================================================
// FREE NEWSLETTER SUBSCRIPTIONS
// ============================================================================

export async function subscribeToNewsletter(input: {
  email: string;
  fullName?: string | null;
  birthday?: string | null;
  marketingConsent?: boolean;
  provider?: string | null;
  interest?: string | null;
  source?: string | null;
}): Promise<{
  subscriberKey: string;
  email: string;
  status: 'subscribed' | 'already_subscribed';
}> {
  const validated = validateNewsletterInput({
    email: input.email,
    fullName: input.fullName,
    birthday: input.birthday,
    marketingConsent: input.marketingConsent,
    interest: input.interest,
    source: input.source,
  });
  const subscriberKey = await computeNewsletterKey(validated.email);
  const nowTs = serverTimestamp();
  const id = Math.trunc(generateNumericId());
  const batch = writeBatch(db);
  const safeProvider =
    typeof input.provider === 'string' && input.provider.trim()
      ? input.provider.trim().slice(0, 40)
      : 'brevo';

  batch.set(doc(db, 'newsletterIndex', subscriberKey), {
    subscriberKey,
    createdAt: nowTs,
  });

  batch.set(doc(db, 'newsletterSubscribers', subscriberKey), {
    id,
    subscriberKey,
    email: validated.email,
    fullName: validated.fullName,
    birthday: validated.birthday,
    marketingConsent: true,
    provider: safeProvider,
    interest: validated.interest,
    source: validated.source,
    status: 'subscribed',
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  try {
    await batch.commit();
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied') {
      return {
        subscriberKey,
        email: validated.email,
        status: 'already_subscribed',
      };
    }
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `newsletterSubscribers/${subscriberKey}`,
    );
  }

  return {
    subscriberKey,
    email: validated.email,
    status: 'subscribed',
  };
}

// ============================================================================
// ADMIN PORTAL OPERATIONS
// ============================================================================

export async function verifyAdminAccess(user: User): Promise<boolean> {
  if (!user.email || user.emailVerified !== true) {
    throw new Error(
      'A verified Google email account is required for administrator access.',
    );
  }
  const normalized = user.email.toLowerCase();
  let isAuthorized = normalized === BOOTSTRAP_ADMIN_EMAIL;

  if (!isAuthorized) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      isAuthorized = adminSnap.exists() && adminSnap.data()?.role === 'admin';
    } catch {
      isAuthorized = false;
    }
  }

  if (!isAuthorized) {
    throw new Error(
      'Access denied: this account is not authorized as a salon administrator.',
    );
  }

  await Promise.all([
    seedInitialCatalogIfEmpty(),
    seedInitialLoyaltyIfEmpty(),
  ]);
  return true;
}

async function seedInitialCatalogIfEmpty(): Promise<void> {
  try {
    const settingsRef = doc(db, 'settings', 'main');
    const snap = await getDoc(settingsRef);
    if (snap.exists()) return;

    const batch = writeBatch(db);
    const nowTs = serverTimestamp();

    batch.set(settingsRef, {
      ...INITIAL_SALON_SETTINGS,
      id: 1,
      updatedAt: nowTs,
    });

    for (const wh of INITIAL_WORKING_HOURS) {
      batch.set(doc(db, 'workingHours', `day_${wh.dayOfWeek}`), {
        id: wh.id,
        dayOfWeek: wh.dayOfWeek,
        dayLabel: wh.dayLabel,
        isOpen: wh.isOpen,
        openTime: wh.openTime,
        closeTime: wh.closeTime,
        slotIntervalMinutes: wh.slotIntervalMinutes,
      });
    }

    for (const srv of INITIAL_SERVICES) {
      batch.set(doc(db, 'services', `srv_${srv.id}`), {
        id: srv.id,
        slug: srv.slug,
        name: srv.name,
        category: srv.category,
        shortDescription: srv.shortDescription,
        fullDescription: srv.fullDescription,
        durationMinutes: srv.durationMinutes,
        bookingDurationMinutes: srv.bookingDurationMinutes,
        durationConfirmed: srv.durationConfirmed,
        priceDisplay: srv.priceDisplay,
        priceAmount: srv.priceAmount,
        imageUrl: srv.imageUrl,
        featured: srv.featured,
        active: srv.active,
        sortOrder: srv.sortOrder,
        createdAt: nowTs,
      });
    }

    for (const item of INITIAL_GALLERY_ITEMS) {
      batch.set(doc(db, 'gallery', `gal_${item.id}`), {
        id: item.id,
        title: item.title,
        category: item.category,
        imageUrl: item.imageUrl,
        caption: item.caption,
        isPlaceholder: item.isPlaceholder,
        sortOrder: item.sortOrder,
        createdAt: nowTs,
      });
    }

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/main');
  }
}

export async function fetchAdminOverview() {
  if (!auth.currentUser) {
    throw new Error('Authentication required');
  }

  try {
    const [
      bookingsSnap,
      servicesSnap,
      staffSnap,
      hoursSnap,
      blockedSnap,
      gallerySnap,
      testimonialsSnap,
      messagesSnap,
      newsletterSnap,
      settingsSnap,
    ] = await Promise.all([
      getDocs(
        query(
          collection(db, 'bookings'),
          orderBy('appointmentDate', 'desc'),
          limit(250),
        ),
      ),
      getDocs(query(collection(db, 'services'), limit(200))),
      getDocs(query(collection(db, 'staff'), limit(100))),
      getDocs(query(collection(db, 'workingHours'), limit(7))),
      getDocs(query(collection(db, 'blockedDates'), limit(200))),
      getDocs(query(collection(db, 'gallery'), limit(200))),
      getDocs(query(collection(db, 'testimonials'), limit(200))),
      getDocs(query(collection(db, 'contactMessages'), limit(100))),
      getDocs(query(collection(db, 'newsletterSubscribers'), limit(250))),
      getDoc(doc(db, 'settings', 'main')),
    ]);

    const bookings = bookingsSnap.docs
      .map((d) => mapBookingDoc(d.id, d.data()))
      .sort(
        (a, b) =>
          b.appointmentDate.localeCompare(a.appointmentDate) || b.id - a.id,
      );

    const services = servicesSnap.docs
      .map((d) => mapServiceDoc(d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);

    const staff = staffSnap.docs
      .map((d) => mapStaffDoc(d.data()))
      .sort((a, b) => a.id - b.id);

    const workingHours = hoursSnap.docs
      .map((d) => mapWorkingHourDoc(d.data()))
      .sort((a, b) => a.dayOfWeek - b.dayOfWeek);

    const blockedDates = blockedSnap.docs
      .map((d) => mapBlockedDateDoc(d.data()))
      .sort((a, b) => b.blockedDate.localeCompare(a.blockedDate));

    const gallery = gallerySnap.docs
      .map((d) => mapGalleryDoc(d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);

    const testimonials = testimonialsSnap.docs
      .map((d) => mapTestimonialDoc(d.data()))
      .sort((a, b) => b.id - a.id);

    const messages: ContactMessage[] = messagesSnap.docs
      .map((d) => {
        const m = d.data();
        return {
          id: Number(m.id),
          name: String(m.name),
          email: String(m.email),
          phone: typeof m.phone === 'string' ? m.phone : null,
          subject: String(m.subject),
          message: String(m.message),
          status: String(m.status),
          createdAt: timestampToIso(m.createdAt),
        };
      })
      .sort((a, b) => b.id - a.id);

    const newsletterSubscribers: NewsletterSubscriber[] = newsletterSnap.docs
      .map((d) => {
        const n = d.data();
        const rawSource = typeof n.source === 'string' ? n.source : '';
        const source: NewsletterSource =
          rawSource === 'home' ||
          rawSource === 'footer' ||
          rawSource === 'newsletter_page' ||
          rawSource === 'popup'
            ? rawSource
            : 'website';
        const status: NewsletterStatus =
          n.status === 'unsubscribed' ? 'unsubscribed' : 'subscribed';
        return {
          id: Number(n.id),
          subscriberKey: String(n.subscriberKey || d.id),
          email: String(n.email),
          fullName: typeof n.fullName === 'string' ? n.fullName : null,
          birthday: typeof n.birthday === 'string' ? n.birthday : null,
          marketingConsent: n.marketingConsent !== false,
          provider: typeof n.provider === 'string' ? n.provider : undefined,
          interest: resolveNewsletterInterest(
            typeof n.interest === 'string' ? n.interest : null,
          ),
          source,
          status,
          createdAt: timestampToIso(n.createdAt),
          updatedAt: timestampToIso(n.updatedAt),
        };
      })
      .sort((a, b) => b.id - a.id);

    let settings: SalonSettings | null = null;
    if (settingsSnap.exists()) {
      const d = settingsSnap.data();
      const rawEmail = typeof d.email === 'string' ? d.email.trim() : '';
      const cleanEmail =
        rawEmail.toLowerCase() === 'info@irumkhan.com' ? '' : rawEmail;
      const rawHandle =
        typeof d.instagramHandle === 'string' ? d.instagramHandle.trim() : '';
      const cleanHandle =
        !rawHandle || rawHandle.toLowerCase() === '@official.irumkhan'
          ? INITIAL_SALON_SETTINGS.instagramHandle
          : rawHandle;
      settings = {
        id: Number(d.id) || 1,
        salonName: String(d.salonName || INITIAL_SALON_SETTINGS.salonName),
        tagline: String(d.tagline || INITIAL_SALON_SETTINGS.tagline),
        phonePrimary: String(d.phonePrimary || INITIAL_SALON_SETTINGS.phonePrimary),
        phoneWhatsapp: String(d.phoneWhatsapp || INITIAL_SALON_SETTINGS.phoneWhatsapp),
        email: cleanEmail,
        address: String(d.address || INITIAL_SALON_SETTINGS.address),
        instagramHandle: cleanHandle,
        instagramUrl: String(d.instagramUrl || INITIAL_SALON_SETTINGS.instagramUrl),
        irumPhotoUrl: typeof d.irumPhotoUrl === 'string' ? d.irumPhotoUrl : '',
        irumVideoUrl: typeof d.irumVideoUrl === 'string' ? d.irumVideoUrl : '',
        irumInstagramHandle:
          typeof d.irumInstagramHandle === 'string' ? d.irumInstagramHandle : '',
        irumInstagramUrl:
          typeof d.irumInstagramUrl === 'string' ? d.irumInstagramUrl : '',
        showPrices: Boolean(d.showPrices),
        allowStaffSelection: Boolean(d.allowStaffSelection),
        cancellationHours: Number(d.cancellationHours ?? 24),
        bookingNoticeText: String(
          d.bookingNoticeText || INITIAL_SALON_SETTINGS.bookingNoticeText,
        ),
      };
    }

    return {
      bookings,
      services,
      staff,
      workingHours,
      blockedDates,
      gallery,
      testimonials,
      messages,
      newsletterSubscribers,
      settings,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin_overview');
  }
}

export async function adminUpdateBooking(
  booking: AdminBooking,
  patch: {
    status?: string;
    appointmentDate?: string;
    startTime?: string;
    staffId?: number | null;
  },
  staffList: StaffMember[],
) {
  const allowedStatuses = new Set([
    'pending',
    'confirmed',
    'completed',
    'cancelled',
    'rejected',
  ]);
  const nextStatus = patch.status
    ? cleanString(patch.status, 24)
    : booking.status;

  if (!allowedStatuses.has(nextStatus)) {
    throw new Error('Invalid booking status');
  }

  const nextDate = patch.appointmentDate
    ? cleanString(patch.appointmentDate, 10)
    : booking.appointmentDate;
  const nextStartTime = patch.startTime
    ? cleanString(patch.startTime, 5)
    : booking.startTime;

  if (!isValidDateStr(nextDate) || timeToMinutes(nextStartTime) < 0) {
    throw new Error('Invalid date or time format');
  }

  const nextEndTime = minutesToTime(
    timeToMinutes(nextStartTime) + booking.durationMinutes,
  );

  let nextStaffId = booking.staffId;
  let nextStaffName = booking.staffName;
  if ('staffId' in patch) {
    if (patch.staffId === null) {
      nextStaffId = null;
      nextStaffName = null;
    } else if (typeof patch.staffId === 'number') {
      const staffMember = staffList.find((s) => s.id === patch.staffId);
      if (!staffMember) {
        throw new Error('Staff member not found');
      }
      nextStaffId = staffMember.id;
      nextStaffName = staffMember.name;
    }
  }

  const docId =
    booking.docId ||
    (await computeBookingLookupKey(booking.bookingRef, booking.customerEmail));
  const slotId = booking.slotId;
  if (!slotId) {
    throw new Error('Booking slot link is missing');
  }

  const nowTs = serverTimestamp();
  const batch = writeBatch(db);
  batch.update(doc(db, 'bookings', docId), {
    status: nextStatus,
    appointmentDate: nextDate,
    startTime: nextStartTime,
    endTime: nextEndTime,
    staffId: nextStaffId !== null ? Math.trunc(nextStaffId) : null,
    staffName: nextStaffName,
    updatedAt: nowTs,
  });
  batch.update(doc(db, 'bookingSlots', slotId), {
    status: nextStatus,
    appointmentDate: nextDate,
    startTime: nextStartTime,
    endTime: nextEndTime,
    staffId: nextStaffId !== null ? Math.trunc(nextStaffId) : null,
    updatedAt: nowTs,
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bookings/${docId}`);
  }
}

export async function adminCreateService(
  input: {
    name: string;
    category: string;
    shortDescription: string;
    fullDescription?: string;
    bookingDurationMinutes: number;
    durationConfirmed: boolean;
    priceAmount: number | null;
    priceDisplay?: string;
    imageUrl: string;
    featured: boolean;
  },
  existingServices: SalonService[],
) {
  const name = cleanString(input.name, 120);
  const category = cleanString(input.category, 80);
  const shortDescription = cleanString(input.shortDescription, 300);
  const fullDescription =
    cleanString(input.fullDescription, 2000) || shortDescription;
  const bookingDurationMinutes = Math.trunc(
    Math.min(480, Math.max(15, Number(input.bookingDurationMinutes) || 60)),
  );
  const durationConfirmed = Boolean(input.durationConfirmed);
  const durationMinutes = durationConfirmed ? bookingDurationMinutes : null;
  const priceAmount =
    input.priceAmount !== null && !Number.isNaN(Number(input.priceAmount))
      ? Math.trunc(Math.max(0, Number(input.priceAmount)))
      : null;
  const priceDisplay = cleanString(input.priceDisplay, 80) || null;
  const imageUrl = cleanString(input.imageUrl, 500);

  if (name.length < 2 || !category || !shortDescription) {
    throw new Error('Name, category, and description are required');
  }

  const safeImage = isAllowedImageUrl(imageUrl)
    ? imageUrl
    : '/src/assets/images/hero_salon_interior_1796500249744.jpg';

  const baseSlug = slugify(name) || `service-${Date.now()}`;
  const slugExists = existingServices.some((s) => s.slug === baseSlug);
  const finalSlug = slugExists
    ? `${baseSlug}-${Date.now().toString().slice(-4)}`
    : baseSlug;

  const id = generateNumericId();
  const docId = `srv_${id}`;

  try {
    await setDoc(doc(db, 'services', docId), {
      id: Math.trunc(id),
      slug: finalSlug,
      name,
      category,
      shortDescription,
      fullDescription,
      durationMinutes,
      bookingDurationMinutes,
      durationConfirmed,
      priceAmount,
      priceDisplay,
      imageUrl: safeImage,
      featured: Boolean(input.featured),
      active: true,
      sortOrder: 99,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `services/${docId}`);
  }
}

export async function adminUpdateService(
  existing: SalonService,
  patch: Partial<SalonService>,
) {
  const bookingDurationMinutes =
    patch.bookingDurationMinutes !== undefined
      ? Math.trunc(
          Math.min(480, Math.max(15, Number(patch.bookingDurationMinutes))),
        )
      : Math.trunc(existing.bookingDurationMinutes);
  const durationConfirmed =
    patch.durationConfirmed !== undefined
      ? Boolean(patch.durationConfirmed)
      : existing.durationConfirmed;
  const durationMinutes = durationConfirmed ? bookingDurationMinutes : null;

  const priceAmount =
    'priceAmount' in patch
      ? patch.priceAmount === null
        ? null
        : Math.trunc(Math.max(0, Number(patch.priceAmount)))
      : existing.priceAmount;

  const priceDisplay =
    'priceDisplay' in patch
      ? cleanString(patch.priceDisplay, 80) || null
      : existing.priceDisplay;

  const imageUrl =
    patch.imageUrl && isAllowedImageUrl(cleanString(patch.imageUrl, 500))
      ? cleanString(patch.imageUrl, 500)
      : existing.imageUrl;

  const docId = `srv_${existing.id}`;
  try {
    await updateDoc(doc(db, 'services', docId), {
      name: patch.name ? cleanString(patch.name, 120) : existing.name,
      category: patch.category
        ? cleanString(patch.category, 80)
        : existing.category,
      shortDescription: patch.shortDescription
        ? cleanString(patch.shortDescription, 300)
        : existing.shortDescription,
      fullDescription: patch.fullDescription
        ? cleanString(patch.fullDescription, 2000)
        : existing.fullDescription,
      bookingDurationMinutes,
      durationConfirmed,
      durationMinutes,
      priceAmount,
      priceDisplay,
      imageUrl,
      featured:
        patch.featured !== undefined
          ? Boolean(patch.featured)
          : existing.featured,
      active:
        patch.active !== undefined ? Boolean(patch.active) : existing.active,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `services/${docId}`);
  }
}

export async function adminDeleteService(
  serviceId: number,
  bookings: AdminBooking[],
) {
  const docId = `srv_${serviceId}`;
  const isReferenced = bookings.some((b) => b.serviceId === serviceId);
  try {
    if (isReferenced) {
      await updateDoc(doc(db, 'services', docId), { active: false });
    } else {
      await deleteDoc(doc(db, 'services', docId));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `services/${docId}`);
  }
}

export async function adminCreateStaff(input: {
  name: string;
  role: string;
  specialties: string;
  bio?: string;
}) {
  const name = cleanString(input.name, 120);
  const role = cleanString(input.role, 120);
  const specialties = cleanString(input.specialties, 250) || role;
  const bio = cleanString(input.bio, 500) || null;

  if (name.length < 2 || !role) {
    throw new Error('Staff name and role are required');
  }

  const id = generateNumericId();
  const docId = `stf_${id}`;
  try {
    await setDoc(doc(db, 'staff', docId), {
      id: Math.trunc(id),
      name,
      role,
      specialties,
      bio,
      active: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `staff/${docId}`);
  }
}

export async function adminDeleteStaff(
  staffId: number,
  bookings: AdminBooking[],
) {
  const docId = `stf_${staffId}`;
  const isReferenced = bookings.some((b) => b.staffId === staffId);
  try {
    if (isReferenced) {
      await updateDoc(doc(db, 'staff', docId), { active: false });
    } else {
      await deleteDoc(doc(db, 'staff', docId));
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staff/${docId}`);
  }
}

export async function adminSaveWorkingHours(hours: WorkingHour[]) {
  if (hours.length !== 7) {
    throw new Error('All 7 days must be provided');
  }

  const batch = writeBatch(db);
  for (const item of hours) {
    const dayOfWeek = Math.trunc(Number(item.dayOfWeek));
    const openTime = cleanString(item.openTime, 5);
    const closeTime = cleanString(item.closeTime, 5);
    const isOpen = Boolean(item.isOpen);
    const slotIntervalMinutes = Math.trunc(
      Math.min(120, Math.max(15, Number(item.slotIntervalMinutes) || 30)),
    );

    if (
      dayOfWeek < 0 ||
      dayOfWeek > 6 ||
      timeToMinutes(openTime) < 0 ||
      timeToMinutes(closeTime) <= timeToMinutes(openTime)
    ) {
      throw new Error('Invalid working hours configuration');
    }

    batch.set(doc(db, 'workingHours', `day_${dayOfWeek}`), {
      id: Math.trunc(item.id || dayOfWeek + 1),
      dayOfWeek,
      dayLabel: cleanString(item.dayLabel, 30),
      isOpen,
      openTime,
      closeTime,
      slotIntervalMinutes,
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'workingHours');
  }
}

export async function adminCreateBlockedDate(input: {
  blockedDate: string;
  reason: string;
  allDay: boolean;
  startTime?: string;
  endTime?: string;
  staffId?: number | null;
}) {
  const blockedDate = cleanString(input.blockedDate, 10);
  const reason = cleanString(input.reason, 200);
  const allDay = Boolean(input.allDay);
  const startTime = !allDay ? cleanString(input.startTime, 5) : null;
  const endTime = !allDay ? cleanString(input.endTime, 5) : null;
  const staffId =
    typeof input.staffId === 'number' && !Number.isNaN(input.staffId)
      ? Math.trunc(input.staffId)
      : null;

  if (!isValidDateStr(blockedDate) || !reason) {
    throw new Error('Valid date and reason are required');
  }
  if (
    !allDay &&
    (!startTime ||
      !endTime ||
      timeToMinutes(startTime) < 0 ||
      timeToMinutes(endTime) <= timeToMinutes(startTime))
  ) {
    throw new Error('Valid partial time range required');
  }

  const id = generateNumericId();
  const docId = `blk_${id}`;
  try {
    await setDoc(doc(db, 'blockedDates', docId), {
      id: Math.trunc(id),
      blockedDate,
      reason,
      allDay,
      startTime,
      endTime,
      staffId,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `blockedDates/${docId}`);
  }
}

export async function adminDeleteBlockedDate(blockId: number) {
  const docId = `blk_${blockId}`;
  try {
    await deleteDoc(doc(db, 'blockedDates', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `blockedDates/${docId}`);
  }
}

export async function adminCreateGalleryItem(input: {
  title: string;
  category: string;
  imageUrl: string;
  caption?: string;
  isPlaceholder?: boolean;
}) {
  const title = cleanString(input.title, 120);
  const category = cleanString(input.category, 60);
  const imageUrl = cleanString(input.imageUrl, 500);
  const caption = cleanString(input.caption, 400) || title;

  if (!title || !category || !isAllowedImageUrl(imageUrl)) {
    throw new Error(
      'Title, category, and valid http(s) or local asset URL required',
    );
  }

  const id = generateNumericId();
  const docId = `gal_${id}`;
  try {
    await setDoc(doc(db, 'gallery', docId), {
      id: Math.trunc(id),
      title,
      category,
      imageUrl,
      caption,
      isPlaceholder: Boolean(input.isPlaceholder),
      sortOrder: 50,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `gallery/${docId}`);
  }
}

export async function adminDeleteGalleryItem(itemId: number) {
  const docId = `gal_${itemId}`;
  try {
    await deleteDoc(doc(db, 'gallery', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `gallery/${docId}`);
  }
}

export async function adminCreateTestimonial(input: {
  clientName: string;
  serviceCategory: string;
  quote: string;
}) {
  const clientName = cleanString(input.clientName, 100);
  const serviceCategory =
    cleanString(input.serviceCategory, 80) || 'Salon Experience';
  const quote = cleanString(input.quote, 600);

  if (clientName.length < 2 || quote.length < 10) {
    throw new Error('Client name and verified review text required');
  }

  const id = generateNumericId();
  const docId = `rev_${id}`;
  try {
    await setDoc(doc(db, 'testimonials', docId), {
      id: Math.trunc(id),
      clientName,
      serviceCategory,
      quote,
      verified: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `testimonials/${docId}`);
  }
}

export async function adminDeleteTestimonial(testimonialId: number) {
  const docId = `rev_${testimonialId}`;
  try {
    await deleteDoc(doc(db, 'testimonials', docId));
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `testimonials/${docId}`,
    );
  }
}

export async function adminSaveSettings(
  next: SalonSettings,
  existing: SalonSettings,
) {
  const instagramUrl = cleanString(
    next.instagramUrl ?? existing.instagramUrl,
    300,
  );
  if (!isAllowedImageUrl(instagramUrl)) {
    throw new Error('Invalid Instagram URL');
  }

  const nextEmail = cleanString(next.email, 180);
  const safeEmail =
    nextEmail.toLowerCase() === 'info@irumkhan.com' ? '' : nextEmail;
  const irumPhotoUrl = cleanString(next.irumPhotoUrl, 500);
  const irumVideoUrl = cleanString(next.irumVideoUrl, 500);
  const irumInstagramHandle = cleanString(next.irumInstagramHandle, 80);
  const irumInstagramUrl = cleanString(next.irumInstagramUrl, 300);

  try {
    await setDoc(doc(db, 'settings', 'main'), {
      id: 1,
      salonName: cleanString(next.salonName, 120) || existing.salonName,
      tagline: cleanString(next.tagline, 200) || existing.tagline,
      phonePrimary:
        cleanString(next.phonePrimary, 40) || existing.phonePrimary,
      phoneWhatsapp:
        cleanString(next.phoneWhatsapp, 40) || existing.phoneWhatsapp,
      email: safeEmail,
      address: cleanString(next.address, 300) || existing.address,
      instagramHandle:
        cleanString(next.instagramHandle, 80) || existing.instagramHandle,
      instagramUrl,
      irumPhotoUrl: irumPhotoUrl && isAllowedImageUrl(irumPhotoUrl) ? irumPhotoUrl : '',
      irumVideoUrl: irumVideoUrl && isAllowedImageUrl(irumVideoUrl) ? irumVideoUrl : '',
      irumInstagramHandle,
      irumInstagramUrl:
        irumInstagramUrl && isAllowedImageUrl(irumInstagramUrl) ? irumInstagramUrl : '',
      showPrices: Boolean(next.showPrices),
      allowStaffSelection: Boolean(next.allowStaffSelection),
      cancellationHours: Math.trunc(
        Math.min(168, Math.max(0, Number(next.cancellationHours) || 0)),
      ),
      bookingNoticeText:
        cleanString(next.bookingNoticeText, 600) || existing.bookingNoticeText,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/main');
  }
}

export async function adminUpdateMessageStatus(
  messageId: number,
  status: string,
) {
  if (!['unread', 'read', 'resolved'].includes(status)) {
    throw new Error('Invalid status');
  }
  try {
    const snap = await getDocs(
      query(
        collection(db, 'contactMessages'),
        where('id', '==', messageId),
        limit(1),
      ),
    );
    if (snap.empty) {
      throw new Error('Message not found');
    }
    const targetDoc = snap.docs[0];
    await updateDoc(targetDoc.ref, { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `contactMessages/${messageId}`);
  }
}

export async function adminUpdateNewsletterStatus(
  subscriberKey: string,
  status: NewsletterStatus,
) {
  if (status !== 'subscribed' && status !== 'unsubscribed') {
    throw new Error('Invalid subscriber status');
  }
  try {
    await updateDoc(doc(db, 'newsletterSubscribers', subscriberKey), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `newsletterSubscribers/${subscriberKey}`,
    );
  }
}

export async function adminDeleteNewsletterSubscriber(subscriberKey: string) {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'newsletterSubscribers', subscriberKey));
  batch.delete(doc(db, 'newsletterIndex', subscriberKey));
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `newsletterSubscribers/${subscriberKey}`,
    );
  }
}


import type { LoyaltyPublicData } from './types/loyalty';

export * from './types/loyalty';

export type BranchId = 'g10' | 'f6';

export interface SalonSettings {
  id: number;
  salonName: string;
  tagline: string;
  phonePrimary: string;
  phoneWhatsapp: string;
  email: string;
  address: string;
  instagramHandle: string;
  instagramUrl: string;
  irumPhotoUrl?: string;
  irumVideoUrl?: string;
  irumInstagramHandle?: string;
  irumInstagramUrl?: string;
  showPrices: boolean;
  allowStaffSelection: boolean;
  cancellationHours: number;
  bookingNoticeText: string;
}

export interface SalonService {
  id: number;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  durationMinutes: number | null;
  bookingDurationMinutes: number;
  durationConfirmed: boolean;
  priceDisplay: string | null;
  priceAmount: number | null;
  imageUrl: string;
  featured: boolean;
  active: boolean;
  sortOrder: number;
}

export interface StaffMember {
  id: number;
  name: string;
  role: string;
  specialties: string;
  bio: string | null;
  active?: boolean;
}

export interface WorkingHour {
  id: number;
  dayOfWeek: number;
  dayLabel: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  slotIntervalMinutes: number;
}

export interface BlockedDate {
  id: number;
  blockedDate: string;
  reason: string;
  allDay: boolean;
  startTime?: string | null;
  endTime?: string | null;
  staffId: number | null;
}

export interface GalleryItem {
  id: number;
  title: string;
  category: string;
  imageUrl: string;
  caption: string;
  isPlaceholder: boolean;
  sortOrder: number;
}

export interface Testimonial {
  id: number;
  clientName: string;
  serviceCategory: string;
  quote: string;
  verified: boolean;
}

export interface ProductItem {
  id: number;
  docId?: string;
  name: string;
  brand: string;
  description: string;
  priceAmount: number | null;
  priceDisplay: string | null;
  inStock: boolean;
  imageUrl: string;
  active: boolean;
  sortOrder: number;
  createdAt?: string;
}

export interface AcademyEnquiry {
  id: number;
  docId?: string;
  name: string;
  phone: string;
  email: string;
  courseName: string;
  preferredBranch: string;
  message: string;
  status: string;
  createdAt: string;
}

export type BookingSelectionType =
  | 'single'
  | 'multiple'
  | 'package'
  | 'custom_package';

export interface BookingServiceItem {
  id: number;
  name: string;
  category: string;
  durationMinutes: number;
  priceAmount: number;
  isDemoPrice: boolean;
  isApprovedPrice?: boolean;
  isFree?: boolean;
}

export interface BookingDetailsMetadata {
  bookingType: BookingSelectionType;
  packageTitle?: string;
  includedItems?: string[];
  services: BookingServiceItem[];
  estimatedTotal: number;
  hasDemoPricing: boolean;
  hasUnapprovedPricing?: boolean;
}

export interface AdminBooking {
  id: number;
  docId?: string;
  slotId?: string;
  bookingRef: string;
  branchId?: BranchId;
  branchName?: string;
  serviceId: number;
  serviceName: string;
  staffId: number | null;
  staffName: string | null;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  notes: string | null;
  bookingType?: string;
  serviceDetails?: string | null;
  estimatedTotal?: number | null;
  status: string;
  createdAt: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export type NewsletterCategory =
  | 'All Updates'
  | 'Beauty Tips & Advice'
  | 'New Treatments & Services'
  | 'Salon News & Announcements'
  | 'Seasonal Beauty Offers'
  | 'Exclusive Customer Promotions'
  | 'Birthday Offers'
  | 'Loyalty Programme Updates'
  | 'Special Events & Celebrations';

/** Backwards-compatible alias for existing imports */
export type NewsletterInterest = NewsletterCategory;

export type NewsletterStatus = 'subscribed' | 'unsubscribed';

export type NewsletterSource = 'home' | 'footer' | 'newsletter_page' | 'popup' | 'website';

export interface NewsletterSubscriber {
  id: number;
  subscriberKey: string;
  email: string;
  fullName: string | null;
  birthday: string | null;
  marketingConsent: boolean;
  interest: NewsletterCategory;
  source: NewsletterSource;
  status: NewsletterStatus;
  provider?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterProviderStatus {
  provider: string;
  configured: boolean;
  listName: string;
  listIdConfigured: boolean;
  senderConfigured: boolean;
  welcomeEmailConfigured: boolean;
  planName: string;
  dailySendLimit: number;
  contactStorageLimit: number;
  sendsRemainingToday: number;
}

export interface PublicBootstrapData {
  settings: SalonSettings | null;
  services: SalonService[];
  staff: StaffMember[];
  workingHours: WorkingHour[];
  blockedDates: BlockedDate[];
  gallery: GalleryItem[];
  testimonials: Testimonial[];
  products?: ProductItem[];
  loyalty?: LoyaltyPublicData;
}


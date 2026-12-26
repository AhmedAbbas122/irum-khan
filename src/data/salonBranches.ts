export type BranchId = 'g10' | 'f6';

export interface SalonBranch {
  id: BranchId;
  shortName: string;
  name: string;
  address: string;
  phoneDisplay: string | null;
  phoneTelHref: string | null;
  whatsappDisplay: string;
  whatsappDigits: string;
  hoursLabel: string;
  hoursNeedsConfirmation: boolean;
  googleRating: number;
  googleReviewCount: number;
  googleRatingCheckedDate: string;
  googleMapsUrl: string;
  googleMapsEmbedUrl: string;
  schemaLatitude: string;
  schemaLongitude: string;
}

export const SALON_INSTAGRAM_HANDLE = '@irumkhansalon';
export const SALON_INSTAGRAM_URL = 'https://www.instagram.com/irumkhansalon/';

export const SALON_BRANCHES: readonly SalonBranch[] = [
  {
    id: 'g10',
    shortName: 'G-10',
    name: 'Irum Khan Salon & Academy — G-10',
    address: '3C, Centre Power Market, Street 41, G-10/4, Islamabad',
    phoneDisplay: '051 2352244',
    phoneTelHref: 'tel:+92512352244',
    whatsappDisplay: '0333 4113322',
    whatsappDigits: '923334113322',
    hoursLabel: 'Open daily · Call or WhatsApp to confirm closing time',
    hoursNeedsConfirmation: true,
    googleRating: 4.5,
    googleReviewCount: 994,
    googleRatingCheckedDate: '5 Dec 2026',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Irum+Khan+Salon+3C+Centre+Power+Market+Street+41+G-10/4+Islamabad',
    googleMapsEmbedUrl:
      'https://www.google.com/maps?q=3C+Centre+Power+Market+Street+41+G-10%2F4+Islamabad+Pakistan&output=embed',
    schemaLatitude: '',
    schemaLongitude: '',
  },
  {
    id: 'f6',
    shortName: 'F-6',
    name: 'Irum Khan Salon — F-6',
    address: 'Basement, 1 Agha Khan Road, F-6 Markaz (Super Market), Islamabad',
    phoneDisplay: null,
    phoneTelHref: null,
    whatsappDisplay: '0331 4113322',
    whatsappDigits: '923314113322',
    hoursLabel: 'Open daily · Call or WhatsApp to confirm closing time',
    hoursNeedsConfirmation: true,
    googleRating: 4.6,
    googleReviewCount: 148,
    googleRatingCheckedDate: '5 Dec 2026',
    googleMapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Irum+Khan+Salon+1+Agha+Khan+Road+F-6+Markaz+Islamabad',
    googleMapsEmbedUrl:
      'https://www.google.com/maps?q=1+Agha+Khan+Road+F-6+Markaz+Super+Market+Islamabad+Pakistan&output=embed',
    schemaLatitude: '',
    schemaLongitude: '',
  },
] as const;

export function getBranchById(id: string | null | undefined): SalonBranch {
  return SALON_BRANCHES.find((b) => b.id === id) || SALON_BRANCHES[0];
}

export function buildBranchWhatsAppUrl(
  branchId: BranchId,
  customMessage?: string,
): string {
  const branch = getBranchById(branchId);
  const text = customMessage ?? `Hi, I would like to book at ${branch.shortName}.`;
  return `https://wa.me/${branch.whatsappDigits}?text=${encodeURIComponent(text)}`;
}

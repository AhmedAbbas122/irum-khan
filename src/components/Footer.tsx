import { Instagram, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  buildBranchWhatsAppUrl,
  SALON_BRANCHES,
  SALON_INSTAGRAM_HANDLE,
  SALON_INSTAGRAM_URL,
} from '../data/salonBranches';
import { LiveAmbientBackground } from './MotionPrimitives';
import { NewsletterSignup } from './NewsletterSignup';

export function Footer() {
  const { data, navigate } = useSalon();
  const settings = data?.settings;
  const hasProducts = Boolean(data?.products && data.products.length > 0);
  const email =
    settings?.email &&
    settings.email.trim() &&
    settings.email.trim().toLowerCase() !== 'info@irumkhan.com'
      ? settings.email.trim()
      : '';

  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="relative overflow-hidden bg-[#0D0C0B] text-[#E8D5C4] border-t border-white/10 print:hidden">
      <LiveAmbientBackground variant="dark" />
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-white/10">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-5">
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/aistudio/image_4967b36d.png"
                alt="Irum Khan Salon & Academy logo"
                className="w-11 h-11 object-cover rounded-sm"
              />
              <div>
                <p className="font-serif-editorial text-2xl tracking-[0.1em] uppercase text-[#F5EFE8]">
                  Irum Khan
                </p>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#A99586]">
                  Salon &amp; Academy
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#A99586] max-w-sm">
              Hair and skin experts you can trust in Islamabad. Visit our G-10 or F-6 branch for hair, makeup, facials, nails, and Pivot Point Academy courses.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="btn-luxury liquid-hover inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium"
              >
                <span className="relative z-10">Book an Appointment</span>
              </a>
            </div>
            <div className="space-y-2 pt-1">
              {email && (
                <p className="text-sm">
                  <a
                    href={`mailto:${email}`}
                    className="text-[#E8D5C4] hover:text-[#F5EFE8] transition-colors"
                  >
                    {email}
                  </a>
                </p>
              )}
              <a
                href={settings?.instagramUrl || SALON_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs tracking-[0.12em] uppercase text-[#B99A78] hover:text-[#F5EFE8] transition-colors min-h-[36px]"
              >
                <Instagram className="w-4 h-4" />
                <span>{SALON_INSTAGRAM_HANDLE}</span>
              </a>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs tracking-[0.18em] uppercase text-[#B99A78]">
              Explore
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="/" onClick={(e) => go(e, '/')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => go(e, '/about')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                  Meet Irum Khan
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => go(e, '/services')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                  Services
                </a>
              </li>
              <li>
                <a href="/academy" onClick={(e) => go(e, '/academy')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                  Academy
                </a>
              </li>
              {hasProducts && (
                <li>
                  <a href="/products" onClick={(e) => go(e, '/products')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                    Products
                  </a>
                </li>
              )}
              <li>
                <a href="/gifts" onClick={(e) => go(e, '/gifts')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                  Gift Vouchers
                </a>
              </li>
              <li>
                <a href="/rewards" onClick={(e) => go(e, '/rewards')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                  Stamp Card Rewards
                </a>
              </li>
              <li>
                <a href="/gallery" onClick={(e) => go(e, '/gallery')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                  Gallery &amp; Work
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => go(e, '/contact')} className="editorial-link-underline inline-block py-1 hover:text-[#F5EFE8] transition-colors">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          {/* Both Branches Column */}
          <div className="md:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-7">
            {SALON_BRANCHES.map((branch) => (
              <div key={branch.id} className="space-y-3">
                <h3 className="text-xs tracking-[0.18em] uppercase text-[#B99A78]">
                  {branch.shortName} Branch
                </h3>
                <p className="text-sm leading-relaxed text-[#E8D5C4]/90">
                  {branch.address}
                </p>
                <div className="space-y-1.5 text-sm">
                  {branch.phoneDisplay && branch.phoneTelHref && (
                    <a
                      href={branch.phoneTelHref}
                      className="flex items-center gap-2 text-[#E8D5C4] hover:text-[#F5EFE8] transition-colors tabular-nums"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#B99A78] shrink-0" />
                      <span>{branch.phoneDisplay}</span>
                    </a>
                  )}
                  <a
                    href={buildBranchWhatsAppUrl(branch.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-[#E8D5C4] hover:text-[#F5EFE8] transition-colors tabular-nums"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#25D366] shrink-0" />
                    <span>WhatsApp {branch.whatsappDisplay}</span>
                  </a>
                  <a
                    href={branch.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs text-[#A99586] hover:text-[#F5EFE8] transition-colors pt-1"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#B99A78] shrink-0" />
                    <span>Open in Google Maps</span>
                  </a>
                </div>
                <p className="text-xs text-[#A99586]">
                  Google: {branch.googleRating} ★ ({branch.googleReviewCount} reviews · checked {branch.googleRatingCheckedDate})
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Newsletter Strip */}
        <NewsletterSignup variant="compact" source="footer" />

        {/* Legal & Bottom Bar — Admin link removed from public footer */}
        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A99586]">
          <p>
            © {new Date().getFullYear()} {settings?.salonName || 'Irum Khan Salon & Academy'}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <a
              href="/privacy-policy"
              onClick={(e) => go(e, '/privacy-policy')}
              className="hover:text-[#F5EFE8] transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="/booking-terms"
              onClick={(e) => go(e, '/booking-terms')}
              className="hover:text-[#F5EFE8] transition-colors"
            >
              Booking &amp; Cancellation Terms
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

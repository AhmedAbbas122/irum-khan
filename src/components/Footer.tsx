import { Instagram } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { LiveAmbientBackground } from './MotionPrimitives';
import { NewsletterSignup } from './NewsletterSignup';

export function Footer() {
  const { data, navigate } = useSalon();
  const settings = data?.settings;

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
          <div className="md:col-span-5 space-y-5">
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
              Where artistry meets elegance. Experience bridal makeup, precision hairstyling, skin rituals, and Pivot Point academy education in Islamabad.
            </p>
            <div className="pt-2">
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="btn-luxury liquid-hover inline-flex items-center justify-center px-6 py-3 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium"
              >
                <span className="relative z-10">Book Your Appointment</span>
              </a>
            </div>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs tracking-[0.18em] uppercase text-[#B99A78]">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/" onClick={(e) => go(e, '/')} className="editorial-link-underline inline-block hover:text-[#F5EFE8] transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => go(e, '/about')} className="editorial-link-underline inline-block hover:text-[#F5EFE8] transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="/services" onClick={(e) => go(e, '/services')} className="editorial-link-underline inline-block hover:text-[#F5EFE8] transition-colors">
                  Services
                </a>
              </li>
              <li>
                <a href="/gifts" onClick={(e) => go(e, '/gifts')} className="editorial-link-underline inline-block hover:text-[#F5EFE8] transition-colors">
                  Gift Vouchers
                </a>
              </li>
              <li>
                <a href="/rewards" onClick={(e) => go(e, '/rewards')} className="editorial-link-underline inline-block hover:text-[#F5EFE8] transition-colors">
                  IK Rewards
                </a>
              </li>
              <li>
                <a href="/gallery" onClick={(e) => go(e, '/gallery')} className="editorial-link-underline inline-block hover:text-[#F5EFE8] transition-colors">
                  Gallery &amp; Work
                </a>
              </li>
              <li>
                <a href="/newsletter" onClick={(e) => go(e, '/newsletter')} className="editorial-link-underline inline-block hover:text-[#F5EFE8] transition-colors">
                  The Beauty Edit
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => go(e, '/contact')} className="editorial-link-underline inline-block hover:text-[#F5EFE8] transition-colors">
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          {/* Verified Contact & Hours Column */}
          <div className="md:col-span-4 space-y-4">
            <h3 className="text-xs tracking-[0.18em] uppercase text-[#B99A78]">
              Salon &amp; Hours
            </h3>
            <div className="space-y-2.5 text-sm text-[#E8D5C4]/90">
              <p className="leading-relaxed">
                {settings?.address ||
                  '3C, Centre Power Market, Street 41, G-10/4, Islamabad, Pakistan'}
              </p>
              <p className="tabular-nums">
                Tel: {settings?.phonePrimary || '+92 51 2352244'}
              </p>
              <p className="tabular-nums">
                WhatsApp: {settings?.phoneWhatsapp || '+92 333 4113322'}
              </p>
              <p>{settings?.email || 'info@irumkhan.com'}</p>
              <p className="text-[#A99586] pt-1">
                Monday – Sunday · 11:00 AM – 7:00 PM
              </p>
              <a
                href={
                  settings?.instagramUrl ||
                  'https://www.instagram.com/irumkhansalon/'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 pt-2 text-xs tracking-[0.14em] uppercase text-[#B99A78] hover:text-[#F5EFE8] transition-colors"
              >
                <Instagram className="w-4 h-4" />
                <span>{settings?.instagramHandle || '@official.irumkhan'}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Complimentary Newsletter Strip */}
        <NewsletterSignup variant="compact" source="footer" />

        {/* Legal & Bottom Bar */}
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
            <a
              href="/admin"
              onClick={(e) => go(e, '/admin')}
              className="hover:text-[#F5EFE8] transition-colors"
            >
              Admin Portal
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

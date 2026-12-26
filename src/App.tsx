import { useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { SalonProvider, useSalon } from './context/SalonContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { ServicesPage } from './pages/ServicesPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { GalleryPage } from './pages/GalleryPage';
import { BookingPage } from './pages/BookingPage';
import { ContactPage } from './pages/ContactPage';
import { BookingTermsPage, PrivacyPolicyPage } from './pages/LegalPages';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { GiftVoucherPage } from './pages/GiftVoucherPage';
import { RewardsPage } from './pages/RewardsPage';
import { NewsletterPage } from './pages/NewsletterPage';
import { NewsletterUnsubscribePage } from './pages/NewsletterUnsubscribePage';
import { NewsletterPopup } from './components/NewsletterPopup';
import { LUXURY_EASE } from './components/MotionPrimitives';
import { ErrorBoundary } from './components/ErrorBoundary';

function AppRouter() {
  const { currentPath, loading } = useSalon();

  useEffect(() => {
    const updateLiquidPosition = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const el = target?.closest<HTMLElement>(
        '.liquid-hover, .liquid-sheen-layer, .btn-luxury',
      );
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      el.style.setProperty('--lx', `${x.toFixed(1)}px`);
      el.style.setProperty('--ly', `${y.toFixed(1)}px`);
    };
    document.addEventListener('pointerover', updateLiquidPosition, {
      passive: true,
    });
    document.addEventListener('pointermove', updateLiquidPosition, {
      passive: true,
    });
    return () => {
      document.removeEventListener('pointerover', updateLiquidPosition);
      document.removeEventListener('pointermove', updateLiquidPosition);
    };
  }, []);

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': 'Irum Khan Salon & Academy — Luxury Beauty, Bridal & Hair',
      '/about': 'About Us — Irum Khan Salon & Academy',
      '/services': 'Services — Irum Khan Salon & Academy',
      '/gifts': 'Gift Vouchers & Experiences — Irum Khan Salon & Academy',
      '/rewards': 'Irum Khan Rewards — Customer Loyalty & Points Redemption',
      '/gallery': 'Gallery & Work — Irum Khan Salon & Academy',
      '/newsletter': 'The Beauty Edit by Irum Khan — Newsletter',
      '/newsletter/unsubscribe':
        'Unsubscribe — The Beauty Edit by Irum Khan',
      '/book': 'Book an Appointment — Irum Khan Salon & Academy',
      '/contact': 'Contact Us — Irum Khan Salon & Academy',
      '/privacy-policy': 'Privacy Policy — Irum Khan Salon & Academy',
      '/booking-terms':
        'Booking Terms & Cancellation Policy — Irum Khan Salon & Academy',
      '/admin': 'Staff Portal — Irum Khan Salon & Academy',
    };
    document.title =
      titles[currentPath] || 'Irum Khan Salon & Academy — Luxury Beauty';
  }, [currentPath]);

  const renderPage = () => {
    if (currentPath === '/' || currentPath === '') return <HomePage />;
    if (currentPath === '/about') return <AboutPage />;
    if (currentPath === '/services') return <ServicesPage />;
    if (currentPath.startsWith('/services/')) {
      const slug = currentPath.replace('/services/', '').split('/')[0];
      return <ServiceDetailPage slug={slug} />;
    }
    if (currentPath === '/gifts') return <GiftVoucherPage />;
    if (currentPath === '/rewards') return <RewardsPage />;
    if (currentPath === '/gallery') return <GalleryPage />;
    if (currentPath === '/newsletter') return <NewsletterPage />;
    if (currentPath === '/newsletter/unsubscribe') {
      return <NewsletterUnsubscribePage />;
    }
    if (currentPath === '/book') return <BookingPage />;
    if (currentPath === '/contact') return <ContactPage />;
    if (currentPath === '/privacy-policy') return <PrivacyPolicyPage />;
    if (currentPath === '/booking-terms') return <BookingTermsPage />;
    if (currentPath === '/admin') return <AdminDashboardPage />;
    return <HomePage />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EFE8] text-[#171513]">
      {/* Subtle Top Loading Indicator */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed top-0 left-0 right-0 z-50 h-0.5 bg-[#E8D5C4]/50 overflow-hidden pointer-events-none"
          >
            <div className="w-1/2 h-full bg-[#9B322C] loading-shimmer-bar" />
          </motion.div>
        )}
      </AnimatePresence>

      <Navbar />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPath}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>

      <Footer />
      <NewsletterPopup />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <SalonProvider>
          <AppRouter />
        </SalonProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { NEWSLETTER_BRAND } from '../lib/newsletter';
import { NewsletterSignup } from './NewsletterSignup';
import { LUXURY_EASE } from './MotionPrimitives';

const DISMISS_KEY = 'ik_beauty_edit_popup_dismissed';
const SUBSCRIBED_KEY = 'ik_beauty_edit_subscribed';

export function NewsletterPopup() {
  const { currentPath } = useSalon();
  const [visible, setVisible] = useState(false);

  const isEligibleRoute = currentPath === '/' || currentPath === '';

  useEffect(() => {
    if (!isEligibleRoute) {
      setVisible(false);
      return;
    }

    try {
      if (
        localStorage.getItem(DISMISS_KEY) === '1' ||
        localStorage.getItem(SUBSCRIBED_KEY) === '1'
      ) {
        return;
      }
    } catch {
      return;
    }

    const isNewsletterSectionInView = () => {
      const targets = [
        document.querySelector('[data-testid="home-newsletter"]'),
        document.querySelector('[data-testid="footer-newsletter"]'),
      ];
      return targets.some((el) => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.top < window.innerHeight && rect.bottom > 0;
      });
    };

    const timer = window.setTimeout(() => {
      if (!isNewsletterSectionInView()) {
        setVisible(true);
      }
    }, 14000);

    return () => window.clearTimeout(timer);
  }, [isEligibleRoute]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible]);

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <AnimatePresence>
      {visible && isEligibleRoute && (
        <motion.aside
          role="dialog"
          aria-label={NEWSLETTER_BRAND.name}
          data-testid="newsletter-popup"
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.98 }}
          transition={{ duration: 0.32, ease: LUXURY_EASE }}
          className="fixed bottom-20 sm:bottom-24 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-2xl bg-[#F5EFE8] border border-[#171513]/15 shadow-[0_24px_60px_-20px_rgba(13,12,11,0.35)] p-5 text-[#171513] print:hidden"
        >
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close newsletter invitation"
            className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center text-[#171513]/60 hover:text-[#171513] hover:bg-[#171513]/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="pr-7 space-y-1.5 mb-4">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#9B322C]">
              {NEWSLETTER_BRAND.name}
            </p>
            <h3 className="font-serif-editorial text-2xl leading-tight font-normal">
              {NEWSLETTER_BRAND.headline}
            </h3>
            <p className="text-xs text-[#171513]/75 leading-relaxed">
              Beauty tips, seasonal salon invitations, and birthday notes — completely free.
            </p>
          </div>

          <NewsletterSignup
            variant="popup"
            source="popup"
            onSuccess={() => {
              window.setTimeout(() => setVisible(false), 2600);
            }}
          />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

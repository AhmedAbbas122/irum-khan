import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { GalleryItem } from '../types';
import { SafeImage } from './SafeImage';
import { LUXURY_EASE } from './MotionPrimitives';

interface LightboxModalProps {
  items: GalleryItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function LightboxModal({
  items,
  activeIndex,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  useEffect(() => {
    if (activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        onChangeIndex((activeIndex + 1) % items.length);
      }
      if (e.key === 'ArrowLeft') {
        onChangeIndex((activeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, items.length, onClose, onChangeIndex]);

  const item = activeIndex !== null ? items[activeIndex] : null;

  return (
    <AnimatePresence>
      {activeIndex !== null && item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: LUXURY_EASE }}
          className="fixed inset-0 z-50 bg-[#0D0C0B]/88 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.28, ease: LUXURY_EASE }}
            className="relative max-w-5xl w-full rounded-2xl bg-[#171513]/95 border border-white/15 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lightbox"
              className="absolute top-4 right-4 z-10 w-10 h-10 rounded-xl flex items-center justify-center liquid-glass-dark liquid-hover text-[#F5EFE8]"
            >
              <X className="w-5 h-5 relative z-10" />
            </button>

            <div className="relative aspect-[16/10] w-full bg-[#0D0C0B] overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, scale: 1.02 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.26, ease: LUXURY_EASE }}
                  className="w-full h-full"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="w-full h-full object-contain"
                  />
                </motion.div>
              </AnimatePresence>

              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeIndex(
                        (activeIndex - 1 + items.length) % items.length,
                      )
                    }
                    aria-label="Previous photograph"
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-xl flex items-center justify-center liquid-glass-dark liquid-hover text-[#F5EFE8]"
                  >
                    <ChevronLeft className="w-5 h-5 relative z-10" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeIndex((activeIndex + 1) % items.length)
                    }
                    aria-label="Next photograph"
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-xl flex items-center justify-center liquid-glass-dark liquid-hover text-[#F5EFE8]"
                  >
                    <ChevronRight className="w-5 h-5 relative z-10" />
                  </button>
                </>
              )}
            </div>

            <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10">
              <div>
                <p className="text-xs tracking-[0.15em] uppercase text-[#B99A78]">
                  {item.category}
                </p>
                <h3 className="font-serif-editorial text-2xl text-[#F5EFE8] mt-1">
                  {item.title}
                </h3>
                <p className="text-sm text-[#A99586] mt-1">{item.caption}</p>
              </div>
              <span className="text-xs text-[#A99586] tabular-nums shrink-0">
                {activeIndex + 1} / {items.length}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MessageCircle, X } from 'lucide-react';
import {
  buildBranchWhatsAppUrl,
  SALON_BRANCHES,
} from '../data/salonBranches';
import { LUXURY_EASE } from './MotionPrimitives';

export function FloatingWhatsAppButton() {
  const [open, setOpen] = useState(false);

  return (
    <div
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2.5 print:hidden"
      data-testid="floating-whatsapp"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.22, ease: LUXURY_EASE }}
            role="menu"
            aria-label="Choose a branch to message on WhatsApp"
            className="w-64 rounded-2xl bg-[#171513] text-[#F5EFE8] border border-white/15 shadow-[0_20px_50px_-18px_rgba(0,0,0,0.65)] p-3 space-y-2"
          >
            <p className="px-2 pt-1 text-[11px] tracking-[0.16em] uppercase text-[#B99A78]">
              Message us on WhatsApp
            </p>
            {SALON_BRANCHES.map((branch) => (
              <a
                key={branch.id}
                role="menuitem"
                href={buildBranchWhatsAppUrl(branch.id)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center justify-between gap-3 w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-white/8 hover:bg-[#9B322C] transition-colors text-left"
              >
                <div>
                  <p className="text-sm font-medium text-[#F5EFE8]">
                    {branch.shortName} Branch
                  </p>
                  <p className="text-[11px] text-[#E8D5C4]/80 tabular-nums">
                    {branch.whatsappDisplay}
                  </p>
                </div>
                <MessageCircle className="w-4 h-4 shrink-0 text-[#E8D5C4]" />
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close WhatsApp branch choices' : 'Message on WhatsApp'}
        className="min-h-[52px] px-4 sm:px-5 rounded-full bg-[#1E6F4E] hover:bg-[#195E42] text-white shadow-[0_14px_32px_-10px_rgba(13,12,11,0.5)] inline-flex items-center gap-2 text-xs tracking-[0.12em] uppercase font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A78]"
      >
        {open ? (
          <X className="w-5 h-5 shrink-0" />
        ) : (
          <MessageCircle className="w-5 h-5 shrink-0" />
        )}
        <span>WhatsApp</span>
      </button>
    </div>
  );
}

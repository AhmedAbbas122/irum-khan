import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Calendar, Clock } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { formatServicePrice } from '../lib/api';
import { SafeImage } from '../components/SafeImage';
import { LUXURY_EASE, LiquidGlass } from '../components/MotionPrimitives';

export function ServiceDetailPage({ slug }: { slug: string }) {
  const { data, navigate } = useSalon();
  const service = data?.services.find((s) => s.slug === slug);
  const showPrices = data?.settings?.showPrices ?? false;

  if (!service) {
    return (
      <div className="pt-32 pb-24 max-w-3xl mx-auto px-5 text-center space-y-5">
        <h1 className="font-serif-editorial text-4xl text-[#171513]">
          Service Not Found
        </h1>
        <p className="text-sm text-[#171513]/75">
          This service may have been updated or moved. Return to our service menu to explore available treatments.
        </p>
        <button
          type="button"
          onClick={() => navigate('/services')}
          className="btn-luxury px-6 py-3 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.16em] uppercase"
        >
          Back to Services
        </button>
      </div>
    );
  }

  const priceLabel = formatServicePrice(
    service.priceAmount,
    service.priceDisplay,
    showPrices,
    service.slug,
  );
  const durationLabel =
    service.durationConfirmed && service.durationMinutes
      ? `${service.durationMinutes} minutes`
      : 'Confirmed upon consultation';

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 sm:py-20">
        <button
          type="button"
          onClick={() => navigate('/services')}
          className="group/back inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#171513]/70 hover:text-[#9B322C] transition-colors mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover/back:-translate-x-1" />
          <span>All Services</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="lg:col-span-6"
          >
            <div className="group relative aspect-[4/3] rounded-2xl bg-[#171513] overflow-hidden border border-[#171513]/10 shadow-[0_24px_48px_-24px_rgba(13,12,11,0.3)]">
              <SafeImage
                src={service.imageUrl}
                alt={service.name}
                fallbackTitle={service.name}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="pointer-events-none absolute bottom-4 left-4">
                <LiquidGlass variant="dark" className="rounded-xl px-4 py-2">
                  <p className="text-[10px] tracking-[0.18em] uppercase text-[#F5EFE8]">
                    {service.category}
                  </p>
                </LiquidGlass>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: LUXURY_EASE }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
              {service.category}
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] text-[#171513] headline-balance">
              {service.name}
            </h1>
            <p className="text-base leading-relaxed text-[#171513]/85">
              {service.fullDescription}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 border-y border-[#171513]/15">
              <div className="space-y-1">
                <p className="text-xs tracking-[0.16em] uppercase text-[#A99586] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Duration</span>
                </p>
                <p className="text-base font-medium text-[#171513] tabular-nums">
                  {durationLabel}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-xs tracking-[0.16em] uppercase text-[#A99586] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Investment</span>
                </p>
                <p className="text-base font-medium text-[#171513] tabular-nums">
                  {priceLabel}
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() =>
                  navigate('/book', { preselectedServiceSlug: service.slug })
                }
                className="group/btn min-h-[48px] inline-flex items-center gap-2 px-7 py-3.5 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium"
              >
                <span className="relative z-10">Book This Service</span>
                <ArrowRight className="w-4 h-4 relative z-10 transition-transform duration-200 group-hover/btn:translate-x-1" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/contact')}
                className="min-h-[48px] px-6 py-3.5 rounded-xl liquid-glass-light liquid-hover text-[#171513] text-xs tracking-[0.16em] uppercase font-medium"
              >
                <span className="relative z-10">Ask a Question</span>
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

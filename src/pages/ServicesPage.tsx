import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useSalon } from '../context/SalonContext';
import { ServiceCard } from '../components/ServiceCard';
import { LUXURY_EASE, LiveAmbientBackground } from '../components/MotionPrimitives';

export function ServicesPage() {
  const { data } = useSalon();
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const services = data?.services || [];
  const showPrices = data?.settings?.showPrices ?? false;

  const categories = useMemo(() => {
    const unique = Array.from(new Set(services.map((s) => s.category)));
    return ['All', ...unique];
  }, [services]);

  const filtered = useMemo(() => {
    if (activeCategory === 'All') return services;
    return services.filter((s) => s.category === activeCategory);
  }, [services, activeCategory]);

  return (
    <div className="pt-20">
      <section className="relative overflow-hidden bg-[#171513] text-[#F5EFE8] py-16 sm:py-24">
        <LiveAmbientBackground variant="dark" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: LUXURY_EASE }}
          className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-4"
        >
          <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
            Service Menu
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal headline-balance">
            Curated Beauty, Hair &amp; Spa Services
          </h1>
          <p className="text-base text-[#E8D5C4]/85 max-w-2xl">
            Explore our bridal artistry, hair atelier, skin spa rituals, nails, and Pivot Point academy consultations. Select any service to inspect full treatment notes or reserve your time online.
          </p>
        </motion.div>
      </section>

      <section className="bg-[#F5EFE8] py-12 sm:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div
            onMouseLeave={() => setHoveredCategory(null)}
            className="flex flex-wrap items-center gap-2 pb-10 border-b border-[#171513]/10"
          >
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              const isHovered = hoveredCategory === cat && !isActive;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  onMouseEnter={() => setHoveredCategory(cat)}
                  data-tone={isActive ? 'dark' : 'light'}
                  className={`relative liquid-hover px-4 py-2.5 rounded-xl text-xs tracking-[0.14em] uppercase transition-all duration-200 border active:scale-[0.97] ${
                    isActive
                      ? 'text-[#F5EFE8] border-[#9B322C]'
                      : 'bg-white text-[#171513]/80 border-[#171513]/15 hover:border-[#171513]/40 hover:text-[#171513]'
                  }`}
                >
                  {isHovered && (
                    <motion.span
                      layoutId="services-category-hover-glass"
                      transition={{
                        type: 'spring',
                        stiffness: 430,
                        damping: 30,
                      }}
                      className="pointer-events-none absolute inset-0 z-0 rounded-xl liquid-glass-light"
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="services-category-indicator"
                      transition={{
                        type: 'spring',
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 z-0 rounded-xl bg-[#9B322C]"
                    />
                  )}
                  <span className="relative z-10">{cat}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-10">
            {filtered.map((service, idx) => (
              <motion.div
                key={service.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.4,
                  delay: Math.min(idx * 0.04, 0.24),
                  ease: LUXURY_EASE,
                }}
              >
                <ServiceCard service={service} showPrices={showPrices} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Instagram } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SafeImage } from '../components/SafeImage';
import { LightboxModal } from '../components/LightboxModal';
import { LUXURY_EASE, LiveAmbientBackground } from '../components/MotionPrimitives';

export function GalleryPage() {
  const { data } = useSalon();
  const [category, setCategory] = useState('All');
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const items = data?.gallery || [];
  const settings = data?.settings;

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(items.map((i) => i.category)))];
  }, [items]);

  const filtered = useMemo(() => {
    if (category === 'All') return items;
    return items.filter((i) => i.category === category);
  }, [items, category]);

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      <section className="relative overflow-hidden bg-[#171513] text-[#F5EFE8] py-16 sm:py-24">
        <LiveAmbientBackground variant="dark" />
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: LUXURY_EASE }}
          className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div className="space-y-4 max-w-2xl">
            <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
              Gallery &amp; Our Work
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal headline-balance">
              Visual Portfolio
            </h1>
            <p className="text-base text-[#E8D5C4]/85">
              Explore our sanctuary spaces and beauty disciplines. Administrators can update this portfolio anytime with fresh photography from Instagram.
            </p>
          </div>
          <a
            href={
              settings?.instagramUrl ||
              'https://www.instagram.com/irumkhansalon/'
            }
            target="_blank"
            rel="noopener noreferrer"
            className="btn-luxury liquid-hover inline-flex items-center gap-2 px-5 py-3 rounded-xl liquid-glass-dark text-xs tracking-[0.16em] uppercase text-[#F5EFE8] self-start md:self-auto"
          >
            <Instagram className="w-4 h-4 relative z-10" />
            <span className="relative z-10">
              {settings?.instagramHandle || '@official.irumkhan'}
            </span>
          </a>
        </motion.div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-20">
        <div
          onMouseLeave={() => setHoveredCategory(null)}
          className="flex flex-wrap items-center gap-2 pb-10"
        >
          {categories.map((cat) => {
            const isActive = category === cat;
            const isHovered = hoveredCategory === cat && !isActive;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                onMouseEnter={() => setHoveredCategory(cat)}
                data-tone={isActive ? 'dark' : 'light'}
                className={`relative liquid-hover px-4 py-2 rounded-xl text-xs tracking-[0.14em] uppercase border transition-all duration-200 active:scale-[0.97] ${
                  isActive
                    ? 'text-[#F5EFE8] border-[#171513]'
                    : 'bg-white text-[#171513]/75 border-[#171513]/15 hover:border-[#171513]/40 hover:text-[#171513]'
                }`}
              >
                {isHovered && (
                  <motion.span
                    layoutId="gallery-category-hover-glass"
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
                    layoutId="gallery-page-filter"
                    transition={{
                      type: 'spring',
                      stiffness: 380,
                      damping: 32,
                    }}
                    className="absolute inset-0 z-0 rounded-xl bg-[#171513]"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((item, idx) => (
            <motion.button
              key={item.id}
              layout
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.4,
                delay: Math.min(idx * 0.045, 0.24),
                ease: LUXURY_EASE,
              }}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group liquid-card-hover rounded-3xl text-left bg-white border border-[#171513]/10 overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_46px_-20px_rgba(13,12,11,0.24)]"
            >
              <div className="relative aspect-[4/3] bg-[#171513] overflow-hidden">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  fallbackTitle={item.title}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0C0B]/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <span className="pointer-events-none absolute bottom-3 right-3 liquid-glass-dark rounded-xl px-3.5 py-1.5 text-[10px] tracking-[0.16em] uppercase text-[#F5EFE8] opacity-0 scale-90 translate-y-2 group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 transition-all duration-300 ease-[cubic-bezier(0.22,1.35,0.36,1)]">
                  Expand
                </span>
              </div>
              <div className="p-5">
                <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                  {item.category}
                </p>
                <h2 className="font-serif-editorial text-2xl text-[#171513] mt-1 group-hover:text-[#9B322C] transition-colors">
                  {item.title}
                </h2>
                <p className="text-xs text-[#171513]/65 mt-1.5 line-clamp-2">
                  {item.caption}
                </p>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      <LightboxModal
        items={filtered}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}

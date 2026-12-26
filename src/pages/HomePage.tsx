import { useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, Award, Clock, Instagram, MapPin, Sparkles } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SafeImage } from '../components/SafeImage';
import { ServiceCard } from '../components/ServiceCard';
import { LightboxModal } from '../components/LightboxModal';
import { NewsletterSignup } from '../components/NewsletterSignup';
import { INITIAL_LOYALTY_CONFIG } from '../data/loyaltyData';
import {
  LUXURY_EASE,
  LiquidGlass,
  LiveAmbientBackground,
  ParallaxFrame,
  Reveal,
} from '../components/MotionPrimitives';

const WHY_PILLARS = [
  {
    index: '01.',
    title: 'Personalised Beauty Experiences',
    body: 'Every hair, makeup, and skin appointment opens with an unhurried one-on-one consultation tailored to your features, comfort, and occasion.',
  },
  {
    index: '02.',
    title: 'Attention to Detail',
    body: 'From precision Pivot Point cutting geometry to balanced bridal draping and complexion preparation, every finishing touch is measured and deliberate.',
  },
  {
    index: '03.',
    title: 'Dedicated Salon & Spa Suites',
    body: 'Thoughtfully separated spaces for hairstyling, bridal dressing, and tranquil basement facial and skin rituals ensure privacy and calm.',
  },
  {
    index: '04.',
    title: 'Professional Care & Hygiene',
    body: 'Strict tool sanitisation, curated salon formulations, and attentive hospitality define every visit from arrival to aftercare.',
  },
];

export function HomePage() {
  const { data, navigate } = useSalon();
  const [galleryCategory, setGalleryCategory] = useState<string>('All');
  const [hoveredGalleryCat, setHoveredGalleryCat] = useState<string | null>(
    null,
  );
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroBgY = useTransform(heroScroll, [0, 1], ['0%', '16%']);
  const heroContentOpacity = useTransform(heroScroll, [0, 0.75], [1, 0.25]);

  const settings = data?.settings;
  const services = data?.services || [];
  const featuredServices = useMemo(() => {
    const featured = services.filter((s) => s.featured);
    return (featured.length > 0 ? featured : services).slice(0, 4);
  }, [services]);

  const gallery = data?.gallery || [];
  const galleryCategories = useMemo(() => {
    const cats = Array.from(new Set(gallery.map((g) => g.category)));
    return ['All', ...cats];
  }, [gallery]);

  const filteredGallery = useMemo(() => {
    if (galleryCategory === 'All') return gallery;
    return gallery.filter((g) => g.category === galleryCategory);
  }, [gallery, galleryCategory]);

  const testimonials = data?.testimonials || [];
  const loyaltyConfig = data?.loyalty?.config || INITIAL_LOYALTY_CONFIG;
  const featuredRewards = useMemo(
    () => (data?.loyalty?.rewards || []).filter((r) => r.active).slice(0, 3),
    [data?.loyalty?.rewards],
  );

  return (
    <div>
      {/* Section 1 — Hero with Smooth Parallax & Translucent Glass Studio Panel */}
      <section
        ref={heroRef}
        className="relative min-h-[88vh] lg:min-h-[94vh] flex items-end bg-[#0D0C0B] text-[#F5EFE8] overflow-hidden"
      >
        <motion.div
          style={{ y: heroBgY }}
          initial={{ scale: 1.07 }}
          animate={{ scale: 1.01 }}
          transition={{ duration: 1.4, ease: LUXURY_EASE }}
          className="absolute inset-0 will-change-transform"
        >
          <SafeImage
            src="/src/assets/images/hero_salon_interior_1796500249744.jpg"
            alt="Irum Khan Salon & Academy luxury interior in Islamabad"
            fallbackTitle="Irum Khan Salon & Academy"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D0C0B]/92 via-[#0D0C0B]/58 to-[#0D0C0B]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0D0C0B]/85 via-transparent to-[#0D0C0B]/30" />
        </motion.div>

        <motion.div
          style={{ opacity: heroContentOpacity }}
          className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-32 pb-14 sm:pb-20 flex flex-col lg:flex-row lg:items-end justify-between gap-10"
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: LUXURY_EASE }}
            className="max-w-2xl space-y-6"
          >
            <p className="text-xs tracking-[0.24em] uppercase text-[#B99A78]">
              Irum Khan Salon &amp; Academy · Islamabad
            </p>
            <h1 className="font-serif-editorial text-5xl sm:text-6xl lg:text-[4.75rem] leading-[1.03] font-normal tracking-tight text-[#F5EFE8] headline-balance">
              Beauty, Refined.
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#E8D5C4] max-w-xl">
              Where artistry meets elegance. Experience beauty, confidence and personalised care at Irum Khan Salon.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="btn-luxury liquid-hover min-h-[48px] px-7 py-3.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap"
              >
                <span className="relative z-10">Book Your Appointment</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/services')}
                className="btn-luxury liquid-hover min-h-[48px] px-6 py-3.5 rounded-xl liquid-glass-dark text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap"
              >
                <span className="relative z-10">Explore Our Services</span>
              </button>
            </div>
          </motion.div>

          {/* Translucent Liquid Glass Salon Hours Panel (Desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.18, ease: LUXURY_EASE }}
            className="hidden lg:block shrink-0"
          >
            <LiquidGlass variant="dark" className="rounded-2xl p-6 w-80 space-y-4">
              <div className="space-y-1">
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#B99A78]">
                  Islamabad Sanctuary
                </p>
                <p className="font-serif-editorial text-xl text-[#F5EFE8]">
                  Salon &amp; Pivot Point Academy
                </p>
              </div>
              <div className="space-y-2.5 text-xs text-[#E8D5C4]/90 border-t border-white/15 pt-3.5 mt-3.5">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-3.5 h-3.5 text-[#B99A78] mt-0.5 shrink-0" />
                  <span className="tabular-nums">
                    Mon – Sun · 11:00 AM – 7:00 PM
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-3.5 h-3.5 text-[#B99A78] mt-0.5 shrink-0" />
                  <span className="leading-relaxed">
                    G-10/4, Islamabad
                  </span>
                </div>
              </div>
            </LiquidGlass>
          </motion.div>
        </motion.div>
      </section>

      {/* Section 2 — Brand Introduction */}
      <section className="relative overflow-hidden bg-[#F5EFE8] text-[#171513] py-20 sm:py-28">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <Reveal className="lg:col-span-7 space-y-6">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Our Philosophy
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
              More Than Beauty. It&apos;s an Experience.
            </h2>
            <p className="text-base leading-relaxed text-[#171513]/80 max-w-2xl">
              At Irum Khan Salon &amp; Academy, beauty is never rushed or formulaic. Every visit is shaped around quiet hospitality, technical precision, and bespoke artistry designed to celebrate your individuality—whether preparing for your wedding day, refreshing your signature hair colour, or stepping away for restorative skin care.
            </p>
            <div className="pt-2">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/about');
                }}
                className="group/link editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase font-medium text-[#171513] pb-1.5 hover:text-[#9B322C] transition-colors"
              >
                <span>Discover Our Story</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-1" />
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.12} className="lg:col-span-5">
            <LiquidGlass
              variant="blush"
              className="rounded-2xl p-8 sm:p-10 transition-transform duration-500 ease-out hover:-translate-y-1"
            >
              <div className="flex flex-col items-center text-center space-y-5">
                <img
                  src="/assets/aistudio/image_4967b36d.png"
                  alt="Irum Khan Salon & Academy official crest"
                  className="w-40 h-40 object-contain transition-transform duration-500 ease-out hover:scale-105"
                />
                <div className="space-y-1.5">
                  <p className="font-serif-editorial text-2xl text-[#171513]">
                    Salon, Spa &amp; Pivot Point Academy
                  </p>
                  <p className="text-xs tracking-[0.16em] uppercase text-[#9B322C]">
                    G-10/4 · Islamabad
                  </p>
                </div>
              </div>
            </LiquidGlass>
          </Reveal>
        </div>
      </section>

      {/* Section 3 — Featured Services */}
      <section className="bg-[#E8D5C4] text-[#171513] py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
                Curated Offerings
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
                Signature Salon &amp; Academy Services
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="group/btn editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase font-medium text-[#171513] pb-1.5 hover:text-[#9B322C] transition-colors self-start md:self-auto"
            >
              <span>View Full Service Menu</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-1" />
            </button>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featuredServices.map((service, idx) => (
              <Reveal key={service.id} delay={idx * 0.08}>
                <ServiceCard
                  service={service}
                  showPrices={settings?.showPrices ?? false}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4 — Signature Experience (Editorial Split with Scroll Parallax) */}
      <section className="bg-[#171513] text-[#F5EFE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 relative min-h-[380px] lg:min-h-[600px] overflow-hidden">
            <ParallaxFrame
              src="/src/assets/images/service_skin_spa_1796500251216.jpg"
              alt="Private spa and facial suite at Irum Khan Salon"
              fallbackTitle="Signature Sanctuary"
              className="w-full h-full min-h-[380px] lg:min-h-[600px]"
              offset={36}
            />
            <div className="pointer-events-none absolute bottom-5 left-5 sm:bottom-7 sm:left-7 z-10">
              <LiquidGlass variant="dark" className="rounded-xl px-4 py-2.5">
                <p className="text-[11px] tracking-[0.16em] uppercase text-[#F5EFE8]">
                  Private Spa Floor · Islamabad
                </p>
              </LiquidGlass>
            </div>
          </div>
          <div className="relative overflow-hidden lg:col-span-6 px-6 sm:px-12 lg:px-16 py-16 sm:py-24 flex flex-col justify-center">
            <LiveAmbientBackground variant="dark" />
            <Reveal delay={0.08} className="relative z-10 space-y-6">
              <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
                The Signature Experience
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance text-[#F5EFE8]">
                Calm Rituals, Unhurried Craftsmanship.
              </h2>
              <p className="text-base leading-relaxed text-[#E8D5C4]/85">
                Step into warm natural textures, private treatment suites, and focused artistry. From multi-hour bridal transformations to tranquil Aquapure and Dermapen facials on our dedicated spa floor, your time with us is intentionally serene.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/book')}
                  data-tone="light"
                  className="btn-luxury liquid-hover min-h-[48px] px-7 py-3.5 rounded-xl bg-[#E8D5C4] text-[#171513] text-xs tracking-[0.18em] uppercase font-medium hover:bg-[#F5EFE8] hover:shadow-lg"
                >
                  <span className="relative z-10">Reserve Your Visit</span>
                </button>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Section 5 — Gallery */}
      <section className="bg-[#F5EFE8] text-[#171513] py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
                Editorial Portfolio
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
                Inside the Salon &amp; Atelier
              </h2>
            </div>

            <div
              onMouseLeave={() => setHoveredGalleryCat(null)}
              className="flex flex-wrap items-center gap-1.5"
            >
              {galleryCategories.map((cat) => {
                const isActive = galleryCategory === cat;
                const isHovered = hoveredGalleryCat === cat && !isActive;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGalleryCategory(cat)}
                    onMouseEnter={() => setHoveredGalleryCat(cat)}
                    data-tone={isActive ? 'dark' : 'light'}
                    className={`relative liquid-hover px-4 py-2 rounded-xl text-xs tracking-[0.14em] uppercase transition-all duration-200 border active:scale-[0.97] ${
                      isActive
                        ? 'text-[#F5EFE8] border-[#171513]'
                        : 'bg-transparent text-[#171513]/75 border-[#171513]/15 hover:border-[#171513]/40 hover:text-[#171513]'
                    }`}
                  >
                    {isHovered && (
                      <motion.span
                        layoutId="home-gallery-hover-glass"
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
                        layoutId="home-gallery-filter"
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
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGallery.map((item, idx) => (
              <motion.button
                key={item.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(idx * 0.05, 0.2),
                  ease: LUXURY_EASE,
                }}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                className={`group liquid-card-hover rounded-3xl text-left bg-white border border-[#171513]/10 overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_46px_-20px_rgba(13,12,11,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9B322C] ${
                  idx === 0 ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div
                  className={`relative overflow-hidden bg-[#171513] ${
                    idx === 0 ? 'aspect-[16/9]' : 'aspect-[4/3]'
                  }`}
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    fallbackTitle={item.title}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0C0B]/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <span className="pointer-events-none absolute bottom-3 right-3 liquid-glass-dark rounded-xl px-3.5 py-1.5 text-[10px] tracking-[0.16em] uppercase text-[#F5EFE8] opacity-0 scale-90 translate-y-2 group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 transition-all duration-300 ease-[cubic-bezier(0.22,1.35,0.36,1)]">
                    Inspect Photo
                  </span>
                </div>
                <div className="p-5 flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-[11px] tracking-[0.16em] uppercase text-[#A99586]">
                      {item.category}
                    </p>
                    <h3 className="font-serif-editorial text-xl text-[#171513] mt-0.5 group-hover:text-[#9B322C] transition-colors">
                      {item.title}
                    </h3>
                  </div>
                  <span className="text-xs tracking-[0.14em] uppercase text-[#9B322C] shrink-0 transition-transform duration-200 group-hover:translate-x-0.5">
                    View
                  </span>
                </div>
              </motion.button>
            ))}
          </div>

          <Reveal className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-6 border-t border-[#171513]/10">
            <p className="text-xs text-[#171513]/65">
              Client work and transformations are curated via Instagram and updated directly through the Salon Admin Portal.
            </p>
            <a
              href={
                settings?.instagramUrl ||
                'https://www.instagram.com/irumkhansalon/'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase font-medium text-[#9B322C] hover:text-[#171513] transition-colors shrink-0"
            >
              <Instagram className="w-4 h-4" />
              <span>Follow {settings?.instagramHandle || '@official.irumkhan'}</span>
            </a>
          </Reveal>
        </div>
      </section>

      {/* Section 6 — Why Choose Us */}
      <section className="relative overflow-hidden bg-[#E8D5C4] text-[#171513] py-20 sm:py-24 border-t border-[#171513]/10">
        <LiveAmbientBackground variant="champagne" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal className="max-w-xl mb-14 space-y-3">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              The Standard
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
              Crafted Around Trust &amp; Precision
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {WHY_PILLARS.map((pillar, idx) => (
              <Reveal
                key={pillar.index}
                delay={idx * 0.08}
                className="pt-6 border-t border-[#171513]/20 space-y-3"
              >
                <span className="font-serif-editorial text-2xl text-[#9B322C] tabular-nums block">
                  {pillar.index}
                </span>
                <h3 className="font-serif-editorial text-2xl text-[#171513]">
                  {pillar.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#171513]/75">
                  {pillar.body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7 — Verified Testimonials */}
      <section className="relative overflow-hidden bg-[#F5EFE8] text-[#171513] py-20 sm:py-24">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal className="max-w-xl mb-12 space-y-3">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Client Reflections
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
              Words From Our Guests
            </h2>
          </Reveal>

          {testimonials.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {testimonials.map((t, idx) => (
                <Reveal key={t.id} delay={idx * 0.08}>
                  <blockquote className="rounded-3xl bg-white border border-[#171513]/10 p-8 flex flex-col justify-between h-full space-y-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_36px_-18px_rgba(13,12,11,0.16)]">
                    <p className="font-serif-editorial text-xl leading-relaxed text-[#171513]">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                    <footer className="pt-4 border-t border-[#171513]/10">
                      <p className="text-sm font-medium text-[#171513]">
                        {t.clientName}
                      </p>
                      <p className="text-xs tracking-[0.12em] uppercase text-[#A99586] mt-0.5">
                        {t.serviceCategory}
                      </p>
                    </footer>
                  </blockquote>
                </Reveal>
              ))}
            </div>
          ) : (
            <Reveal className="liquid-glass-light rounded-2xl p-8 sm:p-12 max-w-3xl space-y-4">
              <p className="text-xs tracking-[0.18em] uppercase text-[#A99586]">
                Verified Reviews Placeholder
              </p>
              <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#171513]">
                Authentic Client Testimonials Coming Soon
              </h3>
              <p className="text-sm leading-relaxed text-[#171513]/75">
                Irum Khan Salon &amp; Academy only publishes genuine, verified feedback submitted by real salon and bridal guests. Salon administrators can add approved client reviews directly from the Staff Portal.
              </p>
            </Reveal>
          )}
        </div>
      </section>

      {/* Section 7B — Irum Khan Rewards Loyalty Showcase */}
      <section className="relative overflow-hidden bg-[#E8D5C4] text-[#171513] py-20 sm:py-24 border-t border-[#171513]/10">
        <LiveAmbientBackground variant="champagne" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <Reveal className="lg:col-span-6 space-y-6">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Customer Loyalty Programme
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
              {loyaltyConfig.programmeName}
            </h2>
            <p className="text-base leading-relaxed text-[#171513]/80 max-w-xl">
              Every salon appointment, bridal transformation, and skin ritual earns points toward complimentary hair treatments, manicures, Aquapure facials, and member-only suite experiences.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-2 border-t border-[#171513]/15">
              <div>
                <p className="font-serif-editorial text-2xl sm:text-3xl text-[#9B322C] tabular-nums">
                  {loyaltyConfig.pointsPerUnit} pts
                </p>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#171513]/70 mt-0.5 tabular-nums">
                  Per PKR {loyaltyConfig.spendUnitAmount.toLocaleString('en-PK')}
                </p>
              </div>
              <div>
                <p className="font-serif-editorial text-2xl sm:text-3xl text-[#171513] tabular-nums">
                  +{loyaltyConfig.welcomeBonusPoints}
                </p>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#171513]/70 mt-0.5">
                  Welcome Gift
                </p>
              </div>
              <div>
                <p className="font-serif-editorial text-2xl sm:text-3xl text-[#171513] tabular-nums">
                  +{loyaltyConfig.birthdayBonusPoints}
                </p>
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#171513]/70 mt-0.5">
                  Birthday Bonus
                </p>
              </div>
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate('/rewards')}
                className="btn-luxury liquid-hover min-h-[48px] px-7 py-3.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap inline-flex items-center gap-2"
              >
                <Award className="w-4 h-4 relative z-10" />
                <span className="relative z-10">Open IK Rewards</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/rewards')}
                className="btn-luxury liquid-hover min-h-[48px] px-6 py-3.5 rounded-xl border border-[#171513]/25 bg-[#F5EFE8]/75 text-[#171513] text-xs tracking-[0.16em] uppercase font-medium whitespace-nowrap"
              >
                <span className="relative z-10">Check Points Balance</span>
              </button>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-6 space-y-4">
            <div className="rounded-3xl bg-[#171513] text-[#F5EFE8] p-6 sm:p-8 shadow-[0_24px_56px_-26px_rgba(13,12,11,0.45)] space-y-5">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] tracking-[0.2em] uppercase text-[#B99A78]">
                    Member Catalogue Highlights
                  </p>
                  <p className="font-serif-editorial text-2xl text-[#F5EFE8] mt-0.5">
                    Complimentary Salon Rewards
                  </p>
                </div>
                <Sparkles className="w-5 h-5 text-[#B99A78] shrink-0" />
              </div>

              <div className="space-y-3">
                {featuredRewards.map((reward) => (
                  <button
                    key={reward.docId}
                    type="button"
                    onClick={() => navigate('/rewards')}
                    className="w-full text-left rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 p-4 flex items-center justify-between gap-4 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] tracking-[0.14em] uppercase text-[#B99A78]">
                        {reward.category}
                      </p>
                      <p className="font-serif-editorial text-lg text-[#F5EFE8] truncate">
                        {reward.title}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs tracking-[0.14em] uppercase text-[#E8D5C4] tabular-nums font-medium">
                      {reward.pointsRequired.toLocaleString()} pts
                    </span>
                  </button>
                ))}
              </div>

              <p className="text-xs text-[#A99586] leading-relaxed">
                Look up your balance anytime using your mobile number or unique IKR Membership ID and generate a verified redemption reference in seconds.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 7C — Complimentary Salon Newsletter */}
      <NewsletterSignup variant="section" source="home" />

      {/* Section 8 — Closing Booking CTA */}
      <section className="relative bg-[#0D0C0B] text-[#F5EFE8] py-24 sm:py-32 overflow-hidden">
        <LiveAmbientBackground variant="dark" />
        <Reveal className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 text-center space-y-6">
          <p className="text-xs tracking-[0.24em] uppercase text-[#B99A78]">
            Reservations
          </p>
          <h2 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] font-normal headline-balance">
            Your Beauty Experience Starts Here.
          </h2>
          <p className="text-base sm:text-lg text-[#E8D5C4]/85 max-w-xl mx-auto">
            Reserve your appointment and let us take care of the details.
          </p>
          <div className="pt-4">
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="btn-luxury liquid-hover min-h-[50px] px-8 py-4 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium"
            >
              <span className="relative z-10">Book Your Appointment</span>
            </button>
          </div>
        </Reveal>
      </section>

      <LightboxModal
        items={filteredGallery}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={(next) => setLightboxIndex(next)}
      />
    </div>
  );
}

import { useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import {
  ArrowRight,
  Award,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SafeImage } from '../components/SafeImage';
import { ServiceCard } from '../components/ServiceCard';
import { LightboxModal } from '../components/LightboxModal';
import { NewsletterSignup } from '../components/NewsletterSignup';
import { INITIAL_LOYALTY_CONFIG } from '../data/loyaltyData';
import {
  buildBranchWhatsAppUrl,
  SALON_BRANCHES,
  SALON_INSTAGRAM_HANDLE,
  SALON_INSTAGRAM_URL,
} from '../data/salonBranches';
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
    title: 'Personal Care for Every Client',
    body: 'Every hair, makeup, and skin appointment begins with a short chat about your features, comfort, and the look you want.',
  },
  {
    index: '02.',
    title: 'Trained to International Standards',
    body: 'Led by Irum Khan with 20+ years of experience and training from France, the USA, Italy, and Germany, plus Pivot Point teaching methods.',
  },
  {
    index: '03.',
    title: 'Two Convenient Branches',
    body: 'Visit us in G-10/4 or F-6 Markaz (Super Market), Islamabad, with separate appointment slots and WhatsApp lines for each branch.',
  },
  {
    index: '04.',
    title: 'Clean Tools & Careful Hygiene',
    body: 'We keep our tools, stations, and treatment rooms clean and follow strict hygiene standards for every guest.',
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
  const minSpend = loyaltyConfig.stampMinSpendPkr || 3000;
  const reward1Count = loyaltyConfig.stampReward1Count || 5;
  const reward1Label =
    loyaltyConfig.stampReward1Label || 'Free hair wash and blow-dry';
  const reward2Count = loyaltyConfig.stampReward2Count || 10;
  const reward2Label =
    loyaltyConfig.stampReward2Label || 'Free manicure or pedicure';

  return (
    <div>
      {/* Section 1 — Hero */}
      <section
        ref={heroRef}
        className="relative min-h-[86vh] lg:min-h-[92vh] flex items-end bg-[#0D0C0B] text-[#F5EFE8] overflow-hidden"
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
            alt="Irum Khan Salon & Academy interior in Islamabad"
            fallbackTitle="Irum Khan Salon & Academy"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0D0C0B]/92 via-[#0D0C0B]/60 to-[#0D0C0B]/25" />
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
            <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
              Irum Khan Salon &amp; Academy ·{' '}
              <span className="whitespace-nowrap">G-10 &amp; F-6 Islamabad</span>
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl lg:text-[4.25rem] leading-[1.06] font-normal tracking-tight text-[#F5EFE8] headline-balance">
              Hair and skin experts you can trust in Islamabad.
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#E8D5C4] max-w-xl">
              Haircuts, hair colour, bridal and party makeup, facials, nails, and Pivot Point Academy courses at our G-10 and F-6 branches.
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
                <span className="relative z-10">View Services</span>
              </button>
            </div>
          </motion.div>

          {/* Two Branches Panel (Desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.18, ease: LUXURY_EASE }}
            className="hidden lg:block shrink-0"
          >
            <LiquidGlass variant="dark" className="rounded-2xl p-6 w-80 space-y-4">
              <div className="space-y-1">
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#B99A78]">
                  Two Islamabad Branches
                </p>
                <p className="font-serif-editorial text-xl text-[#F5EFE8]">
                  Salon &amp; Pivot Point Academy
                </p>
              </div>
              <div className="space-y-3 text-xs text-[#E8D5C4]/90 border-t border-white/15 pt-3.5">
                {SALON_BRANCHES.map((branch) => (
                  <div key={branch.id} className="space-y-1">
                    <p className="font-medium text-[#F5EFE8] flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#B99A78] shrink-0" />
                        {branch.shortName}
                      </span>
                      <span className="text-[#B99A78] tabular-nums inline-flex items-center gap-1">
                        <Star className="w-3 h-3 fill-[#B99A78] text-[#B99A78]" />
                        {branch.googleRating} ({branch.googleReviewCount})
                      </span>
                    </p>
                    <a
                      href={buildBranchWhatsAppUrl(branch.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#E8D5C4]/80 hover:text-[#F5EFE8] tabular-nums"
                    >
                      <MessageCircle className="w-3 h-3 text-[#25D366]" />
                      WhatsApp {branch.whatsappDisplay}
                    </a>
                  </div>
                ))}
              </div>
            </LiquidGlass>
          </motion.div>
        </motion.div>
      </section>

      {/* Section 2 — Meet Irum Khan (Short Summary) */}
      <section className="relative overflow-hidden bg-[#F5EFE8] text-[#171513] py-20 sm:py-28">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <Reveal className="lg:col-span-7 space-y-6">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Meet Irum Khan
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
              20+ Years of Experience in Hair, Skin &amp; Makeup
            </h2>
            <p className="text-base leading-relaxed text-[#171513]/80 max-w-2xl">
              Irum Khan is a cosmetologist and head teacher with over 20 years of experience. She trained in France in makeup and skin massage, and in the USA, Italy, and Germany in hair. She has also trained Unilever staff.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-6">
              <a
                href="/about"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/about');
                }}
                className="group/link editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase font-medium text-[#171513] pb-1.5 hover:text-[#9B322C] transition-colors"
              >
                <span>Meet Irum Khan</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/link:translate-x-1" />
              </a>
              <a
                href="/academy"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/academy');
                }}
                className="group/link editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase font-medium text-[#9B322C] pb-1.5 hover:text-[#171513] transition-colors"
              >
                <span>Explore Pivot Point Academy</span>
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
                {settings?.irumPhotoUrl ? (
                  <SafeImage
                    src={settings.irumPhotoUrl}
                    alt="Irum Khan, founder and head teacher"
                    className="w-44 h-44 object-cover rounded-2xl border border-[#171513]/10"
                  />
                ) : (
                  <img
                    src="/assets/aistudio/image_4967b36d.png"
                    alt="Irum Khan Salon & Academy crest"
                    className="w-40 h-40 object-contain transition-transform duration-500 ease-out hover:scale-105"
                  />
                )}
                <div className="space-y-1.5">
                  <p className="font-serif-editorial text-2xl text-[#171513]">
                    Salon &amp; Pivot Point Academy
                  </p>
                  <p className="text-xs tracking-[0.16em] uppercase text-[#9B322C]">
                    G-10/4 &amp; F-6 Markaz · Islamabad
                  </p>
                </div>
              </div>
            </LiquidGlass>
          </Reveal>
        </div>
      </section>

      {/* Section 2B — Two Branches */}
      <section className="bg-[#171513] text-[#F5EFE8] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
                Our Locations
              </p>
              <h2 className="font-serif-editorial text-3xl sm:text-5xl font-normal headline-balance">
                Visit Our G-10 or F-6 Branch
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#B99A78] hover:text-[#F5EFE8] self-start md:self-auto"
            >
              <span>Maps &amp; Contact Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SALON_BRANCHES.map((branch) => (
              <div
                key={branch.id}
                className="rounded-2xl bg-white/5 border border-white/12 p-6 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif-editorial text-3xl text-[#F5EFE8]">
                      {branch.shortName} Branch
                    </h3>
                    <a
                      href={branch.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs text-[#E8D5C4] hover:bg-white/15 tabular-nums"
                    >
                      <Star className="w-3.5 h-3.5 fill-[#B99A78] text-[#B99A78]" />
                      <span>
                        {branch.googleRating} ({branch.googleReviewCount} Google reviews)
                      </span>
                    </a>
                  </div>
                  <p className="text-sm text-[#E8D5C4]/90 leading-relaxed flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#B99A78] shrink-0 mt-0.5" />
                    <span>{branch.address}</span>
                  </p>
                  <p className="text-xs text-[#A99586]">
                    Google rating checked {branch.googleRatingCheckedDate}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/10">
                  <a
                    href={buildBranchWhatsAppUrl(branch.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1D6F4C] text-white text-xs font-semibold tracking-[0.06em] hover:bg-[#15573B] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp {branch.whatsappDisplay}</span>
                  </a>
                  {branch.phoneDisplay && branch.phoneTelHref && (
                    <a
                      href={branch.phoneTelHref}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-white/25 text-[#F5EFE8] text-xs font-medium hover:bg-white/10 transition-colors tabular-nums"
                    >
                      <Phone className="w-4 h-4 text-[#B99A78]" />
                      <span>Call {branch.phoneDisplay}</span>
                    </a>
                  )}
                  <a
                    href={branch.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 py-2 text-xs text-[#B99A78] hover:text-[#F5EFE8] underline underline-offset-4"
                  >
                    <span>Map</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3 — Featured Services */}
      <section className="bg-[#E8D5C4] text-[#171513] py-20 sm:py-28">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
                Popular Services
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
                Hair, Makeup, Skin &amp; Nails
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/services')}
              className="group/btn editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.18em] uppercase font-medium text-[#171513] pb-1.5 hover:text-[#9B322C] transition-colors self-start md:self-auto"
            >
              <span>See All Services</span>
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

      {/* Section 4 — Salon Experience Split */}
      <section className="bg-[#171513] text-[#F5EFE8]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 relative min-h-[360px] lg:min-h-[560px] overflow-hidden">
            <ParallaxFrame
              src="/src/assets/images/service_skin_spa_1796500251216.jpg"
              alt="Facial and skin treatment room at Irum Khan Salon"
              fallbackTitle="Skin & Facials"
              className="w-full h-full min-h-[360px] lg:min-h-[560px]"
              offset={36}
            />
          </div>
          <div className="relative overflow-hidden lg:col-span-6 px-6 sm:px-12 lg:px-16 py-16 sm:py-24 flex flex-col justify-center">
            <LiveAmbientBackground variant="dark" />
            <Reveal delay={0.08} className="relative z-10 space-y-6">
              <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
                Relaxed, Careful Service
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance text-[#F5EFE8]">
                Calm Care, Clean Rooms &amp; Honest Advice.
              </h2>
              <p className="text-base leading-relaxed text-[#E8D5C4]/85">
                Whether you are coming in for a haircut and blow-dry, a bridal trial, hair colour, or an Aquapure or Dermapen facial, our team listens first and works carefully so you leave feeling confident.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/book')}
                  data-tone="light"
                  className="btn-luxury liquid-hover min-h-[48px] px-7 py-3.5 rounded-xl bg-[#E8D5C4] text-[#171513] text-xs tracking-[0.18em] uppercase font-medium hover:bg-[#F5EFE8] hover:shadow-lg"
                >
                  <span className="relative z-10">Book Your Visit</span>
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
                Gallery
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
                Inside the Salon &amp; Our Work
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
                    className={`relative liquid-hover min-h-[40px] px-4 py-2 rounded-xl text-xs tracking-[0.14em] uppercase transition-all duration-200 border active:scale-[0.97] ${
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
                    View Photo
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
            <p className="text-xs text-[#171513]/70">
              See more of our daily hair, skin, and bridal work on Instagram.
            </p>
            <a
              href={settings?.instagramUrl || SALON_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="editorial-link-underline inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase font-medium text-[#9B322C] hover:text-[#171513] transition-colors shrink-0"
            >
              <Instagram className="w-4 h-4" />
              <span>Follow {SALON_INSTAGRAM_HANDLE}</span>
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
              Why Clients Choose Us
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
              Experience You Can Rely On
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

      {/* Section 7 — Google Ratings & Verified Client Reviews */}
      <section className="relative overflow-hidden bg-[#F5EFE8] text-[#171513] py-20 sm:py-24">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <Reveal className="max-w-2xl space-y-3">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Client Reviews
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
              Rated by Clients Across Islamabad
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SALON_BRANCHES.map((branch) => (
              <a
                key={branch.id}
                href={branch.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-3xl bg-white border border-[#171513]/10 p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 hover:border-[#9B322C]/40 transition-colors"
              >
                <div className="space-y-1.5">
                  <p className="text-xs tracking-[0.16em] uppercase text-[#9B322C]">
                    Google Reviews · {branch.shortName}
                  </p>
                  <p className="font-serif-editorial text-3xl text-[#171513] tabular-nums">
                    {branch.googleRating} / 5 Stars
                  </p>
                  <p className="text-sm text-[#171513]/70">
                    Based on {branch.googleReviewCount} Google reviews (checked {branch.googleRatingCheckedDate})
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0" aria-label={`${branch.googleRating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-5 h-5 ${
                        star <= Math.round(branch.googleRating)
                          ? 'fill-[#B99A78] text-[#B99A78]'
                          : 'text-[#171513]/20'
                      }`}
                    />
                  ))}
                </div>
              </a>
            ))}
          </div>

          {testimonials.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
              {testimonials.map((t, idx) => (
                <Reveal key={t.id} delay={idx * 0.08}>
                  <blockquote className="rounded-3xl bg-white border border-[#171513]/10 p-8 flex flex-col justify-between h-full space-y-6">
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
          )}
        </div>
      </section>

      {/* Section 7B — Digital Stamp Card Showcase */}
      <section className="relative overflow-hidden bg-[#E8D5C4] text-[#171513] py-20 sm:py-24 border-t border-[#171513]/10">
        <LiveAmbientBackground variant="champagne" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <Reveal className="lg:col-span-6 space-y-6">
            <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
              Digital Stamp Card
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl leading-[1.08] font-normal headline-balance">
              Simple Rewards Every Time You Visit
            </h2>
            <p className="text-base leading-relaxed text-[#171513]/80 max-w-xl">
              Collect 1 stamp for every paid visit of PKR {minSpend.toLocaleString('en-PK')} or more at either our G-10 or F-6 branch.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#171513]/15">
              <div>
                <p className="font-serif-editorial text-3xl text-[#9B322C] tabular-nums">
                  {reward1Count} Stamps
                </p>
                <p className="text-sm text-[#171513]/80 mt-0.5">{reward1Label}</p>
              </div>
              <div>
                <p className="font-serif-editorial text-3xl text-[#171513] tabular-nums">
                  {reward2Count} Stamps
                </p>
                <p className="text-sm text-[#171513]/80 mt-0.5">{reward2Label}</p>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/rewards')}
                className="btn-luxury liquid-hover min-h-[48px] px-7 py-3.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium whitespace-nowrap inline-flex items-center gap-2"
              >
                <Award className="w-4 h-4 relative z-10" />
                <span className="relative z-10">View Stamp Card</span>
              </button>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-6">
            <div className="rounded-3xl bg-[#171513] text-[#F5EFE8] p-6 sm:p-8 shadow-[0_24px_56px_-26px_rgba(13,12,11,0.45)] space-y-6">
              <div className="border-b border-white/10 pb-4">
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#B99A78]">
                  Irum Khan Salon &amp; Academy
                </p>
                <p className="font-serif-editorial text-2xl sm:text-3xl text-[#F5EFE8] mt-1">
                  Your {reward2Count}-Stamp Card
                </p>
              </div>

              <div className="grid grid-cols-5 gap-3">
                {Array.from({ length: reward2Count }, (_, i) => {
                  const num = i + 1;
                  const isMilestone = num === reward1Count || num === reward2Count;
                  return (
                    <div
                      key={num}
                      className={`aspect-square rounded-2xl border flex flex-col items-center justify-center text-center p-1 ${
                        isMilestone
                          ? 'border-[#B99A78] bg-[#B99A78]/20 text-[#F5EFE8]'
                          : 'border-white/15 bg-white/5 text-[#A99586]'
                      }`}
                    >
                      <span className="font-serif-editorial text-lg sm:text-xl tabular-nums">
                        {num}
                      </span>
                      {isMilestone && (
                        <span className="text-[9px] uppercase tracking-[0.08em] text-[#B99A78]">
                          Gift
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-[#A99586] leading-relaxed">
                Ask reception at G-10 or F-6 to stamp your card after every paid visit of PKR {minSpend.toLocaleString('en-PK')} or more.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Section 7C — Newsletter */}
      <NewsletterSignup variant="section" source="home" />

      {/* Section 8 — Closing Booking CTA */}
      <section className="relative bg-[#0D0C0B] text-[#F5EFE8] py-24 sm:py-32 overflow-hidden">
        <LiveAmbientBackground variant="dark" />
        <Reveal className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 text-center space-y-6">
          <p className="text-xs tracking-[0.24em] uppercase text-[#B99A78]">
            Book Online or on WhatsApp
          </p>
          <h2 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] font-normal headline-balance">
            Ready for Your Next Visit?
          </h2>
          <p className="text-base sm:text-lg text-[#E8D5C4]/85 max-w-xl mx-auto">
            Pick your G-10 or F-6 branch, choose your service, and book your time in minutes.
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

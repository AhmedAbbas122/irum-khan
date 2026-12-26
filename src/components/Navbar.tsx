import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { LUXURY_EASE } from './MotionPrimitives';

export function Navbar() {
  const { currentPath, navigate, data } = useSalon();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredLink, setHoveredLink] = useState<string | null>(null);

  const hasProducts = Boolean(data?.products && data.products.length > 0);
  const navLinks = [
    { label: 'Meet Irum Khan', shortLabel: 'Meet Irum', path: '/about' },
    { label: 'Services', shortLabel: 'Services', path: '/services' },
    { label: 'Academy', shortLabel: 'Academy', path: '/academy' },
    ...(hasProducts
      ? [{ label: 'Products', shortLabel: 'Products', path: '/products' }]
      : []),
    { label: 'Gifts', shortLabel: 'Gifts', path: '/gifts' },
    { label: 'Rewards', shortLabel: 'Rewards', path: '/rewards' },
    { label: 'Gallery', shortLabel: 'Gallery', path: '/gallery' },
    { label: 'Contact', shortLabel: 'Contact', path: '/contact' },
  ];

  const isHeroDark = currentPath === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNav = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(path);
  };

  const isFloatingGlass = scrolled && !mobileOpen;

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ease-out print:hidden ${
          isFloatingGlass ? 'md:px-6 md:pt-3' : ''
        }`}
      >
        <div
          className={`mx-auto transition-all duration-300 ease-out ${
            isFloatingGlass
              ? 'max-w-7xl liquid-glass-light md:rounded-2xl text-[#171513]'
              : isHeroDark && !mobileOpen
                ? 'max-w-full bg-gradient-to-b from-[#0D0C0B]/60 to-transparent text-[#F5EFE8]'
                : 'max-w-full bg-[#F5EFE8]/90 backdrop-blur-lg text-[#171513]'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-[72px] flex items-center justify-between gap-4">
            {/* Brand Wordmark */}
            <a
              href="/"
              onClick={(e) => handleNav(e, '/')}
              className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A78]"
            >
              <img
                src="/assets/aistudio/image_4967b36d.png"
                alt="Irum Khan Salon & Academy mark"
                className="w-8 h-8 object-cover rounded-sm shrink-0 transition-transform duration-300 ease-out group-hover:scale-105"
              />
              <span className="font-serif-editorial text-lg sm:text-xl md:text-2xl tracking-[0.12em] uppercase font-medium">
                Irum Khan
              </span>
            </a>

            {/* Primary Navigation */}
            <nav
              aria-label="Primary Navigation"
              onMouseLeave={() => setHoveredLink(null)}
              className="hidden md:flex items-center gap-1 lg:gap-2.5 text-[11px] lg:text-xs tracking-[0.12em] lg:tracking-[0.14em] uppercase font-medium"
            >
              {navLinks.map((link) => {
                const active =
                  currentPath === link.path ||
                  (link.path === '/about' &&
                    currentPath === '/meet-irum-khan') ||
                  (link.path === '/services' &&
                    currentPath.startsWith('/services/'));
                const isHovered = hoveredLink === link.path;
                return (
                  <a
                    key={link.path}
                    href={link.path}
                    aria-label={link.label}
                    onClick={(e) => handleNav(e, link.path)}
                    onMouseEnter={() => setHoveredLink(link.path)}
                    onFocus={() => setHoveredLink(link.path)}
                    onBlur={() => setHoveredLink(null)}
                    data-active={active ? 'true' : 'false'}
                    data-tone={
                      isHeroDark && !isFloatingGlass ? 'dark' : 'light'
                    }
                    className={`relative liquid-hover rounded-xl whitespace-nowrap shrink-0 px-2.5 lg:px-3 py-1.5 transition-colors duration-200 ${
                      active
                        ? isHeroDark && !isFloatingGlass
                          ? 'text-[#E8D5C4]'
                          : 'text-[#9B322C]'
                        : 'hover:opacity-95'
                    }`}
                  >
                    {isHovered && (
                      <motion.span
                        layoutId="navbar-liquid-hover"
                        transition={{
                          type: 'spring',
                          stiffness: 430,
                          damping: 30,
                          mass: 0.72,
                        }}
                        className={`pointer-events-none absolute inset-0 z-0 rounded-xl ${
                          isHeroDark && !isFloatingGlass
                            ? 'liquid-glass-dark'
                            : 'liquid-glass-light'
                        }`}
                      />
                    )}
                    <span className="relative z-10 xl:hidden">
                      {link.shortLabel}
                    </span>
                    <span className="relative z-10 hidden xl:inline">
                      {link.label}
                    </span>
                  </a>
                );
              })}
            </nav>

            {/* Primary Action + Mobile Menu Trigger */}
            <div className="flex items-center gap-2.5 shrink-0">
              <a
                href="/book"
                onClick={(e) => handleNav(e, '/book')}
                className="btn-luxury liquid-hover hidden sm:inline-flex items-center justify-center px-4 lg:px-5 py-2.5 rounded-xl text-[11px] lg:text-xs tracking-[0.14em] uppercase font-medium liquid-glass-crimson text-[#F5EFE8] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A78]"
              >
                <span className="relative z-10">Book Now</span>
              </a>
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-label={
                  mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
                }
                aria-expanded={mobileOpen}
                className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B99A78]"
              >
                {mobileOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="fixed inset-0 z-30 bg-[#0D0C0B]/95 backdrop-blur-2xl text-[#F5EFE8] pt-24 pb-10 px-6 flex flex-col justify-between overflow-y-auto md:hidden"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile Navigation">
              {[{ label: 'Home', path: '/' }, ...navLinks].map((link, idx) => (
                <motion.a
                  key={link.path}
                  href={link.path}
                  onClick={(e) => handleNav(e, link.path)}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.3,
                    delay: idx * 0.035,
                    ease: LUXURY_EASE,
                  }}
                  className={`py-3 min-h-[44px] flex items-center border-b border-white/10 font-serif-editorial text-2xl tracking-wide active:opacity-70 transition-opacity ${
                    currentPath === link.path ||
                    (link.path === '/about' &&
                      currentPath === '/meet-irum-khan')
                      ? 'text-[#B99A78]'
                      : ''
                  }`}
                >
                  {link.label}
                </motion.a>
              ))}
            </nav>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.2, ease: LUXURY_EASE }}
              className="pt-6"
            >
              <a
                href="/book"
                onClick={(e) => handleNav(e, '/book')}
                className="btn-luxury liquid-hover w-full min-h-[48px] rounded-xl flex items-center justify-center px-6 py-3.5 liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.18em] uppercase font-medium"
              >
                <span className="relative z-10">Book Your Appointment</span>
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

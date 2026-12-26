import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { SafeImage } from './SafeImage';

export const LUXURY_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function Reveal({
  children,
  className = '',
  delay = 0,
  y = 18,
}: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ParallaxFrameProps {
  src: string;
  alt: string;
  fallbackTitle?: string;
  className?: string;
  imgClassName?: string;
  offset?: number;
}

export function ParallaxFrame({
  src,
  alt,
  fallbackTitle,
  className = '',
  imgClassName = '',
  offset = 32,
}: ParallaxFrameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`}>
      <motion.div
        style={{ y }}
        className="w-full h-[116%] -mt-[8%] will-change-transform"
      >
        <SafeImage
          src={src}
          alt={alt}
          fallbackTitle={fallbackTitle}
          className={`w-full h-full object-cover ${imgClassName}`}
        />
      </motion.div>
    </div>
  );
}

interface LiquidGlassProps {
  children: React.ReactNode;
  variant?: 'dark' | 'light' | 'blush' | 'crimson';
  className?: string;
}

export function LiquidGlass({
  children,
  variant = 'dark',
  className = '',
}: LiquidGlassProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const variantClass =
    variant === 'light'
      ? 'liquid-glass-light'
      : variant === 'blush'
        ? 'liquid-glass-blush'
        : variant === 'crimson'
          ? 'liquid-glass-crimson'
          : 'liquid-glass-dark';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--lx', `${x.toFixed(1)}px`);
    el.style.setProperty('--ly', `${y.toFixed(1)}px`);
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      className={`${variantClass} liquid-sheen-layer ${className}`}
    >
      <div className="relative z-[2]">{children}</div>
    </div>
  );
}

interface LiveAmbientBackgroundProps {
  variant?: 'dark' | 'light' | 'champagne';
  className?: string;
}

export function LiveAmbientBackground({
  variant = 'dark',
  className = '',
}: LiveAmbientBackgroundProps) {
  if (variant === 'light') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      >
        <div
          className="live-ambient-orb-1 absolute -top-1/3 -left-1/4 w-[62vw] max-w-[720px] aspect-square rounded-full blur-3xl opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(232,213,196,0.72) 0%, rgba(246,226,225,0.34) 48%, transparent 74%)',
          }}
        />
        <div
          className="live-ambient-orb-2 absolute -bottom-1/3 -right-1/4 w-[58vw] max-w-[680px] aspect-square rounded-full blur-3xl opacity-70"
          style={{
            background:
              'radial-gradient(circle, rgba(185,154,120,0.22) 0%, rgba(246,226,225,0.26) 46%, transparent 74%)',
          }}
        />
        <div
          className="live-ambient-ribbon absolute inset-x-[-10%] top-[18%] h-[44%] blur-2xl"
          style={{
            background:
              'linear-gradient(108deg, transparent 10%, rgba(255,252,248,0.68) 48%, rgba(232,213,196,0.36) 72%, transparent 92%)',
          }}
        />
      </div>
    );
  }

  if (variant === 'champagne') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      >
        <div
          className="live-ambient-orb-1 absolute -top-1/3 right-[-15%] w-[60vw] max-w-[700px] aspect-square rounded-full blur-3xl opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(245,239,232,0.78) 0%, rgba(246,226,225,0.35) 50%, transparent 74%)',
          }}
        />
        <div
          className="live-ambient-orb-2 absolute -bottom-1/3 left-[-15%] w-[56vw] max-w-[660px] aspect-square rounded-full blur-3xl opacity-70"
          style={{
            background:
              'radial-gradient(circle, rgba(185,154,120,0.28) 0%, rgba(155,50,44,0.08) 48%, transparent 76%)',
          }}
        />
        <div
          className="live-ambient-ribbon absolute inset-x-[-12%] top-[24%] h-[42%] blur-2xl"
          style={{
            background:
              'linear-gradient(115deg, transparent 8%, rgba(255,250,245,0.55) 45%, rgba(185,154,120,0.18) 74%, transparent 94%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="live-ambient-orb-1 absolute -top-1/2 -left-1/4 w-[65vw] max-w-[780px] aspect-square rounded-full blur-3xl opacity-80"
        style={{
          background:
            'radial-gradient(circle, rgba(185,154,120,0.26) 0%, rgba(155,50,44,0.14) 45%, transparent 74%)',
        }}
      />
      <div
        className="live-ambient-orb-2 absolute -bottom-1/2 -right-1/4 w-[60vw] max-w-[740px] aspect-square rounded-full blur-3xl opacity-75"
        style={{
          background:
            'radial-gradient(circle, rgba(155,50,44,0.22) 0%, rgba(232,213,196,0.12) 48%, transparent 74%)',
        }}
      />
      <div
        className="live-ambient-ribbon absolute inset-x-[-12%] top-[15%] h-[52%] blur-2xl"
        style={{
          background:
            'linear-gradient(112deg, transparent 10%, rgba(185,154,120,0.14) 46%, rgba(232,213,196,0.09) 70%, transparent 92%)',
        }}
      />
    </div>
  );
}

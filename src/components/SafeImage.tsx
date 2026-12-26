import { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative overflow-hidden flex flex-col items-center justify-center bg-[#12100E] text-[#E8D5C4] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          aria-hidden="true"
          className="live-ambient-orb-1 pointer-events-none absolute -top-1/2 -left-1/3 w-[120%] aspect-square rounded-full blur-2xl opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(185,154,120,0.28) 0%, rgba(155,50,44,0.16) 46%, transparent 74%)',
          }}
        />
        <div
          aria-hidden="true"
          className="live-ambient-orb-2 pointer-events-none absolute -bottom-1/2 -right-1/3 w-[110%] aspect-square rounded-full blur-2xl opacity-70"
          style={{
            background:
              'radial-gradient(circle, rgba(155,50,44,0.22) 0%, rgba(232,213,196,0.14) 48%, transparent 74%)',
          }}
        />
        <div className="relative z-10 flex flex-col items-center">
          <Sparkles className="w-6 h-6 text-[#B99A78] mb-3" strokeWidth={1.25} />
          <span className="font-serif-editorial text-lg tracking-wide text-[#F5EFE8]">
            {fallbackTitle || 'Irum Khan Salon & Academy'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

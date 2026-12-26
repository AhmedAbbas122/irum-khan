import { ArrowRight } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { formatServicePrice } from '../lib/api';
import type { SalonService } from '../types';
import { SafeImage } from './SafeImage';

interface ServiceCardProps {
  service: SalonService;
  showPrices: boolean;
}

export function ServiceCard({ service, showPrices }: ServiceCardProps) {
  const { navigate } = useSalon();

  const priceLabel = formatServicePrice(
    service.priceAmount,
    service.priceDisplay,
    showPrices,
    service.slug,
  );
  const durationLabel =
    service.durationConfirmed && service.durationMinutes
      ? `${service.durationMinutes} min`
      : 'By consultation';

  return (
    <article className="group liquid-card-hover rounded-3xl overflow-hidden bg-[#F5EFE8] border border-[#171513]/10 flex flex-col justify-between hover:-translate-y-1 hover:border-[#171513]/25 hover:shadow-[0_18px_40px_-20px_rgba(13,12,11,0.22)]">
      <div>
        <a
          href={`/services/${service.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/services/${service.slug}`);
          }}
          className="block relative aspect-[4/3] overflow-hidden bg-[#171513]"
        >
          <SafeImage
            src={service.imageUrl}
            alt={service.name}
            fallbackTitle={service.name}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05] will-change-transform"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0C0B]/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <span className="pointer-events-none absolute bottom-3 right-3 liquid-glass-dark rounded-xl px-3.5 py-1.5 text-[10px] tracking-[0.16em] uppercase text-[#F5EFE8] opacity-0 translate-y-2 scale-90 group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 transition-all duration-300 ease-[cubic-bezier(0.22,1.35,0.36,1)]">
            View Details
          </span>
        </a>

        <div className="p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2 text-xs tracking-[0.12em] uppercase text-[#A99586]">
            <span>{service.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{durationLabel}</span>
          </div>

          <h3 className="font-serif-editorial text-2xl sm:text-[1.75rem] leading-snug text-[#171513]">
            <a
              href={`/services/${service.slug}`}
              onClick={(e) => {
                e.preventDefault();
                navigate(`/services/${service.slug}`);
              }}
              className="hover:text-[#9B322C] transition-colors duration-200"
            >
              {service.name}
            </a>
          </h3>

          <p className="text-sm leading-relaxed text-[#171513]/75">
            {service.shortDescription}
          </p>
        </div>
      </div>

      <div className="px-6 sm:px-7 pb-6 sm:pb-7 pt-4 border-t border-[#171513]/10 flex items-center justify-between gap-4">
        <span className="text-xs font-medium text-[#171513]/80 tabular-nums">
          {priceLabel}
        </span>

        <div className="flex items-center gap-4 shrink-0">
          <a
            href={`/services/${service.slug}`}
            onClick={(e) => {
              e.preventDefault();
              navigate(`/services/${service.slug}`);
            }}
            className="editorial-link-underline text-xs tracking-[0.14em] uppercase text-[#171513]/70 hover:text-[#171513] transition-colors whitespace-nowrap"
          >
            Explore
          </a>
          <button
            type="button"
            onClick={() =>
              navigate('/book', { preselectedServiceSlug: service.slug })
            }
            data-tone="light"
            className="group/btn btn-luxury liquid-hover liquid-glass-blush rounded-xl px-3.5 py-2 inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase font-medium text-[#9B322C] hover:text-[#171513] whitespace-nowrap"
          >
            <span className="relative z-10">Book Now</span>
            <ArrowRight className="w-3.5 h-3.5 relative z-10 transition-transform duration-200 group-hover/btn:translate-x-1" />
          </button>
        </div>
      </div>
    </article>
  );
}

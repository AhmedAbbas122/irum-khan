import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import {
  LUXURY_EASE,
  LiquidGlass,
  LiveAmbientBackground,
  ParallaxFrame,
  Reveal,
} from '../components/MotionPrimitives';

export function AboutPage() {
  const { data, navigate } = useSalon();
  const settings = data?.settings;
  const staff = data?.staff || [];

  return (
    <div className="pt-20">
      <section className="bg-[#171513] text-[#F5EFE8] py-20 sm:py-28 overflow-hidden">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="lg:col-span-7 space-y-5"
          >
            <p className="text-xs tracking-[0.22em] uppercase text-[#B99A78]">
              About Us
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] font-normal headline-balance">
              Artistry, Education &amp; Calm Hospitality.
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#E8D5C4]/85 max-w-2xl">
              Irum Khan Salon &amp; Academy brings together a luxury beauty sanctuary and an accredited Pivot Point International academy in Islamabad—uniting disciplined technical craft with deeply personalised care.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1, ease: LUXURY_EASE }}
            className="lg:col-span-5"
          >
            <ParallaxFrame
              src="/src/assets/images/hero_salon_interior_1796500249744.jpg"
              alt="Irum Khan Salon & Academy interior"
              className="aspect-[4/3] rounded-3xl border border-white/10 shadow-2xl"
              offset={20}
            />
          </motion.div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#F5EFE8] text-[#171513] py-20 sm:py-24">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <Reveal className="lg:col-span-6 space-y-5">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
              Salon &amp; Pivot Point Academy
            </p>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl leading-tight">
              A Sanctuary Built Around Every Detail
            </h2>
            <p className="text-base leading-relaxed text-[#171513]/80">
              Located at {settings?.address || '3C, Centre Power Market, Street 41, G-10/4, Islamabad'}, our salon is thoughtfully organised across dedicated styling stations, bridal preparation areas, and a quiet spa floor for facials, Aquapure, Dermapen, and skin rituals.
            </p>
            <p className="text-base leading-relaxed text-[#171513]/80">
              Alongside client services, our Pivot Point International affiliated academy trains aspiring hairdressers, colourists, makeup artists, and aestheticians through structured, hands-on curriculum.
            </p>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-6">
            <LiquidGlass variant="light" className="rounded-2xl p-8 sm:p-10 space-y-6">
              <h3 className="font-serif-editorial text-3xl text-[#171513]">
                Our Specialists
              </h3>
              {staff.length > 0 ? (
                <div className="divide-y divide-[#171513]/15 mt-6">
                  {staff.map((member) => (
                    <div key={member.id} className="py-4 first:pt-0 last:pb-0 space-y-1">
                      <p className="font-serif-editorial text-2xl text-[#171513]">
                        {member.name}
                      </p>
                      <p className="text-xs tracking-[0.14em] uppercase text-[#9B322C]">
                        {member.role} · {member.specialties}
                      </p>
                      {member.bio && (
                        <p className="text-sm text-[#171513]/75 pt-1">
                          {member.bio}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-[#171513]/75 mt-5">
                  Individual artist profiles are curated directly by salon management via the Admin Dashboard. Appointments booked online are thoughtfully matched with our specialist team.
                </p>
              )}

              <div className="pt-6">
                <button
                  type="button"
                  onClick={() => navigate('/book')}
                  className="group/btn inline-flex items-center gap-2 px-6 py-3.5 rounded-xl liquid-glass-crimson liquid-hover text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium"
                >
                  <span className="relative z-10">Schedule a Consultation</span>
                  <ArrowRight className="w-4 h-4 relative z-10 transition-transform duration-200 group-hover/btn:translate-x-1" />
                </button>
              </div>
            </LiquidGlass>
          </Reveal>
        </div>
      </section>
    </div>
  );
}

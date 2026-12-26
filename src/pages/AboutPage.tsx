import { motion } from 'motion/react';
import { ArrowRight, GraduationCap, Instagram, PlayCircle } from 'lucide-react';
import { useSalon } from '../context/SalonContext';
import { SafeImage } from '../components/SafeImage';
import {
  SALON_INSTAGRAM_HANDLE,
  SALON_INSTAGRAM_URL,
} from '../data/salonBranches';
import {
  LUXURY_EASE,
  LiquidGlass,
  LiveAmbientBackground,
  Reveal,
} from '../components/MotionPrimitives';

function toSafeEmbedUrl(raw: string): { kind: 'video' | 'iframe'; src: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return { kind: 'video', src: trimmed };
  }
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtube.com')) {
      const vid = parsed.searchParams.get('v');
      if (vid) return { kind: 'iframe', src: `https://www.youtube.com/embed/${vid}` };
      if (parsed.pathname.startsWith('/embed/')) return { kind: 'iframe', src: trimmed };
    }
    if (host === 'youtu.be') {
      const vid = parsed.pathname.replace(/^\//, '');
      if (vid) return { kind: 'iframe', src: `https://www.youtube.com/embed/${vid}` };
    }
    if (host.includes('vimeo.com')) {
      const id = parsed.pathname.split('/').filter(Boolean).pop();
      if (id && /^[0-9]+$/.test(id)) {
        return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function AboutPage() {
  const { data, navigate } = useSalon();
  const settings = data?.settings;
  const staff = data?.staff || [];

  const irumPhotoUrl = settings?.irumPhotoUrl?.trim() || '';
  const irumVideo = toSafeEmbedUrl(settings?.irumVideoUrl || '');
  const irumIgHandle = settings?.irumInstagramHandle?.trim() || '';
  const irumIgUrl = settings?.irumInstagramUrl?.trim() || '';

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
              Meet Irum Khan
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] font-normal headline-balance">
              Cosmetologist, Head Teacher &amp; Founder
            </h1>
            <p className="text-base sm:text-lg leading-relaxed text-[#E8D5C4]/85 max-w-2xl">
              Irum Khan brings more than 20 years of hands-on experience in hair, skin, and makeup, leading both our Islamabad salon branches and Pivot Point Academy training.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="btn-luxury liquid-hover min-h-[48px] inline-flex items-center gap-2 px-6 py-3.5 rounded-xl liquid-glass-crimson text-[#F5EFE8] text-xs tracking-[0.16em] uppercase font-medium"
              >
                <span className="relative z-10">Book an Appointment</span>
                <ArrowRight className="w-4 h-4 relative z-10" />
              </button>
              <a
                href={settings?.instagramUrl || SALON_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 text-[#F5EFE8] text-xs tracking-[0.14em] uppercase hover:bg-white/10 transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#B99A78]" />
                <span>{SALON_INSTAGRAM_HANDLE}</span>
              </a>
              {irumIgHandle && irumIgUrl && (
                <a
                  href={irumIgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#B99A78]/40 text-[#E8D5C4] text-xs tracking-[0.14em] uppercase hover:bg-white/10 transition-colors"
                >
                  <Instagram className="w-4 h-4 text-[#B99A78]" />
                  <span>Personal: {irumIgHandle}</span>
                </a>
              )}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1, ease: LUXURY_EASE }}
            className="lg:col-span-5"
          >
            {irumPhotoUrl ? (
              <div className="aspect-[4/5] rounded-3xl overflow-hidden border border-white/15 bg-[#0D0C0B] shadow-2xl">
                <SafeImage
                  src={irumPhotoUrl}
                  alt="Irum Khan — Cosmetologist and Head Teacher"
                  fallbackTitle="Irum Khan"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="aspect-[4/5] rounded-3xl border border-white/15 bg-white/5 flex flex-col items-center justify-center p-8 text-center space-y-4">
                <img
                  src="/assets/aistudio/image_4967b36d.png"
                  alt="Irum Khan Salon & Academy mark"
                  className="w-28 h-28 object-contain opacity-90"
                />
                <p className="font-serif-editorial text-2xl text-[#F5EFE8]">
                  Irum Khan
                </p>
                <p className="text-xs tracking-[0.14em] uppercase text-[#B99A78]">
                  Cosmetologist &amp; Head Teacher
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-[#F5EFE8] text-[#171513] py-20 sm:py-24">
        <LiveAmbientBackground variant="light" />
        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <Reveal className="lg:col-span-7 space-y-6">
            <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
              Experience &amp; Training
            </p>
            <h2 className="font-serif-editorial text-3xl sm:text-5xl leading-tight">
              International Training, Practical Teaching
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-[#171513]/85">
              <p>
                With 20+ years in the beauty industry, Irum Khan leads the salon team and serves as head teacher at Pivot Point Academy in Islamabad.
              </p>
              <p>
                She trained in <strong>France</strong> in makeup and skin massage, and completed hair training in the <strong>USA, Italy, and Germany</strong>.
              </p>
              <p>
                Her training work also includes training <strong>Unilever staff</strong>, bringing structured, practical standards to both salon services and classroom education.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              <div className="rounded-2xl bg-white border border-[#171513]/10 p-5 space-y-1">
                <p className="font-serif-editorial text-3xl text-[#9B322C]">20+</p>
                <p className="text-xs uppercase tracking-[0.12em] text-[#171513]/70">
                  Years Experience
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-[#171513]/10 p-5 space-y-1">
                <p className="font-serif-editorial text-2xl text-[#171513]">
                  France
                </p>
                <p className="text-xs text-[#171513]/70">
                  Makeup &amp; skin massage training
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-[#171513]/10 p-5 space-y-1">
                <p className="font-serif-editorial text-2xl text-[#171513]">
                  USA, Italy &amp; Germany
                </p>
                <p className="text-xs text-[#171513]/70">Hair training</p>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/academy')}
                className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase font-medium text-[#9B322C] hover:text-[#171513] editorial-link-underline pb-1"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Explore Pivot Point Academy Courses</span>
              </button>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-5">
            <LiquidGlass variant="light" className="rounded-2xl p-6 sm:p-8 space-y-4">
              <p className="text-xs tracking-[0.18em] uppercase text-[#9B322C]">
                Introduction Video
              </p>
              {irumVideo ? (
                irumVideo.kind === 'video' ? (
                  <video
                    src={irumVideo.src}
                    controls
                    playsInline
                    className="w-full rounded-xl bg-[#0D0C0B] aspect-video"
                  />
                ) : (
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-[#0D0C0B]">
                    <iframe
                      src={irumVideo.src}
                      title="Meet Irum Khan video"
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                )
              ) : (
                <div className="aspect-video w-full rounded-xl border border-[#171513]/15 bg-[#E8D5C4]/35 flex flex-col items-center justify-center p-6 text-center space-y-2">
                  <PlayCircle className="w-8 h-8 text-[#9B322C]/70" />
                  <p className="text-sm text-[#171513]/75">
                    A short introduction video from Irum Khan will appear here once uploaded.
                  </p>
                </div>
              )}
            </LiquidGlass>
          </Reveal>
        </div>
      </section>

      {/* Meet Our Team — completely hidden until real staff profiles are added */}
      {staff.length > 0 && (
        <section className="bg-[#E8D5C4] text-[#171513] py-20 sm:py-24 border-t border-[#171513]/10">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
            <Reveal className="space-y-2 max-w-xl">
              <p className="text-xs tracking-[0.22em] uppercase text-[#9B322C]">
                Our People
              </p>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl font-normal">
                Meet Our Team
              </h2>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {staff.map((member) => (
                <div
                  key={member.id}
                  className="rounded-2xl bg-[#F5EFE8] border border-[#171513]/10 p-6 space-y-2"
                >
                  <p className="font-serif-editorial text-2xl text-[#171513]">
                    {member.name}
                  </p>
                  <p className="text-xs tracking-[0.14em] uppercase text-[#9B322C]">
                    {member.role}
                  </p>
                  {member.specialties && (
                    <p className="text-xs text-[#171513]/70">
                      {member.specialties}
                    </p>
                  )}
                  {member.bio && (
                    <p className="text-sm text-[#171513]/80 pt-2 leading-relaxed">
                      {member.bio}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

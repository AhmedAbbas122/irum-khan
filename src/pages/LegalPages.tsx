import { useSalon } from '../context/SalonContext';
import { buildBranchWhatsAppUrl, SALON_BRANCHES } from '../data/salonBranches';

export function PrivacyPolicyPage() {
  const { data } = useSalon();
  const settings = data?.settings;
  const email =
    settings?.email &&
    settings.email.trim() &&
    settings.email.trim().toLowerCase() !== 'info@irumkhan.com'
      ? settings.email.trim()
      : '';

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-8">
        <div className="space-y-3 border-b border-[#171513]/15 pb-8">
          <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
            Legal
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#171513]">
            Privacy Policy
          </h1>
          <p className="text-sm text-[#171513]/70">
            {settings?.salonName || 'Irum Khan Salon & Academy'}
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-[#171513]/85">
          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              1. Information We Collect
            </h2>
            <p>
              When you book an appointment or send a message on our website, we collect only the details needed to help you—such as your name, phone number, email address, chosen branch, service, time, and notes.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              2. How Your Details Are Protected
            </h2>
            <p>
              Client bookings, reward stamp records, academy enquiries, and messages are stored privately and can only be viewed by approved salon staff. We never show client names, phone numbers, or emails publicly on the website.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              3. How We Use Your Details
            </h2>
            <p>
              We use your contact details to confirm or update your appointments, reply to your enquiries, and manage your digital stamp card. We do not sell or share your personal details with third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              4. Contact Us About Your Details
            </h2>
            <p>
              To ask for a correction or removal of your details,{' '}
              {email ? (
                <>
                  email{' '}
                  <a href={`mailto:${email}`} className="underline">
                    {email}
                  </a>
                  ,{' '}
                </>
              ) : null}
              call{' '}
              <a
                href={SALON_BRANCHES[0].phoneTelHref || 'tel:+92512352244'}
                className="underline tabular-nums"
              >
                {SALON_BRANCHES[0].phoneDisplay}
              </a>
              , or message us on WhatsApp:{' '}
              <a
                href={buildBranchWhatsAppUrl('g10', 'Hi, I have a privacy request for G-10.')}
                target="_blank"
                rel="noopener noreferrer"
                className="underline tabular-nums"
              >
                G-10 ({SALON_BRANCHES[0].whatsappDisplay})
              </a>{' '}
              or{' '}
              <a
                href={buildBranchWhatsAppUrl('f6', 'Hi, I have a privacy request for F-6.')}
                target="_blank"
                rel="noopener noreferrer"
                className="underline tabular-nums"
              >
                F-6 ({SALON_BRANCHES[1].whatsappDisplay})
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function BookingTermsPage() {
  const { data } = useSalon();
  const settings = data?.settings;
  const cancellationHours = settings?.cancellationHours ?? 24;

  return (
    <div className="pt-20 bg-[#F5EFE8] min-h-screen">
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-8">
        <div className="space-y-3 border-b border-[#171513]/15 pb-8">
          <p className="text-xs tracking-[0.2em] uppercase text-[#9B322C]">
            Booking Policy
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#171513]">
            Booking Terms &amp; Cancellation Policy
          </h1>
          <p className="text-sm text-[#171513]/70">
            {settings?.salonName || 'Irum Khan Salon & Academy'}
          </p>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-[#171513]/85">
          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              1. Appointment Requests &amp; Confirmation
            </h2>
            <p>
              When you book online, your chosen time slot is held for the branch you selected (G-10 or F-6) and you receive a booking reference. Our team confirms every request, especially bridal bookings and hair colour sessions.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              2. Changing or Cancelling
            </h2>
            <p>
              Please give at least{' '}
              <span className="font-semibold tabular-nums">{cancellationHours} hours</span>{' '}
              notice to change or cancel your booking. Message your branch on WhatsApp (
              <a
                href={buildBranchWhatsAppUrl('g10', 'Hi, I would like to change my booking at G-10.')}
                target="_blank"
                rel="noopener noreferrer"
                className="underline tabular-nums"
              >
                G-10 {SALON_BRANCHES[0].whatsappDisplay}
              </a>{' '}
              or{' '}
              <a
                href={buildBranchWhatsAppUrl('f6', 'Hi, I would like to change my booking at F-6.')}
                target="_blank"
                rel="noopener noreferrer"
                className="underline tabular-nums"
              >
                F-6 {SALON_BRANCHES[1].whatsappDisplay}
              </a>
              ) or call{' '}
              <a
                href={SALON_BRANCHES[0].phoneTelHref || 'tel:+92512352244'}
                className="underline tabular-nums"
              >
                {SALON_BRANCHES[0].phoneDisplay}
              </a>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              3. Consultations &amp; Prices
            </h2>
            <p>
              Prices not approved on our website are shown as &ldquo;Price on consultation&rdquo;. Hair colour, extensions, and bridal services are priced after a short chat about your hair length, thickness, and chosen look. Pivot Point Academy consultations are free.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

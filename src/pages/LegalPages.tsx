import { useSalon } from '../context/SalonContext';

export function PrivacyPolicyPage() {
  const { data } = useSalon();
  const settings = data?.settings;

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
              When you reserve an appointment or submit an inquiry on our website, we collect only the contact details needed to serve your booking—specifically your full name, phone number, email address, selected service, appointment time, and optional consultation notes.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              2. How Your Data Is Protected
            </h2>
            <p>
              Customer appointment records are stored securely in our private database and are accessible solely to authorised salon administrators. Public availability checks display only open time windows and never expose client names, phone numbers, or email addresses.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              3. Use of Information
            </h2>
            <p>
              Your contact details are used exclusively to confirm, reschedule, or manage your salon visits and respond to inquiries. We do not sell, rent, or distribute guest records to third parties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              4. Contact for Privacy Requests
            </h2>
            <p>
              To request correction or removal of your booking contact record, email{' '}
              <span className="underline">{settings?.email || 'info@irumkhan.com'}</span>{' '}
              or call {settings?.phonePrimary || '+92 51 2352244'}.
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
            Reservations Policy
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
              Submitting an appointment online immediately reserves your chosen time slot against double bookings and generates a unique Booking Reference. Our salon concierge reviews and confirms every request, particularly extended bridal and corrective colour appointments.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              2. Rescheduling &amp; Cancellations
            </h2>
            <p>
              Guests may reschedule or cancel appointments online up to{' '}
              <span className="font-semibold tabular-nums">{cancellationHours} hours</span>{' '}
              prior to the scheduled start time using their Booking Reference and email address. Within {cancellationHours} hours of the appointment, please call {settings?.phonePrimary || '+92 51 2352244'} directly so our team can assist.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif-editorial text-2xl text-[#171513]">
              3. Consultations &amp; Pricing
            </h2>
            <p>
              Custom colour transformations, hair extensions, and bridal packages may require an in-person consultation to confirm final timing and investment based on hair length, density, and styling scope.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

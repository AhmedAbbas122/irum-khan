import type { NewsletterCategory } from '../types';
import { NEWSLETTER_BRAND } from './newsletter';

export interface NewsletterTemplateContent {
  category: Exclude<NewsletterCategory, 'All Updates'> | 'Welcome';
  preheader: string;
  eyebrow: string;
  headline: string;
  greetingName?: string;
  editorialIntro: string;
  editorialBody: string;
  heroImageUrl: string;
  tipsTitle: string;
  tips: Array<{ title: string; body: string }>;
  offerLabel: string;
  offerHeadline: string;
  offerDescription: string;
  offerNote: string;
  ctaLabel: string;
  ctaUrl: string;
  unsubscribeUrl: string;
  siteUrl: string;
  logoUrl: string;
}

export function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeEmailUrl(raw: string, fallback = 'https://irumkhan.com'): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function getNewsletterTemplatePreset(
  category: Exclude<NewsletterCategory, 'All Updates'> | 'Welcome',
  options?: {
    siteUrl?: string;
    recipientName?: string | null;
    unsubscribeUrl?: string;
  },
): NewsletterTemplateContent {
  const siteUrl = sanitizeEmailUrl(options?.siteUrl || 'https://irumkhan.com');
  const cleanSite = siteUrl.replace(/\/$/, '');
  const unsubscribeUrl = sanitizeEmailUrl(
    options?.unsubscribeUrl || `${cleanSite}/newsletter/unsubscribe`,
    `${cleanSite}/newsletter/unsubscribe`,
  );
  const logoUrl = `${cleanSite}/assets/aistudio/image_4967b36d.png`;
  const greetingName = options?.recipientName?.trim() || 'Valued Guest';

  const base = {
    greetingName,
    siteUrl: cleanSite,
    logoUrl,
    unsubscribeUrl,
    ctaUrl: `${cleanSite}/book`,
    heroImageUrl: `${cleanSite}/src/assets/images/hero_salon_interior_1796500249744.jpg`,
  };

  switch (category) {
    case 'Welcome':
      return {
        ...base,
        category,
        preheader: 'Welcome to The Beauty Edit by Irum Khan — your private beauty dispatch.',
        eyebrow: 'Welcome Edition',
        headline: 'A Little More Beauty in Your Inbox.',
        editorialIntro: `Dear ${greetingName}, thank you for joining The Beauty Edit by Irum Khan.`,
        editorialBody:
          'You are now on our complimentary guest list for seasonal hair & skin guidance, early invitations to Islamabad bridal booking windows, and member-only IK Rewards privileges. Expect calm, curated notes designed to keep your routine effortless.',
        tipsTitle: 'Three Signature Notes to Start',
        tips: [
          {
            title: 'Book Unhurried Consultations',
            body: 'Start every colour change or bridal plan with a dedicated one-on-one session tailored to your features.',
          },
          {
            title: 'Protect Post-Treatment Radiance',
            body: 'Pair salon facials with gentle hydration and daily broad-spectrum SPF for lasting luminosity.',
          },
          {
            title: 'Earn With IK Rewards',
            body: 'Ask our concierge about collecting points toward complimentary hair treatments and spa rituals.',
          },
        ],
        offerLabel: 'Guest Welcome Privilege',
        offerHeadline: 'Complimentary Hair & Skin Consultation',
        offerDescription:
          'Reserve your next visit at our G-10/4 Islamabad sanctuary and enjoy a personalised care roadmap with our senior specialists.',
        offerNote: 'Available on your upcoming visit · Mention The Beauty Edit',
        ctaLabel: 'Book Your Appointment',
      };
    case 'Birthday Offers':
      return {
        ...base,
        category,
        preheader: 'Happy Birthday from Irum Khan Salon & Academy — celebrate with a calm sanctuary ritual.',
        eyebrow: 'Birthday Edition',
        headline: 'Celebrating You, Effortlessly.',
        editorialIntro: `Warmest birthday wishes from all of us at Irum Khan Salon, ${greetingName}.`,
        editorialBody:
          'May the year ahead bring calm moments, radiant confidence, and celebrations worth dressing for. Enjoy a thoughtful birthday indulgence reserved exclusively for our Beauty Edit subscribers.',
        tipsTitle: 'Birthday Preparation Rituals',
        tips: [
          {
            title: 'Two Days Before Your Celebration',
            body: 'Schedule a brightening skin ritual so makeup sits seamlessly with a natural luminous finish.',
          },
          {
            title: 'Soft Volume Styling',
            body: 'Book a signature blowout or sculpted waves for effortless camera-ready movement.',
          },
          {
            title: 'Finishing Touches',
            body: 'Refresh hands and feet with our calm nail spa manicure and pedicure suite.',
          },
        ],
        offerLabel: 'Birthday Month Privilege',
        offerHeadline: 'Birthday Bonus Points & Priority Booking',
        offerDescription:
          'Celebrate your birthday month with us and enquire about IK Rewards birthday bonuses and tailored celebration packages.',
        offerNote: 'Valid during your birthday month · Advance reservation advised',
        ctaLabel: 'Reserve Your Birthday Visit',
      };
    case 'Seasonal Beauty Offers':
      return {
        ...base,
        category,
        preheader: 'Seasonal hair hydration, skin renewal, and festive booking windows are now open.',
        eyebrow: 'Seasonal Beauty Offers',
        headline: 'Refined Rituals for the New Season.',
        editorialIntro: `Hello ${greetingName}, it is time to refresh your beauty routine for the season ahead.`,
        editorialBody:
          'Weather shifts quietly affect hair elasticity and skin barrier comfort. Our specialists have curated gentle hydrating treatments and radiance-restoring spa packages designed for Islamabad climates.',
        tipsTitle: 'Seasonal Care Edit',
        tips: [
          {
            title: 'Deep Moisture Hair Rituals',
            body: 'Restore shine and softness with nourishing salon masks tailored to coloured or heat-styled hair.',
          },
          {
            title: 'Calm Barrier Hydration',
            body: 'Swap harsh exfoliants for soothing facials that replenish balance and natural dewiness.',
          },
          {
            title: 'Early Festive Reservations',
            body: 'Reserve preferred weekend appointments early before seasonal bridal dates fill.',
          },
        ],
        offerLabel: 'Seasonal Highlight',
        offerHeadline: 'Curated Salon & Spa Pairings',
        offerDescription:
          'Combine hair styling, complexion preparation, and nail care in a single unhurried appointment window.',
        offerNote: 'Subject to seasonal availability at G-10/4, Islamabad',
        ctaLabel: 'Explore Services & Book',
        ctaUrl: `${cleanSite}/services`,
      };
    case 'New Treatments & Services':
      return {
        ...base,
        category,
        preheader: 'Discover newly introduced salon treatments and private spa rituals.',
        eyebrow: 'New Treatments & Services',
        headline: 'Introducing Our Latest Atelier Rituals.',
        editorialIntro: `Dear ${greetingName}, explore what is new inside our G-10/4 suites.`,
        editorialBody:
          'Guided by Pivot Point technical craft and modern skin science, our menu evolves carefully with treatments we genuinely stand behind—prioritising hair health, natural elegance, and tranquil hospitality.',
        tipsTitle: 'What to Look Forward To',
        tips: [
          {
            title: 'Precision Hair Geometry',
            body: 'Thoughtfully structured cuts that grow out gracefully and simplify daily styling.',
          },
          {
            title: 'Tranquil Basement Spa Floor',
            body: 'Quiet treatment rooms dedicated to Aquapure, Dermapen, and restorative skin care.',
          },
          {
            title: 'Personalised Aftercare Guides',
            body: 'Simple take-home recommendations so salon results linger well beyond your visit.',
          },
        ],
        offerLabel: 'Now Available',
        offerHeadline: 'Reserve a First Look Appointment',
        offerDescription:
          'Discover our newest hair, makeup, and skin offerings online with clear timing and consultation guidance.',
        offerNote: 'Reserve online anytime · 11:00 AM – 7:00 PM',
        ctaLabel: 'View New Offerings',
        ctaUrl: `${cleanSite}/services`,
      };
    case 'Salon News & Announcements':
      return {
        ...base,
        category,
        preheader: 'Important studio updates, academy intakes, and hours at Irum Khan Salon.',
        eyebrow: 'Salon News & Announcements',
        headline: 'Notes From Our Islamabad Sanctuary.',
        editorialIntro: `Dear ${greetingName}, here is the latest from inside Irum Khan Salon & Academy.`,
        editorialBody:
          'From upcoming bridal booking releases and academy workshops to seasonal operating hours, we keep our subscribers informed first so you can plan visits with ease.',
        tipsTitle: 'This Month at the Studio',
        tips: [
          {
            title: 'Daily Hours',
            body: 'We welcome guests Monday through Sunday from 11:00 AM to 7:00 PM in G-10/4.',
          },
          {
            title: 'Pivot Point Academy Notes',
            body: 'Inquire directly at reception for upcoming training schedules and mentorship dates.',
          },
          {
            title: 'Direct Concierge Support',
            body: 'Reach our team via WhatsApp or telephone for bridal timelines and group bookings.',
          },
        ],
        offerLabel: 'Studio Notice',
        offerHeadline: 'Priority Bridal & Event Windows',
        offerDescription:
          'Confirm dates early for wedding events, Mehndi, Barat, and Walima preparations.',
        offerNote: '3C, Centre Power Market, Street 41, G-10/4, Islamabad',
        ctaLabel: 'Contact Salon Concierge',
        ctaUrl: `${cleanSite}/contact`,
      };
    case 'Exclusive Customer Promotions':
      return {
        ...base,
        category,
        preheader: 'Subscriber-only salon invitations and curated value pairings.',
        eyebrow: 'Exclusive Customer Promotions',
        headline: 'Quiet Privileges for Our Subscribers.',
        editorialIntro: `Dear ${greetingName}, thank you for being part of our inner circle.`,
        editorialBody:
          'Occasionally we open limited-run privileges and curated gift voucher experiences exclusively for Beauty Edit readers before announcing them publicly.',
        tipsTitle: 'Ways to Enjoy Your Visit',
        tips: [
          {
            title: 'Combine Services Thoughtfully',
            body: 'Pair hair, skin, and nail treatments during one calm visit to save time.',
          },
          {
            title: 'Share the Experience',
            body: 'Explore Irum Khan digital gift vouchers for birthdays, engagements, and milestones.',
          },
          {
            title: 'Stay Tuned for Flash Openings',
            body: 'Mid-week appointments often offer the quietest studio atmosphere.',
          },
        ],
        offerLabel: 'Subscriber Invitation',
        offerHeadline: 'Explore Curated Gift Vouchers & Packages',
        offerDescription:
          'Treat yourself or someone you love to a bespoke Irum Khan Salon & Academy experience.',
        offerNote: 'Limited windows · Subject to studio confirmation',
        ctaLabel: 'Explore Gift Vouchers',
        ctaUrl: `${cleanSite}/gifts`,
      };
    case 'Loyalty Programme Updates':
      return {
        ...base,
        category,
        preheader: 'Your IK Rewards updates, member tiers, and complimentary treatments.',
        eyebrow: 'Loyalty Programme Updates',
        headline: 'Every Visit, Rewarded Gracefully.',
        editorialIntro: `Dear ${greetingName}, check in on your Irum Khan Rewards benefits.`,
        editorialBody:
          'Every salon appointment, bridal transformation, and skin ritual earns points toward complimentary hair treatments, manicures, Aquapure facials, and member-only suite perks.',
        tipsTitle: 'Make the Most of IK Rewards',
        tips: [
          {
            title: 'Check Your Balance Anytime',
            body: 'Look up your points online using your registered mobile number or IKR Membership ID.',
          },
          {
            title: 'Redeem for Complimentary Rituals',
            body: 'Request reward vouchers directly from the Rewards page before your next visit.',
          },
          {
            title: 'Silver, Gold & Platinum Perks',
            body: 'Unlock thoughtful seasonal bonuses and priority concierge care as you visit.',
          },
        ],
        offerLabel: 'IK Rewards Spotlight',
        offerHeadline: 'Visit the Rewards Catalogue',
        offerDescription:
          'Browse current redeemable treatments and member bonus opportunities online.',
        offerNote: 'Complimentary to join for all salon guests',
        ctaLabel: 'Open IK Rewards',
        ctaUrl: `${cleanSite}/rewards`,
      };
    case 'Special Events & Celebrations':
      return {
        ...base,
        category,
        preheader: 'Invitations to bridal open days, seasonal celebrations, and beauty showcases.',
        eyebrow: 'Special Events & Celebrations',
        headline: 'Moments Worth Gathering For.',
        editorialIntro: `Dear ${greetingName}, mark your calendar for upcoming salon celebrations.`,
        editorialBody:
          'From intimate bridal consultations and academy showcases to seasonal festive gatherings, our Beauty Edit community receives the first invitation whenever doors open for special occasions.',
        tipsTitle: 'How to Prepare for Event Season',
        tips: [
          {
            title: 'Schedule Hair & Makeup Trials Early',
            body: 'Collaborate with our senior artists weeks ahead so your event look feels effortless.',
          },
          {
            title: 'Coordinate Group Bookings',
            body: 'Reach out early for family and bridal party suite reservations.',
          },
          {
            title: 'Follow Behind-the-Scenes Craft',
            body: 'Explore recent bridal artistry and hair transformations in our portfolio gallery.',
          },
        ],
        offerLabel: 'Save the Date',
        offerHeadline: 'Explore Our Editorial Gallery',
        offerDescription:
          'Browse bridal transformations, signature styling, and serene studio moments from Islamabad.',
        offerNote: 'RSVPs and bookings managed directly via our concierge',
        ctaLabel: 'View Gallery & Work',
        ctaUrl: `${cleanSite}/gallery`,
      };
    case 'Beauty Tips & Advice':
    default:
      return {
        ...base,
        category: 'Beauty Tips & Advice',
        preheader: 'Curated hair, skin, and makeup guidance from Irum Khan Salon specialists.',
        eyebrow: 'Beauty Tips & Advice',
        headline: 'Quiet Craft for Everyday Radiance.',
        editorialIntro: `Dear ${greetingName}, welcome to this issue of ${NEWSLETTER_BRAND.name}.`,
        editorialBody:
          'Beautiful results begin with healthy foundations—thoughtful preparation, gentle hydration, and techniques tailored to your natural texture rather than fleeting trends.',
        tipsTitle: 'Three Editor-Approved Beauty Notes',
        tips: [
          {
            title: 'Prep Skin Like Silk',
            body: 'Layer lightweight hydration five minutes before complexion makeup for a smooth, natural finish.',
          },
          {
            title: 'Cool-Air Finishing',
            body: 'Seal blowouts with a brief cool shot to boost gloss and reduce humidity frizz in Islamabad.',
          },
          {
            title: 'Restorative Weekly Mask',
            body: 'Give colour-treated ends a gentle five-minute mask once a week to preserve softness.',
          },
        ],
        offerLabel: 'Concierge Note',
        offerHeadline: 'Tailored Hair & Skin Guidance',
        offerDescription:
          'Unsure which treatment suits your upcoming occasion? Book a calm consultation with our team.',
        offerNote: 'Open Monday – Sunday · 11:00 AM – 7:00 PM',
        ctaLabel: 'Book a Consultation',
      };
  }
}

/**
 * Generates a responsive, inline-styled HTML email template compatible with desktop and mobile email clients.
 * Every interpolated field is HTML-escaped and every URL is validated to http(s) or relative paths.
 */
export function renderNewsletterEmailHtml(content: NewsletterTemplateContent): string {
  const safeLogo = escapeHtml(sanitizeEmailUrl(content.logoUrl));
  const safeHero = escapeHtml(sanitizeEmailUrl(content.heroImageUrl));
  const safeCtaUrl = escapeHtml(sanitizeEmailUrl(content.ctaUrl));
  const safeUnsubscribe = escapeHtml(sanitizeEmailUrl(content.unsubscribeUrl));
  const safeSite = escapeHtml(
    sanitizeEmailUrl(content.siteUrl).replace(/\/$/, ''),
  );

  const tipsHtml = content.tips
    .slice(0, 3)
    .map(
      (tip, idx) => `
      <tr>
        <td style="padding: 14px 0; border-bottom: 1px solid #E8D5C4;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td width="34" valign="top" style="font-family: Georgia, 'Times New Roman', serif; font-size: 18px; color: #9B322C; line-height: 1.3;">0${idx + 1}.</td>
              <td valign="top">
                <p style="margin: 0 0 4px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 19px; color: #171513; font-weight: 500; line-height: 1.3;">${escapeHtml(tip.title)}</p>
                <p style="margin: 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 14px; color: #544B45; line-height: 1.6;">${escapeHtml(tip.body)}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>`,
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(NEWSLETTER_BRAND.name)}</title>
  <style>
    @media only screen and (max-width: 620px) {
      .container { width: 100% !important; }
      .px-mobile { padding-left: 20px !important; padding-right: 20px !important; }
      .hero-title { font-size: 32px !important; line-height: 1.12 !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #EFE6DC; -webkit-font-smoothing: antialiased;">
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; mso-hide: all;">
    ${escapeHtml(content.preheader)}
  </div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #EFE6DC; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" class="container" width="600" cellspacing="0" cellpadding="0" border="0" style="max-width: 600px; width: 100%; background-color: #F5EFE8; border: 1px solid #DECBB8;">
          <!-- Header -->
          <tr>
            <td align="center" style="background-color: #0D0C0B; padding: 28px 24px;">
              <img src="${safeLogo}" alt="Irum Khan Salon &amp; Academy" width="52" height="52" style="display: block; margin: 0 auto 12px auto; border-radius: 4px; border: 0;" />
              <p style="margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 22px; letter-spacing: 3px; text-transform: uppercase; color: #F5EFE8;">Irum Khan</p>
              <p style="margin: 4px 0 0 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 10px; letter-spacing: 2.6px; text-transform: uppercase; color: #B99A78;">${escapeHtml(NEWSLETTER_BRAND.name)}</p>
            </td>
          </tr>

          <!-- Hero Image -->
          <tr>
            <td style="padding: 0; background-color: #171513;">
              <img src="${safeHero}" alt="Irum Khan Salon sanctuary" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; border: 0;" />
            </td>
          </tr>

          <!-- Headline & Editorial Copy -->
          <tr>
            <td class="px-mobile" style="padding: 36px 40px 24px 40px; text-align: left;">
              <p style="margin: 0 0 10px 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; letter-spacing: 2.2px; text-transform: uppercase; color: #9B322C; font-weight: 600;">${escapeHtml(content.eyebrow)}</p>
              <h1 class="hero-title" style="margin: 0 0 16px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 38px; line-height: 1.08; font-weight: 400; color: #171513;">${escapeHtml(content.headline)}</h1>
              <p style="margin: 0 0 12px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 19px; line-height: 1.45; color: #171513;">${escapeHtml(content.editorialIntro)}</p>
              <p style="margin: 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 15px; line-height: 1.7; color: #4A423C;">${escapeHtml(content.editorialBody)}</p>
            </td>
          </tr>

          <!-- Featured Beauty Tips -->
          <tr>
            <td class="px-mobile" style="padding: 8px 40px 24px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #FFFFFF; border: 1px solid #E8D5C4; padding: 24px;">
                <tr>
                  <td style="padding: 20px 24px 8px 24px;">
                    <p style="margin: 0 0 6px 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #B99A78; font-weight: 600;">${escapeHtml(content.tipsTitle)}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 24px 16px 24px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      ${tipsHtml}
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Promotional Offer Block -->
          <tr>
            <td class="px-mobile" style="padding: 8px 40px 36px 40px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #171513; color: #F5EFE8;">
                <tr>
                  <td style="padding: 32px 28px; text-align: center;">
                    <p style="margin: 0 0 8px 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #B99A78;">${escapeHtml(content.offerLabel)}</p>
                    <h2 style="margin: 0 0 12px 0; font-family: Georgia, 'Times New Roman', serif; font-size: 28px; line-height: 1.2; font-weight: 400; color: #F5EFE8;">${escapeHtml(content.offerHeadline)}</h2>
                    <p style="margin: 0 0 20px 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 14px; line-height: 1.65; color: #E8D5C4;">${escapeHtml(content.offerDescription)}</p>
                    <a href="${safeCtaUrl}" style="display: inline-block; padding: 14px 28px; background-color: #9B322C; color: #F5EFE8; text-decoration: none; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; font-weight: 600;">${escapeHtml(content.ctaLabel)}</a>
                    <p style="margin: 16px 0 0 0; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 11px; color: #A99586;">${escapeHtml(content.offerNote)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Salon Footer & Contact Details -->
          <tr>
            <td class="px-mobile" style="background-color: #0D0C0B; padding: 28px 36px; text-align: center; color: #A99586; font-family: 'Helvetica Neue', Arial, sans-serif; font-size: 12px; line-height: 1.7;">
              <p style="margin: 0 0 4px 0; color: #F5EFE8; font-family: Georgia, 'Times New Roman', serif; font-size: 18px; letter-spacing: 1px;">Irum Khan Salon &amp; Academy</p>
              <p style="margin: 0 0 8px 0;">3C, Centre Power Market, Street 41, G-10/4, Islamabad, Pakistan</p>
              <p style="margin: 0 0 12px 0;">Tel: +92 51 2352244 &nbsp;|&nbsp; WhatsApp: +92 333 4113322 &nbsp;|&nbsp; info@irumkhan.com<br />Monday – Sunday · 11:00 AM – 7:00 PM</p>
              <p style="margin: 0 0 16px 0;">
                <a href="https://www.instagram.com/irumkhansalon/" style="color: #B99A78; text-decoration: none; margin: 0 8px; letter-spacing: 1px; text-transform: uppercase; font-size: 10px;">Instagram</a>
                <a href="${safeSite}" style="color: #B99A78; text-decoration: none; margin: 0 8px; letter-spacing: 1px; text-transform: uppercase; font-size: 10px;">Website</a>
                <a href="${safeSite}/rewards" style="color: #B99A78; text-decoration: none; margin: 0 8px; letter-spacing: 1px; text-transform: uppercase; font-size: 10px;">IK Rewards</a>
              </p>
              <p style="margin: 0; border-top: 1px solid #2A2622; padding-top: 14px; font-size: 11px; color: #8F7E70;">
                You received this email because you subscribed to ${escapeHtml(NEWSLETTER_BRAND.name)} with marketing consent.<br />
                No longer wish to receive these updates? <a href="${safeUnsubscribe}" style="color: #E8D5C4; text-decoration: underline;">Unsubscribe anytime</a>.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

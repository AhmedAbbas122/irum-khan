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

export function sanitizeEmailUrl(raw: string, fallback = ''): string {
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
  const siteUrl = sanitizeEmailUrl(options?.siteUrl || '');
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
        preheader: 'Welcome to The Beauty Edit by Irum Khan.',
        eyebrow: 'Welcome Note',
        headline: 'A Little More Beauty in Your Inbox.',
        editorialIntro: `Dear ${greetingName}, thank you for joining The Beauty Edit by Irum Khan.`,
        editorialBody:
          'You will receive simple hair and skin care tips, bridal booking reminders, and seasonal offers from our G-10 and F-6 branches in Islamabad.',
        tipsTitle: 'Three Simple Notes to Start',
        tips: [
          {
            title: 'Book a Consultation First',
            body: 'Start a big hair colour change or bridal plan with a calm one-on-one chat with our team.',
          },
          {
            title: 'Care for Your Skin Daily',
            body: 'Pair salon facials with gentle moisture and daily sunscreen for healthy skin.',
          },
          {
            title: 'Collect Stamps on Every Visit',
            body: 'Get 1 digital stamp for every paid visit of PKR 3,000 or more. 5 stamps = free hair wash and blow-dry. 10 stamps = free manicure or pedicure.',
          },
        ],
        offerLabel: 'Visit Either Branch',
        offerHeadline: 'G-10 & F-6 in Islamabad',
        offerDescription:
          'Book your next hair, makeup, facial, or nail appointment at whichever branch is closest to you.',
        offerNote: 'G-10: 0333 4113322 · F-6: 0331 4113322',
        ctaLabel: 'Book Your Appointment',
      };
    case 'Birthday Offers':
      return {
        ...base,
        category,
        preheader: 'Happy Birthday from Irum Khan Salon & Academy.',
        eyebrow: 'Birthday Note',
        headline: 'Wishing You a Wonderful Year Ahead.',
        editorialIntro: `Warm birthday wishes from all of us at Irum Khan Salon, ${greetingName}.`,
        editorialBody:
          'We hope your birthday brings rest, joy, and time with the people you love. Stop by G-10 or F-6 whenever you are ready to treat yourself.',
        tipsTitle: 'Easy Birthday Prep',
        tips: [
          {
            title: 'Two Days Before Your Day',
            body: 'Book a gentle facial so your skin feels fresh and ready for makeup.',
          },
          {
            title: 'Soft Hair Styling',
            body: 'Treat yourself to a wash and blow-dry or soft waves for your celebration.',
          },
          {
            title: 'Neat Hands & Feet',
            body: 'Finish with a classic manicure or pedicure at G-10 or F-6.',
          },
        ],
        offerLabel: 'Birthday Month',
        offerHeadline: 'Book Your Celebration Visit',
        offerDescription:
          'Message us on WhatsApp to ask about birthday-month offers and available times.',
        offerNote: 'G-10: 0333 4113322 · F-6: 0331 4113322',
        ctaLabel: 'Book Your Visit',
      };
    case 'Seasonal Beauty Offers':
      return {
        ...base,
        category,
        preheader: 'Seasonal hair, skin, and wedding-season reminders from Irum Khan Salon.',
        eyebrow: 'Seasonal Beauty Offers',
        headline: 'Simple Care for the New Season.',
        editorialIntro: `Hello ${greetingName}, it is a good time to refresh your hair and skin routine.`,
        editorialBody:
          'Changing weather affects hair softness and skin hydration. Our team is ready with gentle facials and nourishing hair care at G-10 and F-6.',
        tipsTitle: 'Seasonal Care Tips',
        tips: [
          {
            title: 'Deep Moisture Hair Care',
            body: 'Keep coloured or heat-styled hair soft with a nourishing salon treatment.',
          },
          {
            title: 'Gentle Skin Hydration',
            body: 'Focus on calm, hydrating facials to keep skin comfortable all season.',
          },
          {
            title: 'Book Event Dates Early',
            body: 'Reserve weekend and wedding dates early so your preferred time is available.',
          },
        ],
        offerLabel: 'Seasonal Reminder',
        offerHeadline: 'Plan Your Next Visit',
        offerDescription:
          'Combine hair styling, facial care, and nails in a single visit at G-10 or F-6.',
        offerNote: 'Ask on WhatsApp for current availability',
        ctaLabel: 'See Services & Book',
        ctaUrl: `${cleanSite}/services`,
      };
    case 'New Treatments & Services':
      return {
        ...base,
        category,
        preheader: 'See what is new at Irum Khan Salon & Academy.',
        eyebrow: 'New Services',
        headline: 'Fresh Options for Hair & Skin.',
        editorialIntro: `Dear ${greetingName}, see what is new at our G-10 and F-6 branches.`,
        editorialBody:
          'Our menu focuses on reliable, gentle care for hair, makeup, skin, and nails—backed by more than 20 years of training and experience.',
        tipsTitle: 'What You Can Book',
        tips: [
          {
            title: 'Haircuts & Hair Colour',
            body: 'Practical cuts and natural-looking hair colour tailored to your hair type.',
          },
          {
            title: 'Facials & Skin Care',
            body: 'Calming facials and skin treatments to keep your skin clean and bright.',
          },
          {
            title: 'Simple Home Care',
            body: 'Ask your stylist for easy steps to keep your hair and skin healthy between visits.',
          },
        ],
        offerLabel: 'Now Open',
        offerHeadline: 'Book a Visit at G-10 or F-6',
        offerDescription:
          'Check our full list of hair, skin, makeup, and nail services online.',
        offerNote: 'Book online or message us on WhatsApp',
        ctaLabel: 'View Services',
        ctaUrl: `${cleanSite}/services`,
      };
    case 'Salon News & Announcements':
      return {
        ...base,
        category,
        preheader: 'Updates from Irum Khan Salon & Academy in Islamabad.',
        eyebrow: 'Salon News',
        headline: 'Updates From G-10 & F-6.',
        editorialIntro: `Dear ${greetingName}, here is the latest from Irum Khan Salon & Academy.`,
        editorialBody:
          'We share bridal booking dates, academy course schedules, and branch updates here first so planning your visit stays simple.',
        tipsTitle: 'Quick Links',
        tips: [
          {
            title: 'Two Branches in Islamabad',
            body: 'Visit us at G-10/4 (Centre Power Market) or F-6 Markaz (Super Market).',
          },
          {
            title: 'Pivot Point Academy',
            body: 'Message us to ask about upcoming dates for our 10-day Professional Makeup Course.',
          },
          {
            title: 'WhatsApp Booking Help',
            body: 'G-10: 0333 4113322 · F-6: 0331 4113322.',
          },
        ],
        offerLabel: 'Bridal Bookings',
        offerHeadline: 'Book Wedding Dates Early',
        offerDescription:
          'Reserve early for Engagement, Nikah, Mehndi, Barat, and Walima makeup.',
        offerNote: 'G-10 & F-6, Islamabad',
        ctaLabel: 'Contact Our Branches',
        ctaUrl: `${cleanSite}/contact`,
      };
    case 'Exclusive Customer Promotions':
      return {
        ...base,
        category,
        preheader: 'Offers and gift vouchers from Irum Khan Salon.',
        eyebrow: 'Subscriber Offers',
        headline: 'Thoughtful Offers for Subscribers.',
        editorialIntro: `Dear ${greetingName}, thank you for staying in touch with us.`,
        editorialBody:
          'We share subscriber updates and gift voucher reminders here whenever new offers open.',
        tipsTitle: 'Ways to Save Time',
        tips: [
          {
            title: 'Group Your Services',
            body: 'Book hair, skin, and nails together in one visit.',
          },
          {
            title: 'Gift Vouchers',
            body: 'Send a digital gift voucher for birthdays, weddings, and family milestones.',
          },
          {
            title: 'Digital Stamp Card',
            body: 'Collect 1 stamp per paid visit of PKR 3,000+ toward free rewards.',
          },
        ],
        offerLabel: 'Gift an Experience',
        offerHeadline: 'Salon Gift Vouchers',
        offerDescription:
          'Treat yourself or someone special at Irum Khan Salon & Academy.',
        offerNote: 'Available at G-10 and F-6',
        ctaLabel: 'View Gift Vouchers',
        ctaUrl: `${cleanSite}/gifts`,
      };
    case 'Loyalty Programme Updates':
      return {
        ...base,
        category,
        preheader: 'Your digital stamp card updates at Irum Khan Salon.',
        eyebrow: 'Digital Stamp Card',
        headline: 'Every Visit Brings You Closer.',
        editorialIntro: `Dear ${greetingName}, here is how our simple digital stamp card works.`,
        editorialBody:
          'Collect 1 stamp for every paid visit of PKR 3,000 or more at G-10 or F-6. Redeem 5 stamps for a free hair wash and blow-dry, or 10 stamps for a free manicure or pedicure.',
        tipsTitle: 'How to Collect Stamps',
        tips: [
          {
            title: 'Share Your Number at Checkout',
            body: 'Let reception know your mobile number so your stamp is added after payment.',
          },
          {
            title: '5 Stamps Reward',
            body: 'Enjoy a free hair wash and blow-dry.',
          },
          {
            title: '10 Stamps Reward',
            body: 'Enjoy a free manicure or pedicure.',
          },
        ],
        offerLabel: 'Digital Stamp Card',
        offerHeadline: 'Simple, Clear Rewards',
        offerDescription:
          'Message your branch on WhatsApp anytime to check your stamp count.',
        offerNote: 'G-10: 0333 4113322 · F-6: 0331 4113322',
        ctaLabel: 'See Stamp Card',
        ctaUrl: `${cleanSite}/rewards`,
      };
    case 'Special Events & Celebrations':
      return {
        ...base,
        category,
        preheader: 'Wedding season reminders and academy dates.',
        eyebrow: 'Events & Dates',
        headline: 'Moments Worth Preparing For.',
        editorialIntro: `Dear ${greetingName}, here is how to plan ahead for upcoming events.`,
        editorialBody:
          'Whether it is a family wedding or a makeup course intake, booking early makes everything smoother.',
        tipsTitle: 'Planning Tips',
        tips: [
          {
            title: 'Book Bridal Makeup Early',
            body: 'Confirm your event date and preferred branch well ahead of wedding season.',
          },
          {
            title: 'Family Group Visits',
            body: 'Message us on WhatsApp to arrange times for sisters and family members.',
          },
          {
            title: 'See Our Work',
            body: 'Follow @irumkhansalon on Instagram or browse our website gallery.',
          },
        ],
        offerLabel: 'Gallery',
        offerHeadline: 'Explore Our Work',
        offerDescription:
          'Browse bridal makeup, hair colour, and skin care photos from our branches.',
        offerNote: 'G-10 & F-6, Islamabad',
        ctaLabel: 'View Gallery',
        ctaUrl: `${cleanSite}/gallery`,
      };
    case 'Beauty Tips & Advice':
    default:
      return {
        ...base,
        category: 'Beauty Tips & Advice',
        preheader: 'Simple hair, skin, and makeup tips from Irum Khan Salon.',
        eyebrow: 'Beauty Tips',
        headline: 'Simple Habits for Healthy Hair & Skin.',
        editorialIntro: `Dear ${greetingName}, welcome to this issue of ${NEWSLETTER_BRAND.name}.`,
        editorialBody:
          'Great results start with simple daily care—gentle cleansing, regular moisture, and realistic advice tailored to your hair and skin.',
        tipsTitle: 'Three Easy Tips',
        tips: [
          {
            title: 'Moisturise Before Makeup',
            body: 'Wait a few minutes after moisturiser before applying foundation for a smoother finish.',
          },
          {
            title: 'Finish With Cool Air',
            body: 'A quick cool blast at the end of a blow-dry helps hair stay smooth and shiny.',
          },
          {
            title: 'Weekly Hair Mask',
            body: 'Use a gentle mask on your ends once a week to keep coloured hair soft.',
          },
        ],
        offerLabel: 'Need Advice?',
        offerHeadline: 'Talk to Our Team',
        offerDescription:
          'Not sure which haircut, colour, or facial is right for you? Book a consultation at G-10 or F-6.',
        offerNote: 'G-10: 0333 4113322 · F-6: 0331 4113322',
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
              <img src="${safeHero}" alt="Irum Khan Salon" width="600" style="display: block; width: 100%; max-width: 600px; height: auto; border: 0;" />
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
              <p style="margin: 0 0 8px 0;">G-10: 3C, Centre Power Market, Street 41, G-10/4, Islamabad · WhatsApp: 0333 4113322 · Tel: 051 2352244<br />F-6: Basement, 1 Agha Khan Road, F-6 Markaz (Super Market), Islamabad · WhatsApp: 0331 4113322</p>
              <p style="margin: 0 0 16px 0;">
                <a href="https://www.instagram.com/irumkhansalon/" style="color: #B99A78; text-decoration: none; margin: 0 8px; letter-spacing: 1px; text-transform: uppercase; font-size: 10px;">@irumkhansalon</a>
                <a href="${safeSite}" style="color: #B99A78; text-decoration: none; margin: 0 8px; letter-spacing: 1px; text-transform: uppercase; font-size: 10px;">Website</a>
                <a href="${safeSite}/rewards" style="color: #B99A78; text-decoration: none; margin: 0 8px; letter-spacing: 1px; text-transform: uppercase; font-size: 10px;">Stamp Card</a>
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

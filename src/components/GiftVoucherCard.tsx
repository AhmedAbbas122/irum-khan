import { Download, Printer } from 'lucide-react';
import { formatPkr } from '../data/giftData';
import type {
  GiftPersonalisation,
  GiftSelection,
  PaymentStatus,
} from '../types/gifts';

interface GiftVoucherCardProps {
  selection: GiftSelection;
  personalisation: GiftPersonalisation;
  voucherCode: string;
  paymentStatus?: PaymentStatus;
  expiryPlaceholder?: string;
  showActions?: boolean;
}

export function GiftVoucherCard({
  selection,
  personalisation,
  voucherCode,
  paymentStatus,
  expiryPlaceholder = 'Valid for 6 months from salon confirmation (Placeholder)',
  showActions = false,
}: GiftVoucherCardProps) {
  const recipientDisplay =
    personalisation.recipientName.trim() || 'Valued Guest';
  const purchaserDisplay =
    personalisation.purchaserName.trim() || 'With Warm Regards';
  const messageDisplay =
    personalisation.message.trim() ||
    'Wishing you an unhurried moment of beauty, calm, and care at Irum Khan Salon.';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPreview = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Charcoal luxury backdrop
    ctx.fillStyle = '#171513';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle double gold border
    ctx.strokeStyle = '#B99A78';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);
    ctx.strokeStyle = 'rgba(232, 213, 196, 0.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(46, 46, canvas.width - 92, canvas.height - 92);

    // Top header accent
    ctx.fillStyle = '#B99A78';
    ctx.font = '500 18px Manrope, sans-serif';
    ctx.fillText('IRUM KHAN SALON & ACADEMY  ·  GIFT VOUCHER', 84, 108);

    // Demo ribbon note
    ctx.fillStyle = '#9B322C';
    ctx.fillRect(890, 82, 226, 36);
    ctx.fillStyle = '#F5EFE8';
    ctx.font = '600 14px Manrope, sans-serif';
    ctx.fillText('DEMONSTRATION PREVIEW', 912, 105);

    // Recipient
    ctx.fillStyle = '#A99586';
    ctx.font = '500 16px Manrope, sans-serif';
    ctx.fillText(`PRESENTED TO  ·  ${personalisation.occasion.toUpperCase()}`, 84, 184);

    ctx.fillStyle = '#F5EFE8';
    ctx.font = '400 58px Georgia, serif';
    ctx.fillText(recipientDisplay, 84, 248);

    // Gifted Selection
    ctx.fillStyle = '#E8D5C4';
    ctx.font = '400 32px Georgia, serif';
    ctx.fillText(selection.title, 84, 330);

    ctx.fillStyle = '#B99A78';
    ctx.font = '600 26px Manrope, sans-serif';
    ctx.fillText(formatPkr(selection.priceAmount), 84, 375);

    // Personal Message (wrapped)
    ctx.fillStyle = '#E8D5C4';
    ctx.font = 'italic 22px Georgia, serif';
    const words = `"${messageDisplay}"`.split(' ');
    let line = '';
    let y = 445;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 1000) {
        ctx.fillText(line, 84, y);
        line = w;
        y += 32;
        if (y > 545) break;
      } else {
        line = test;
      }
    }
    if (line && y <= 545) ctx.fillText(line, 84, y);

    // Footer metadata
    ctx.strokeStyle = 'rgba(232, 213, 196, 0.2)';
    ctx.beginPath();
    ctx.moveTo(84, 595);
    ctx.lineTo(1116, 595);
    ctx.stroke();

    ctx.fillStyle = '#A99586';
    ctx.font = '500 15px Manrope, sans-serif';
    ctx.fillText(`FROM: ${purchaserDisplay}`, 84, 636);
    ctx.fillText(`CODE: ${voucherCode}`, 84, 666);
    ctx.fillText(`FORMAT: ${personalisation.format === 'printed' ? 'Printed Gift Voucher (Demo)' : 'Digital Gift Voucher'}`, 520, 636);
    ctx.fillText(`EXPIRY: ${expiryPlaceholder}`, 520, 666);

    const link = document.createElement('a');
    link.download = `${voucherCode}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const statusText =
    paymentStatus === 'Awaiting Cash Payment'
      ? 'Awaiting Cash Payment · Not Confirmed'
      : paymentStatus === 'Paid'
        ? 'Demo Payment: Paid · Preview Only'
        : paymentStatus === 'Pending'
          ? 'Demo Payment: Pending · Preview Only'
          : paymentStatus === 'Failed'
            ? 'Demo Payment: Failed · Preview Only'
            : paymentStatus === 'Refunded'
              ? 'Demo Payment: Refunded · Preview Only'
              : 'Live Voucher Preview · Demo';

  return (
    <div className="space-y-4">
      <div
        id="printable-gift-voucher"
        className="bg-[#171513] text-[#F5EFE8] border border-[#B99A78]/50 p-6 sm:p-9 relative overflow-hidden"
      >
        <div className="border border-[#E8D5C4]/20 p-5 sm:p-8 space-y-6">
          {/* Top Brand Row */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-3.5">
              <img
                src="/assets/aistudio/image_4967b36d.png"
                alt="Irum Khan Salon & Academy crest"
                className="w-11 h-11 object-cover rounded-sm shrink-0"
              />
              <div>
                <p className="font-serif-editorial text-xl sm:text-2xl tracking-[0.1em] uppercase text-[#F5EFE8]">
                  Irum Khan
                </p>
                <p className="text-[10px] tracking-[0.22em] uppercase text-[#B99A78]">
                  Salon &amp; Academy · Gift Voucher
                </p>
              </div>
            </div>

            <div className="text-right space-y-1">
              <span className="inline-block px-2.5 py-1 text-[10px] tracking-[0.16em] uppercase bg-[#9B322C] text-[#F5EFE8]">
                {statusText}
              </span>
              <p className="text-[11px] tracking-[0.14em] uppercase text-[#A99586]">
                {personalisation.format === 'printed'
                  ? 'Printed Presentation (Demo)'
                  : 'Digital Edition'}
              </p>
            </div>
          </div>

          {/* Recipient & Selection */}
          <div className="space-y-4">
            <div>
              <p className="text-[11px] tracking-[0.18em] uppercase text-[#A99586]">
                Prepared For · {personalisation.occasion}
              </p>
              <p className="font-serif-editorial text-3xl sm:text-4xl text-[#F5EFE8] mt-1">
                {recipientDisplay}
              </p>
            </div>

            <div className="liquid-glass-dark rounded-xl bg-[#0D0C0B]/70 border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-[0.16em] uppercase text-[#B99A78]">
                  {selection.subtitle}
                </p>
                <p className="font-serif-editorial text-2xl text-[#E8D5C4] mt-0.5">
                  {selection.title}
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <p className="text-[10px] tracking-[0.16em] uppercase text-[#A99586]">
                  Voucher Value
                </p>
                <p className="font-serif-editorial text-2xl text-[#F5EFE8] tabular-nums">
                  {formatPkr(selection.priceAmount)}
                </p>
              </div>
            </div>

            <blockquote className="font-serif-editorial italic text-lg sm:text-xl leading-relaxed text-[#E8D5C4]/90 pt-1">
              &ldquo;{messageDisplay}&rdquo;
            </blockquote>
          </div>

          {/* Footer Details & Placeholders */}
          <div className="pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <p className="text-[#A99586]">
                From: <span className="text-[#F5EFE8]">{purchaserDisplay}</span>
              </p>
              <p className="text-[#A99586] tabular-nums">
                Demo Code:{' '}
                <span className="text-[#B99A78] font-medium">{voucherCode}</span>
              </p>
            </div>
            <div className="space-y-1 sm:text-right text-[#A99586]">
              <p>{expiryPlaceholder}</p>
              <p className="text-[11px] text-[#A99586]/80">
                Terms: Redeemable by appointment only. Non-refundable demonstration voucher; subject to official salon policy.
              </p>
            </div>
          </div>
        </div>
      </div>

      {showActions && (
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <button
            type="button"
            onClick={handlePrint}
            className="btn-luxury rounded-xl inline-flex items-center gap-2 px-5 py-3 bg-[#171513] text-[#F5EFE8] text-xs tracking-[0.15em] uppercase hover:bg-[#9B322C]"
          >
            <Printer className="w-4 h-4" />
            <span>Print Voucher</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPreview}
            className="btn-luxury rounded-xl inline-flex items-center gap-2 px-5 py-3 border border-[#171513]/25 text-[#171513] text-xs tracking-[0.15em] uppercase hover:border-[#171513]"
          >
            <Download className="w-4 h-4" />
            <span>Download Preview (PNG)</span>
          </button>
        </div>
      )}
    </div>
  );
}

export function formatTimeDisplay(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatServicePrice(
  priceAmount: number | null,
  priceDisplay: string | null,
  showPrices: boolean,
): string {
  if (!showPrices) return 'Contact us for pricing';
  if (priceDisplay) return priceDisplay;
  if (priceAmount !== null && priceAmount !== undefined) {
    return `PKR ${priceAmount.toLocaleString()}`;
  }
  return 'Contact us for pricing';
}

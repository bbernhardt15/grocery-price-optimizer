export function formatMoney(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `$${value.toFixed(2)}`;
}

export function formatUnitPrice(offer: { unitPriceText?: string; unitPrice?: number } | undefined): string {
  if (!offer) return "";
  if (offer.unitPriceText) return offer.unitPriceText;
  if (offer.unitPrice != null && Number.isFinite(offer.unitPrice)) return `${formatMoney(offer.unitPrice)}/ea`;
  return "";
}

export function savingsAmount(regular: number | undefined, price: number): number | null {
  if (regular == null || !Number.isFinite(regular) || regular <= price) return null;
  return Math.round((regular - price) * 100) / 100;
}

export function fiveDigitZip(value: string): string {
  return value.replace(/\D/g, "").slice(0, 5);
}

export function isFiveDigitZip(value: string): boolean {
  return /^\d{5}$/.test(value);
}

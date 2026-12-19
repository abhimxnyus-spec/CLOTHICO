export interface GstLineItem {
  name: string;
  garmentType?: string;
  quantity: number;
  unitPrice: number;
  hsn: string;
  gstRate: number; // percent: 5 or 12
  grossAmount: number;
  taxableValue: number;
  taxAmount: number;
}

export interface GstSummary {
  isIntraState: boolean; // J&K (CGST + SGST) vs outside J&K (IGST)
  lines: GstLineItem[];
  totalGross: number;
  totalTaxable: number;
  totalTax: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export function getHsnCode(garmentType?: string): string {
  switch (garmentType) {
    case 'hoodie':
    case 'double-zipper':
    case 'acid-wash':
      return '6110'; // Sweatshirts, pullovers, knitted hoodies
    case 'tote-bag':
      return '4202'; // Canvas tote bags
    case 'oversized-tee':
    case 'waffle-tee':
    default:
      return '6109'; // T-shirts, knitted cotton tees
  }
}

export function getApparelGstRate(unitPrice: number): number {
  // Indian GST apparel slab: 5% for garments <= ₹1,000, 12% above ₹1,000 (tax-inclusive MRP)
  return unitPrice > 1000 ? 12 : 5;
}

export function isJammuKashmirAddress(address?: string): boolean {
  if (!address) return true; // default local pickup/Jammu
  const lower = address.toLowerCase();
  if (
    lower.includes('jammu') ||
    lower.includes('j&k') ||
    lower.includes('kashmir') ||
    lower.includes('ranibagh') ||
    lower.includes('satwari') ||
    lower.includes('srinagar') ||
    lower.includes('udhampur') ||
    lower.includes('kathua')
  ) {
    return true;
  }
  const pinMatch = address.match(/\b(1[89]\d{4})\b/);
  return Boolean(pinMatch);
}

export function calculateOrderGst(
  items: Array<{
    name: string;
    garmentType?: string;
    quantity: number;
    price: number;
  }>,
  address?: string
): GstSummary {
  const isIntraState = isJammuKashmirAddress(address);
  let totalGross = 0;
  let totalTaxable = 0;
  let totalTax = 0;

  const lines: GstLineItem[] = items.map((item) => {
    const qty = Math.max(1, Number(item.quantity || 1));
    const unitPrice = Math.max(0, Number(item.price || 0));
    const grossAmount = unitPrice * qty;
    const gstRate = getApparelGstRate(unitPrice);
    const taxableValue = round2(grossAmount / (1 + gstRate / 100));
    const taxAmount = round2(grossAmount - taxableValue);

    totalGross += grossAmount;
    totalTaxable += taxableValue;
    totalTax += taxAmount;

    return {
      name: item.name,
      garmentType: item.garmentType,
      quantity: qty,
      unitPrice,
      hsn: getHsnCode(item.garmentType),
      gstRate,
      grossAmount: round2(grossAmount),
      taxableValue,
      taxAmount,
    };
  });

  totalGross = round2(totalGross);
  totalTaxable = round2(totalTaxable);
  totalTax = round2(totalTax);

  const cgst = isIntraState ? round2(totalTax / 2) : 0;
  const sgst = isIntraState ? round2(totalTax - cgst) : 0;
  const igst = isIntraState ? 0 : totalTax;

  return {
    isIntraState,
    lines,
    totalGross,
    totalTaxable,
    totalTax,
    cgst,
    sgst,
    igst,
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

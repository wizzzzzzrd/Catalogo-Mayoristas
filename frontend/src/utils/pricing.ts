import type { Product } from "../types";

export interface VolumeDiscountRule {
  minQuantity: number;
  percentage: number;
}

export interface CustomerTypeDiscountRule {
  customerType: string;
  percentage: number;
}

export interface DiscountableItem {
  basePrice: number;
  volumeDiscounts?: VolumeDiscountRule[] | null;
  customerTypeDiscounts?: CustomerTypeDiscountRule[] | null;
}

export function calculateDiscountedPriceFromRules(
  item: DiscountableItem,
  quantity: number,
  customerType?: string,
): number {
  let discountPct = 0;

  if (customerType) {
    const rule = item.customerTypeDiscounts?.find(
      (r) => r.customerType === customerType,
    );
    if (rule) discountPct += rule.percentage;
  }

  const applicable = (item.volumeDiscounts ?? []).filter(
    (r) => quantity >= r.minQuantity,
  );
  if (applicable.length > 0) {
    const best = applicable.reduce((max, r) =>
      r.percentage > max.percentage ? r : max,
    );
    discountPct += best.percentage;
  }

  discountPct = Math.min(discountPct, 100);
  return Number((item.basePrice * (1 - discountPct / 100)).toFixed(2));
}

export function calculateDiscountedPrice(
  product: Product,
  quantity: number,
  customerType?: string,
): number {
  return calculateDiscountedPriceFromRules(
    {
      basePrice: Number(product.basePrice),
      volumeDiscounts: product.volumeDiscounts,
      customerTypeDiscounts: product.customerTypeDiscounts,
    },
    quantity,
    customerType,
  );
}

export function bestVolumeDiscountPercentage(product: Product): number {
  if (!product.volumeDiscounts || product.volumeDiscounts.length === 0)
    return 0;
  return Math.max(...product.volumeDiscounts.map((r) => r.percentage));
}

export function nextVolumeTier(
  item: DiscountableItem,
  quantity: number,
): { needed: number; percentage: number } | null {
  const upcoming = (item.volumeDiscounts ?? [])
    .filter((r) => r.minQuantity > quantity)
    .sort((a, b) => a.minQuantity - b.minQuantity);
  if (upcoming.length === 0) return null;
  const next = upcoming[0];
  return { needed: next.minQuantity - quantity, percentage: next.percentage };
}

export const CUSTOMER_TYPE_LABELS: Record<string, string> = {
  GUEST: "Invitado",
  REGULAR: "Regular",
  WHOLESALE: "Mayorista",
  VIP: "VIP",
};

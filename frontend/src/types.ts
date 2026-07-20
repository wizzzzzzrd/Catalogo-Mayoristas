export interface ProductImage {
  id: string;
  url: string;
  position: number;
}

export interface ProductVariantOption {
  id: string;
  value: string;
  variantGroup: { id: string; name: string };
}

export interface ProductVariant {
  id: string;
  isActive: boolean;
  variantOption: ProductVariantOption;
}

export interface VolumeDiscountRule {
  minQuantity: number;
  percentage: number;
}

export interface CustomerTypeDiscountRule {
  customerType: "REGULAR" | "WHOLESALE" | "VIP";
  percentage: number;
}

export interface Product {
  id: string;
  title: string;
  sku: string;
  description: string | null;
  basePrice: string;
  moqQuantity: number;
  unitType: "PIECE" | "BOX";
  piecesPerBox: number | null;
  visibleTo: ("GUEST" | "REGULAR" | "WHOLESALE" | "VIP")[];
  customerTypeDiscounts: CustomerTypeDiscountRule[] | null;
  volumeDiscounts: VolumeDiscountRule[] | null;
  inventoryMode: "TRACKED" | "UNLIMITED";
  stockQuantity: number | null;
  color: string | null;
  colorHex: string | null;
  colorGroupId: string | null;
  colorSiblings?: {
    id: string;
    color: string | null;
    colorHex: string | null;
    images: { url: string }[];
  }[];
  categoryId: string | null;
  images: ProductImage[];
  variants: ProductVariant[];
}

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  lineId: string;
  productId: string;
  variantOptionIds?: string[];
  variantLabel?: string;
  title: string;
  imageUrl?: string;
  basePrice: number;
  volumeDiscounts?: { minQuantity: number; percentage: number }[];
  customerTypeDiscounts?: { customerType: string; percentage: number }[];
  moqQuantity: number;
  quantity: number;
}
interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, "lineId">) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (item) => {
        const variantKey = [...(item.variantOptionIds ?? [])].sort().join(",");
        const lineId = `${item.productId}:${variantKey || "none"}`;
        const existing = get().items.find((i) => i.lineId === lineId);
        if (existing) {
          set({
            items: get().items.map((i) =>
              i.lineId === lineId
                ? { ...i, quantity: i.quantity + item.quantity }
                : i,
            ),
          });
        } else {
          set({ items: [...get().items, { ...item, lineId }] });
        }
      },
      updateQuantity: (lineId, quantity) => {
        set({
          items: get().items.map((i) =>
            i.lineId === lineId ? { ...i, quantity } : i,
          ),
        });
      },
      removeItem: (lineId) => {
        set({ items: get().items.filter((i) => i.lineId !== lineId) });
      },
      clear: () => set({ items: [] }),
    }),
    { name: "mayorista-cart" },
  ),
);

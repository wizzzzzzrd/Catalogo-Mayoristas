import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { Product } from "../types";
import { useCartStore } from "../store/cartStore";
import { bestVolumeDiscountPercentage } from "../utils/pricing";

export default function ProductCard({
  product,
  to,
  showQuickAdd,
}: {
  product: Product;
  to: string;
  showQuickAdd?: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const images = product.images;

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setActiveIndex(index);
  };

  const goTo = (index: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
    setActiveIndex(index);
  };

  const goRelative = (delta: number, e: React.MouseEvent) => {
    const next = Math.min(Math.max(activeIndex + delta, 0), images.length - 1);
    goTo(next, e);
  };

  const hasVariants = product.variants?.some((v) => v.isActive);
  const bestDiscount = bestVolumeDiscountPercentage(product);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (hasVariants) {
      navigate(to);
      return;
    }

    addItem({
      productId: product.id,
      title: product.title,
      imageUrl: product.images[0]?.url,
      basePrice: Number(product.basePrice),
      volumeDiscounts: product.volumeDiscounts ?? undefined,
      customerTypeDiscounts: product.customerTypeDiscounts ?? undefined,
      moqQuantity: product.moqQuantity,
      quantity: product.moqQuantity,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };

  return (
    <Link to={to} className="group block">
      {/* Contenedor de la Imagen */}
      <div
        className="relative bg-neutral-100 overflow-hidden"
        style={{ aspectRatio: "2 / 3" }}
      >
        {images.length > 0 ? (
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="flex h-full overflow-x-auto snap-x snap-mandatory scrollbar-none"
          >
            {images.map((img) => (
              <img
                key={img.id}
                src={img.url}
                alt={product.title}
                loading="lazy"
                style={{ flex: "0 0 100%" }}
                className="h-full object-cover snap-start transition-transform duration-700 group-hover:scale-[1.03]"
              />
            ))}
          </div>
        ) : (
          <div className="h-full w-full flex items-center justify-center text-neutral-300 text-xs uppercase tracking-wider">
            Sin imagen
          </div>
        )}

        {images.length > 1 && (
          <>
            <button
              onClick={(e) => goRelative(-1, e)}
              className="hidden md:flex absolute left-1 top-1/2 -translate-y-1/2 w-7 h-7 items-center justify-center bg-white/80 text-neutral-900 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Imagen anterior"
            >
              ‹
            </button>
            <button
              onClick={(e) => goRelative(1, e)}
              className="hidden md:flex absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 items-center justify-center bg-white/80 text-neutral-900 text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Siguiente imagen"
            >
              ›
            </button>

            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={(e) => goTo(i, e)}
                  className="p-1"
                  aria-label={`Ver imagen ${i + 1}`}
                >
                  <span
                    className={`block h-1 rounded-full transition-all ${
                      i === activeIndex
                        ? "w-3 bg-neutral-900"
                        : "w-1 bg-neutral-900/30"
                    }`}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Información del Producto */}
      <div className="pt-2.5 space-y-0.5">
        {/* Contenedor Flex para el título y el botón QuickAdd */}
        <div className="flex justify-between items-start gap-2">
          <p className="text-[13px] text-neutral-900 leading-snug line-clamp-2 flex-1">
            {product.title}
          </p>

          {showQuickAdd && (
            <button
              onClick={handleQuickAdd}
              aria-label="Agregar al pedido"
              className="w-7 h-7 flex-shrink-0 flex items-center justify-center bg-white text-neutral-900 text-3xl"
            >
              {added ? "✓" : "+"}
            </button>
          )}
        </div>

        <p className="text-[13px] text-neutral-500">
          ${Number(product.basePrice).toFixed(2)}
        </p>
        <p className="text-[11px] uppercase tracking-wide text-neutral-400">
          Mín. {product.moqQuantity} pz
        </p>
        {bestDiscount > 0 && (
          <p className="text-[11px] uppercase tracking-wide text-green-600">
            Hasta -{bestDiscount}% por volumen
          </p>
        )}
      </div>
    </Link>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCartStore } from "../store/cartStore";
import { useClientAuthStore } from "../store/clientAuthStore";
import { fetchMyProfile } from "../api/publicApi";
import { calculateDiscountedPriceFromRules } from "../utils/pricing";

export default function CartPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { items, updateQuantity, removeItem } = useCartStore();
  const isLoggedIn = !!useClientAuthStore((s) => s.accessToken);
  const [customerType, setCustomerType] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    if (!slug || !isLoggedIn) return;
    fetchMyProfile(slug)
      .then((profile) => setCustomerType(profile.customerType))
      .catch(() => setCustomerType(undefined));
  }, [slug, isLoggedIn]);

  const pricedItems = items.map((item) => ({
    ...item,
    unitPrice: calculateDiscountedPriceFromRules(
      item,
      item.quantity,
      customerType,
    ),
  }));

  const subtotal = pricedItems.reduce(
    (sum, i) => sum + i.unitPrice * i.quantity,
    0,
  );

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-sm text-neutral-500">Tu carrito está vacío</p>
        <Link
          to={`/tienda/${slug}/catalogo`}
          className="text-sm underline text-neutral-900"
        >
          Ir al catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-32">
      <header className="sticky top-0 bg-white/95 backdrop-blur border-b border-neutral-200 px-4 py-3.5 z-10 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="text-neutral-900 text-lg leading-none"
        >
          ←
        </button>
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Tu pedido
        </h1>
      </header>

      <div className="divide-y divide-neutral-100">
        {pricedItems.map((item) => (
          <div key={item.lineId} className="flex gap-3 p-4">
            <div
              className="w-20 bg-neutral-100 flex-shrink-0"
              style={{ aspectRatio: "2 / 3" }}
            >
              {item.imageUrl && (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] text-neutral-900 line-clamp-2">
                {item.title}
              </p>
              {item.variantLabel && (
                <p className="text-[11px] text-neutral-400">
                  {item.variantLabel}
                </p>
              )}
              <div className="flex items-baseline gap-2 mt-1">
                <p className="text-[13px] text-neutral-900">
                  ${item.unitPrice.toFixed(2)} / pza
                </p>
                {item.unitPrice < item.basePrice && (
                  <p className="text-[11px] text-neutral-400 line-through">
                    ${item.basePrice.toFixed(2)}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between mt-3">
                <div className="inline-flex items-center border border-neutral-300">
                  <button
                    onClick={() =>
                      updateQuantity(
                        item.lineId,
                        Math.max(item.moqQuantity, item.quantity - 1),
                      )
                    }
                    disabled={item.quantity <= item.moqQuantity}
                    className="w-8 h-8 flex items-center justify-center text-neutral-700 disabled:opacity-30"
                  >
                    −
                  </button>
                  <span className="w-10 text-center text-sm">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() =>
                      updateQuantity(item.lineId, item.quantity + 1)
                    }
                    className="w-8 h-8 flex items-center justify-center text-neutral-700"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => removeItem(item.lineId)}
                  className="text-xs text-neutral-400 underline"
                >
                  Quitar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-neutral-200 p-4 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-neutral-500">Subtotal</span>
          <span className="text-neutral-900 font-medium">
            ${subtotal.toFixed(2)}
          </span>
        </div>
        <button
          onClick={() => navigate(`/tienda/${slug}/checkout`)}
          className="w-full bg-neutral-900 text-white py-3.5 text-[13px] uppercase tracking-[0.1em] font-medium"
        >
          Continuar pedido
        </button>
      </div>
    </div>
  );
}

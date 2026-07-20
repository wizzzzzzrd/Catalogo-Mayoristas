import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { fetchPublicProduct, fetchMyProfile } from "../api/publicApi";
import type { Product } from "../types";
import { useCartStore } from "../store/cartStore";
import { useClientAuthStore } from "../store/clientAuthStore";
import {
  calculateDiscountedPrice,
  nextVolumeTier,
  CUSTOMER_TYPE_LABELS,
} from "../utils/pricing";

export default function PublicProductDetailPage() {
  const { slug, id } = useParams<{ slug: string; id: string }>();
  const navigate = useNavigate();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [customerType, setCustomerType] = useState<string | undefined>(
    undefined,
  );
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, string>
  >({});
  const addItem = useCartStore((s) => s.addItem);
  const cartCount = useCartStore((s) => s.items.length);
  const clientAccessToken = useClientAuthStore((s) => s.accessToken);
  const clientLogout = useClientAuthStore((s) => s.logout);
  const isLoggedIn = !!clientAccessToken;

  useEffect(() => {
    if (!slug || !id) return;
    fetchPublicProduct(slug, id).then((p) => {
      setProduct(p);
      setQuantity(p.moqQuantity);
    });
  }, [slug, id]);

  useEffect(() => {
    if (!slug || !isLoggedIn) return;
    fetchMyProfile(slug)
      .then((profile) => setCustomerType(profile.customerType))
      .catch(() => setCustomerType(undefined));
  }, [slug, isLoggedIn]);

  const activeVariantsByGroup = useMemo(() => {
    if (!product) return [];
    const map = new Map<
      string,
      { groupName: string; options: { id: string; value: string }[] }
    >();
    product.variants
      .filter((v) => v.isActive)
      .forEach((v) => {
        const groupId = v.variantOption.variantGroup.id;
        const groupName = v.variantOption.variantGroup.name;
        if (!map.has(groupId)) map.set(groupId, { groupName, options: [] });
        map.get(groupId)!.options.push({
          id: v.variantOption.id,
          value: v.variantOption.value,
        });
      });
    return Array.from(map.entries()).map(([groupId, data]) => ({
      groupId,
      ...data,
    }));
  }, [product]);

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-400 text-sm">
        Cargando...
      </div>
    );
  }

  const [heroImage, ...restImages] = product.images;
  const unitLabel = product.unitType === "BOX" ? "caja" : "pieza";
  const unitLabelPlural = product.unitType === "BOX" ? "cajas" : "piezas";

  const decrease = () =>
    setQuantity((q) => Math.max(product.moqQuantity, q - 1));
  const increase = () => setQuantity((q) => q + 1);

  const unitPrice = calculateDiscountedPrice(product, quantity, customerType);
  const basePrice = Number(product.basePrice);
  const hasDiscount = unitPrice < basePrice;

  const customerDiscountRule = customerType
    ? product.customerTypeDiscounts?.find(
        (r) => r.customerType === customerType,
      )
    : undefined;

  const tier = nextVolumeTier(
    {
      basePrice,
      volumeDiscounts: product.volumeDiscounts,
      customerTypeDiscounts: product.customerTypeDiscounts,
    },
    quantity,
  );

  const allVariantsSelected = activeVariantsByGroup.every(
    (g) => selectedVariants[g.groupId],
  );
  const canAddToCart =
    activeVariantsByGroup.length === 0 || allVariantsSelected;

  const handleAddToCart = () => {
    if (!canAddToCart) return;
    const variantOptionIds =
      activeVariantsByGroup.length > 0
        ? Object.values(selectedVariants)
        : undefined;
    const variantLabel =
      activeVariantsByGroup.length > 0
        ? activeVariantsByGroup
            .map((g) => {
              const optId = selectedVariants[g.groupId];
              const opt = g.options.find((o) => o.id === optId);
              return opt ? `${g.groupName}: ${opt.value}` : null;
            })
            .filter(Boolean)
            .join(", ")
        : undefined;

    addItem({
      productId: product.id,
      variantOptionIds,
      variantLabel,
      title: product.title,
      imageUrl: product.images[0]?.url,
      basePrice,
      volumeDiscounts: product.volumeDiscounts ?? undefined,
      customerTypeDiscounts: product.customerTypeDiscounts ?? undefined,
      moqQuantity: product.moqQuantity,
      quantity,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="min-h-screen bg-white pb-24 lg:pb-12">
      <header className="sticky top-0 bg-white/95 backdrop-blur border-b border-neutral-200 px-4 lg:px-8 py-3.5 z-10 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => navigate(-1)}
            className="text-neutral-900 text-lg leading-none flex-shrink-0"
          >
            ←
          </button>
          <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900 line-clamp-1">
            {product.title}
          </h1>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
          {isLoggedIn ? (
            <>
              <Link
                to={`/tienda/${slug}/mis-pedidos`}
                className="text-[11px] uppercase tracking-wide text-neutral-900"
              >
                Mis pedidos
              </Link>
              <button
                onClick={clientLogout}
                className="text-[11px] uppercase tracking-wide text-neutral-400"
              >
                Salir
              </button>
            </>
          ) : (
            <Link
              to={`/tienda/${slug}/cuenta/login`}
              className="text-[11px] uppercase tracking-wide text-neutral-900"
            >
              Iniciar sesión
            </Link>
          )}
          <Link
            to={`/tienda/${slug}/carrito`}
            className="text-[11px] uppercase tracking-wide text-neutral-900"
          >
            Pedido {cartCount > 0 && `(${cartCount})`}
          </Link>
        </div>
      </header>

      <div className="lg:flex lg:gap-12 lg:max-w-6xl lg:mx-auto lg:px-8 lg:pt-8">
        <div className="lg:w-3/5">
          <div
            className="relative bg-neutral-100 overflow-hidden"
            style={{ aspectRatio: "2 / 3" }}
          >
            {heroImage ? (
              <img
                src={heroImage.url}
                alt={product.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-neutral-300 text-xs uppercase tracking-wider">
                Sin imagen
              </div>
            )}
          </div>

          {restImages.length > 0 && (
            <div className="pt-1">
              <div className="grid grid-cols-2 gap-1">
                {restImages.map((img) => (
                  <div
                    key={img.id}
                    className="bg-neutral-100 overflow-hidden"
                    style={{ aspectRatio: "2 / 3" }}
                  >
                    <img
                      src={img.url}
                      alt={product.title}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 lg:px-0 pt-5 lg:pt-0 lg:w-2/5">
          <div className="lg:sticky lg:top-24 space-y-1">
            <p className="text-[15px] text-neutral-900">{product.title}</p>

            <div className="flex items-baseline gap-2">
              <p className="text-[15px] text-neutral-900">
                ${unitPrice.toFixed(2)} / {unitLabel}
              </p>
              {hasDiscount && (
                <p className="text-sm text-neutral-400 line-through">
                  ${basePrice.toFixed(2)}
                </p>
              )}
            </div>

            {customerDiscountRule && (
              <p className="text-xs text-green-600">
                Precio {CUSTOMER_TYPE_LABELS[customerType!] ?? customerType}: -
                {customerDiscountRule.percentage}%
              </p>
            )}

            <p className="text-xs uppercase tracking-wide text-neutral-400 pt-1">
              Pedido mínimo: {product.moqQuantity} {unitLabelPlural}
            </p>
            <p className="text-xs uppercase tracking-wide text-neutral-400">
              {product.unitType === "BOX"
                ? `Se vende por caja${product.piecesPerBox ? ` (${product.piecesPerBox} piezas por caja)` : ""}`
                : "Se vende por pieza"}
            </p>

            {product.colorGroupId && (
              <div className="pt-5">
                <p className="text-xs uppercase tracking-wide text-neutral-400 mb-2">
                  Color{product.color ? `: ${product.color}` : ""}
                </p>
                <div className="flex gap-2">
                  {[
                    {
                      id: product.id,
                      color: product.color,
                      colorHex: product.colorHex,
                    },
                    ...(product.colorSiblings ?? []),
                  ]
                    .sort((a, b) => a.id.localeCompare(b.id))
                    .map((opt) =>
                      opt.id === product.id ? (
                        <span
                          key={opt.id}
                          className="w-7 h-7 border-2 border-neutral-900"
                          style={{ backgroundColor: opt.colorHex ?? "#e5e5e5" }}
                          title={opt.color ?? ""}
                        />
                      ) : (
                        <Link
                          key={opt.id}
                          to={`/tienda/${slug}/producto/${opt.id}`}
                          className="w-7 h-7 border border-neutral-300"
                          style={{ backgroundColor: opt.colorHex ?? "#e5e5e5" }}
                          title={opt.color ?? ""}
                        />
                      ),
                    )}
                </div>
              </div>
            )}

            {activeVariantsByGroup.map((group) => (
              <div key={group.groupId} className="pt-5">
                <p className="text-xs uppercase tracking-wide text-neutral-400 mb-2">
                  {group.groupName}
                </p>
                <div className="flex flex-wrap gap-2">
                  {group.options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() =>
                        setSelectedVariants((prev) => ({
                          ...prev,
                          [group.groupId]: option.id,
                        }))
                      }
                      className={`text-sm px-3.5 py-2 border ${
                        selectedVariants[group.groupId] === option.id
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-300 text-neutral-700"
                      }`}
                    >
                      {option.value}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="pt-6">
              <p className="text-xs uppercase tracking-wide text-neutral-400 mb-2">
                Cantidad
              </p>
              <div className="inline-flex items-center border border-neutral-300">
                <button
                  onClick={decrease}
                  disabled={quantity <= product.moqQuantity}
                  className="w-10 h-10 flex items-center justify-center text-lg text-neutral-700 disabled:opacity-30"
                >
                  −
                </button>
                <span className="w-12 text-center text-sm">{quantity}</span>
                <button
                  onClick={increase}
                  className="w-10 h-10 flex items-center justify-center text-lg text-neutral-700"
                >
                  +
                </button>
              </div>
              {tier && (
                <p className="text-xs text-neutral-500 pt-2">
                  Agrega {tier.needed}{" "}
                  {tier.needed === 1 ? unitLabel : unitLabelPlural} más y baja a
                  -{tier.percentage}%
                </p>
              )}
            </div>

            <div className="pt-6 mt-6 border-t border-neutral-200 space-y-1.5">
              <p className="text-xs uppercase tracking-wide text-neutral-400">
                Tu pedido
              </p>
              <div className="flex justify-between text-sm">
                <span className="text-neutral-500">
                  {quantity} {unitLabelPlural} × ${unitPrice.toFixed(2)}
                </span>
                <span className="text-neutral-900 font-medium">
                  ${(unitPrice * quantity).toFixed(2)}
                </span>
              </div>
              {hasDiscount && (
                <p className="text-xs text-green-600">
                  Ahorras ${((basePrice - unitPrice) * quantity).toFixed(2)} en
                  este pedido
                </p>
              )}
            </div>

            {product.volumeDiscounts && product.volumeDiscounts.length > 0 && (
              <div className="pt-6">
                <p className="text-xs uppercase tracking-wide text-neutral-400 mb-2">
                  Descuentos por volumen
                </p>
                <div className="space-y-1">
                  {[...product.volumeDiscounts]
                    .sort((a, b) => a.minQuantity - b.minQuantity)
                    .map((rule, i) => {
                      const active = quantity >= rule.minQuantity;
                      return (
                        <div
                          key={i}
                          className={`flex justify-between text-sm ${active ? "text-neutral-900" : "text-neutral-500"}`}
                        >
                          <span>
                            {active && "✓ "}
                            {rule.minQuantity}+ {unitLabelPlural}
                          </span>
                          <span>-{rule.percentage}%</span>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            <button
              onClick={handleAddToCart}
              disabled={!canAddToCart}
              className="hidden lg:block w-full mt-8 bg-neutral-900 text-white py-3.5 text-[13px] uppercase tracking-[0.1em] font-medium transition-colors hover:bg-neutral-700 disabled:opacity-40"
            >
              {!canAddToCart
                ? `Elige ${activeVariantsByGroup[0]?.groupName ?? "una opción"}`
                : added
                  ? "Agregado ✓"
                  : "Agregar al pedido"}
            </button>

            {product.description && (
              <div className="pt-8 border-t border-neutral-200 mt-8">
                <p className="text-xs uppercase tracking-wide text-neutral-400 mb-2">
                  Descripción
                </p>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  {product.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-neutral-200 p-4 lg:hidden">
        <button
          onClick={handleAddToCart}
          disabled={!canAddToCart}
          className="w-full bg-neutral-900 text-white py-3.5 text-[13px] uppercase tracking-[0.1em] font-medium transition-colors active:bg-neutral-700 disabled:opacity-40"
        >
          {!canAddToCart
            ? `Elige ${activeVariantsByGroup[0]?.groupName ?? "una opción"}`
            : added
              ? "Agregado ✓"
              : "Agregar al pedido"}
        </button>
      </div>
    </div>
  );
}

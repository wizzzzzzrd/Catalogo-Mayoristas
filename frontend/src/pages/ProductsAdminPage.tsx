import { useEffect, useRef, useState, useCallback } from "react";
import {
  fetchProducts,
  fetchProduct,
  createProduct,
  updateProduct,
  uploadProductImages,
  deleteProductImage,
  linkColorSibling,
} from "../api/products";
import { fetchCategories, type Category } from "../api/categories";
import {
  fetchVariantGroups,
  setProductVariant,
  type VariantGroup,
} from "../api/variantGroups";
import { fetchSettings } from "../api/settings";
import type { Product } from "../types";
import { SearchBar } from "../components/SearchBar";

const CUSTOMER_TYPES = [
  { value: "REGULAR", label: "Regular" },
  { value: "WHOLESALE", label: "Mayorista" },
  { value: "VIP", label: "VIP" },
];

const VISIBILITY_OPTIONS = [
  { value: "GUEST", label: "Invitados (sin cuenta)" },
  { value: "REGULAR", label: "Regular" },
  { value: "WHOLESALE", label: "Mayorista" },
  { value: "VIP", label: "VIP" },
];

const emptyForm = {
  sku: "",
  title: "",
  description: "",
  categoryId: "",
  basePrice: "",
  moqQuantity: "1",
  unitType: "PIECE" as "PIECE" | "BOX",
  piecesPerBox: "",
  inventoryMode: "UNLIMITED" as "UNLIMITED" | "TRACKED",
  stockQuantity: "",
  visibleTo: [] as string[],
  customerTypeDiscounts: [] as { customerType: string; percentage: string }[],
  volumeDiscountMinQty: "",
  volumeDiscountPercentage: "",
  color: "",
  colorHex: "#000000",
};

export default function ProductsAdminPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [inventoryPolicy, setInventoryPolicy] = useState<
    "HYBRID" | "TRACKED" | "UNLIMITED"
  >("HYBRID");
  const isFetchingRef = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [formError, setFormError] = useState("");
  const [variantGroups, setVariantGroups] = useState<VariantGroup[]>([]);
  const [uploading, setUploading] = useState(false);
  const [linkTargetId, setLinkTargetId] = useState("");

  const loadFirstPage = useCallback(async (search: string) => {
    isFetchingRef.current = true;
    setLoadingMore(true);
    try {
      const data = await fetchProducts({ search: search || undefined });
      setProducts(data.items);
      setCursor(data.nextCursor);
      setHasMore(!!data.nextCursor);
    } finally {
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasMore) return;
    isFetchingRef.current = true;
    setLoadingMore(true);
    try {
      const data = await fetchProducts({
        cursor: cursor ?? undefined,
        search: searchTerm || undefined,
      });
      setProducts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        return [...prev, ...data.items.filter((p) => !existingIds.has(p.id))];
      });
      setCursor(data.nextCursor);
      setHasMore(!!data.nextCursor);
    } finally {
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, [cursor, hasMore, searchTerm]);

  useEffect(() => {
    fetchCategories().then(setCategories);
    fetchSettings().then((s) => setInventoryPolicy(s.inventoryPolicy));
  }, []);

  useEffect(() => {
    const timeout = setTimeout(
      () => {
        loadFirstPage(searchTerm);
      },
      searchTerm ? 400 : 0,
    );
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  useEffect(() => {
    if (!sentinelRef.current) return;
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) loadMore();
    });
    observerRef.current.observe(sentinelRef.current);
    return () => observerRef.current?.disconnect();
  }, [loadMore]);

  useEffect(() => {
    if (form.categoryId) {
      fetchVariantGroups(form.categoryId).then(setVariantGroups);
    } else {
      setVariantGroups([]);
    }
  }, [form.categoryId]);

  const resetForm = () => {
    setEditingId(null);
    setEditingProduct(null);
    setVariantGroups([]);
    setForm(emptyForm);
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setEditingProduct(product);
    setForm({
      sku: product.sku,
      title: product.title,
      description: product.description ?? "",
      categoryId: product.categoryId ?? "",
      basePrice: String(product.basePrice),
      moqQuantity: String(product.moqQuantity),
      unitType: product.unitType,
      piecesPerBox: product.piecesPerBox ? String(product.piecesPerBox) : "",
      inventoryMode: product.inventoryMode,
      color: product.color ?? "",
      colorHex: product.colorHex ?? "#000000",
      stockQuantity:
        product.stockQuantity != null ? String(product.stockQuantity) : "",
      visibleTo: product.visibleTo ?? [],
      customerTypeDiscounts: (product.customerTypeDiscounts ?? []).map((d) => ({
        customerType: d.customerType,
        percentage: String(d.percentage),
      })),
      volumeDiscountMinQty: product.volumeDiscounts?.[0]
        ? String(product.volumeDiscounts[0].minQuantity)
        : "",
      volumeDiscountPercentage: product.volumeDiscounts?.[0]
        ? String(product.volumeDiscounts[0].percentage)
        : "",
    });
  };

  const toggleVisibility = (value: string) => {
    setForm((f) => ({
      ...f,
      visibleTo: f.visibleTo.includes(value)
        ? f.visibleTo.filter((v) => v !== value)
        : [...f.visibleTo, value],
    }));
  };

  const addCustomerDiscount = () => {
    setForm((f) => ({
      ...f,
      customerTypeDiscounts: [
        ...f.customerTypeDiscounts,
        { customerType: "WHOLESALE", percentage: "10" },
      ],
    }));
  };

  const updateCustomerDiscount = (
    index: number,
    key: "customerType" | "percentage",
    value: string,
  ) => {
    setForm((f) => ({
      ...f,
      customerTypeDiscounts: f.customerTypeDiscounts.map((d, i) =>
        i === index ? { ...d, [key]: value } : d,
      ),
    }));
  };

  const removeCustomerDiscount = (index: number) => {
    setForm((f) => ({
      ...f,
      customerTypeDiscounts: f.customerTypeDiscounts.filter(
        (_, i) => i !== index,
      ),
    }));
  };

  const refreshEditingProduct = async (id: string) => {
    const updated = await fetchProduct(id);
    setEditingProduct(updated);
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!editingId || !e.target.files || e.target.files.length === 0) return;
    setUploading(true);
    try {
      await uploadProductImages(editingId, Array.from(e.target.files));
      await refreshEditingProduct(editingId);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleLinkColor = async () => {
    if (!editingId || !linkTargetId) return;
    await linkColorSibling(editingId, linkTargetId);
    setLinkTargetId("");
    await refreshEditingProduct(editingId);
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!editingId) return;
    await deleteProductImage(editingId, imageId);
    await refreshEditingProduct(editingId);
  };

  const handleToggleVariant = async (
    variantOptionId: string,
    isActive: boolean,
  ) => {
    if (!editingId) return;
    await setProductVariant(editingId, variantOptionId, isActive);
    await refreshEditingProduct(editingId);
  };

  const isVariantActive = (variantOptionId: string) => {
    return (
      editingProduct?.variants.some(
        (v) => v.variantOption.id === variantOptionId && v.isActive,
      ) ?? false
    );
  };

  const effectiveInventoryMode =
    inventoryPolicy === "HYBRID" ? form.inventoryMode : inventoryPolicy;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      sku: form.sku,
      title: form.title,
      description: form.description || undefined,
      categoryId: form.categoryId || undefined,
      basePrice: Number(form.basePrice),
      moqQuantity: Number(form.moqQuantity),
      unitType: form.unitType,
      color: form.color || undefined,
      colorHex: form.colorHex || undefined,
      piecesPerBox:
        form.unitType === "BOX" && form.piecesPerBox
          ? Number(form.piecesPerBox)
          : undefined,
      inventoryMode: effectiveInventoryMode,
      stockQuantity:
        effectiveInventoryMode === "TRACKED" && form.stockQuantity
          ? Number(form.stockQuantity)
          : undefined,
      visibleTo: form.visibleTo,
      customerTypeDiscounts: form.customerTypeDiscounts.map((d) => ({
        customerType: d.customerType,
        percentage: Number(d.percentage),
      })),
      volumeDiscounts:
        form.volumeDiscountMinQty && form.volumeDiscountPercentage
          ? [
              {
                minQuantity: Number(form.volumeDiscountMinQty),
                percentage: Number(form.volumeDiscountPercentage),
              },
            ]
          : [],
    };

    setFormError("");
    setSuccessMessage("");

    try {
      if (editingId) {
        const updated = await updateProduct(editingId, payload);
        setEditingProduct(updated);
        setProducts((prev) =>
          prev.map((p) => (p.id === updated.id ? updated : p)),
        );
        setSuccessMessage("Producto actualizado");
      } else {
        const created = await createProduct(payload);
        setEditingId(created.id);
        setEditingProduct(created);
        setProducts((prev) => [created, ...prev]);
        setSuccessMessage("Producto creado");
      }
      setTimeout(() => setSuccessMessage(""), 2500);
    } catch (err: any) {
      setFormError(
        err?.response?.data?.message ?? "No se pudo guardar el producto",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <header className="px-4 lg:px-8 py-3.5 border-b border-neutral-200">
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Productos
        </h1>
      </header>

      <div className="lg:flex lg:gap-12 lg:max-w-6xl lg:mx-auto lg:px-8 lg:pt-8">
        <div className="lg:w-2/5 px-4 lg:px-0 pt-4 lg:pt-0">
          <div className="mb-4">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Buscar por nombre, SKU o descripción..."
            />
          </div>

          {products.map((product) => (
            <button
              key={product.id}
              onClick={() => startEdit(product)}
              className={`w-full text-left flex items-center gap-3 py-3 border-b border-neutral-100 ${
                editingId === product.id ? "bg-neutral-50" : ""
              }`}
            >
              <div className="w-12 h-12 bg-neutral-100 flex-shrink-0 overflow-hidden">
                {product.images[0] && (
                  <img
                    src={product.images[0].url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-neutral-900 truncate">
                  {product.title}
                </p>
                <p className="text-xs text-neutral-400">{product.sku}</p>
              </div>
              <p className="text-sm text-neutral-500 flex-shrink-0">
                ${Number(product.basePrice).toFixed(2)}
              </p>
            </button>
          ))}

          <div ref={sentinelRef} className="h-8" />
          {loadingMore && (
            <p className="text-center text-xs uppercase tracking-wide text-neutral-400 py-3">
              Cargando...
            </p>
          )}
          {!hasMore && products.length > 0 && (
            <p className="text-center text-xs uppercase tracking-wide text-neutral-300 py-3">
              Fin de la lista
            </p>
          )}
          {!loadingMore && products.length === 0 && (
            <p className="text-center text-sm text-neutral-400 py-6">
              Sin resultados
            </p>
          )}

          <button
            onClick={resetForm}
            className="w-full text-center text-[11px] uppercase tracking-wide text-neutral-500 py-3 border-b border-neutral-100"
          >
            + Nuevo producto
          </button>
        </div>

        <div className="lg:w-3/5 px-4 lg:px-0 pt-6 lg:pt-0 pb-16">
          <form
            onSubmit={handleSubmit}
            className="space-y-8 max-w-lg lg:sticky lg:top-24"
          >
            <p className="text-xs uppercase tracking-wide text-neutral-400">
              {editingId ? "Editar producto" : "Nuevo producto"}
            </p>

            <div className="space-y-3">
              <input
                required
                placeholder="SKU"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
              />
              <input
                required
                placeholder="Título"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
              />
              <textarea
                placeholder="Descripción"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                rows={3}
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
              />
              <select
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value })
                }
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
              >
                <option value="">Sin categoría</option>
                {categories
                  .filter((c) => c.isActive)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                required
                type="number"
                step="0.01"
                placeholder="Precio base"
                value={form.basePrice}
                onChange={(e) =>
                  setForm({ ...form, basePrice: e.target.value })
                }
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
              />
              <input
                required
                type="number"
                placeholder="Pedido mínimo"
                value={form.moqQuantity}
                onChange={(e) =>
                  setForm({ ...form, moqQuantity: e.target.value })
                }
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-3">
              <p className="text-xs uppercase tracking-wide text-neutral-400">
                Unidad de venta
              </p>
              <div className="flex gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={form.unitType === "PIECE"}
                    onChange={() => setForm({ ...form, unitType: "PIECE" })}
                  />
                  Por pieza
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    checked={form.unitType === "BOX"}
                    onChange={() => setForm({ ...form, unitType: "BOX" })}
                  />
                  Por caja
                </label>
              </div>
              {form.unitType === "BOX" && (
                <input
                  type="number"
                  placeholder="Piezas por caja"
                  value={form.piecesPerBox}
                  onChange={(e) =>
                    setForm({ ...form, piecesPerBox: e.target.value })
                  }
                  className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
                />
              )}
            </div>

            <div className="space-y-3">
              <p className="text-xs uppercase tracking-wide text-neutral-400">
                Inventario
              </p>

              {inventoryPolicy === "HYBRID" ? (
                <div className="flex gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={form.inventoryMode === "UNLIMITED"}
                      onChange={() =>
                        setForm({ ...form, inventoryMode: "UNLIMITED" })
                      }
                    />
                    Sin inventario
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      checked={form.inventoryMode === "TRACKED"}
                      onChange={() =>
                        setForm({ ...form, inventoryMode: "TRACKED" })
                      }
                    />
                    Con inventario
                  </label>
                </div>
              ) : (
                <p className="text-xs text-neutral-400">
                  Tu tienda está configurada como "
                  {inventoryPolicy === "TRACKED" ? "con stock" : "sin stock"}"
                  para todos los productos (cambia esto en Configuración).
                </p>
              )}

              {effectiveInventoryMode === "TRACKED" && (
                <input
                  type="number"
                  placeholder="Stock disponible"
                  value={form.stockQuantity}
                  onChange={(e) =>
                    setForm({ ...form, stockQuantity: e.target.value })
                  }
                  className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
                />
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-neutral-400">
                Visible para (vacío = todos)
              </p>
              {VISIBILITY_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={form.visibleTo.includes(opt.value)}
                    onChange={() => toggleVisibility(opt.value)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs uppercase tracking-wide text-neutral-400">
                  Descuento por tipo de cliente
                </p>
                <button
                  type="button"
                  onClick={addCustomerDiscount}
                  className="text-xs underline"
                >
                  + Agregar
                </button>
              </div>
              {form.customerTypeDiscounts.map((d, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select
                    value={d.customerType}
                    onChange={(e) =>
                      updateCustomerDiscount(i, "customerType", e.target.value)
                    }
                    className="flex-1 border border-neutral-300 px-2 py-2 text-sm"
                  >
                    {CUSTOMER_TYPES.map((ct) => (
                      <option key={ct.value} value={ct.value}>
                        {ct.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={d.percentage}
                    onChange={(e) =>
                      updateCustomerDiscount(i, "percentage", e.target.value)
                    }
                    className="w-20 border border-neutral-300 px-2 py-2 text-sm"
                  />
                  <span className="text-sm text-neutral-400">%</span>
                  <button
                    type="button"
                    onClick={() => removeCustomerDiscount(i)}
                    className="text-xs text-red-500"
                  >
                    Quitar
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-wide text-neutral-400">
                Descuento por volumen (opcional)
              </p>
              <div className="flex gap-2 items-center">
                <span className="text-sm text-neutral-500">Desde</span>
                <input
                  type="number"
                  placeholder="Cantidad"
                  value={form.volumeDiscountMinQty}
                  onChange={(e) =>
                    setForm({ ...form, volumeDiscountMinQty: e.target.value })
                  }
                  className="w-24 border border-neutral-300 px-2 py-2 text-sm"
                />
                <input
                  type="number"
                  placeholder="%"
                  value={form.volumeDiscountPercentage}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      volumeDiscountPercentage: e.target.value,
                    })
                  }
                  className="w-20 border border-neutral-300 px-2 py-2 text-sm"
                />
                <span className="text-sm text-neutral-400">%</span>
              </div>
            </div>

            {editingId && (
              <div className="space-y-3 pt-4 border-t border-neutral-200">
                <p className="text-xs uppercase tracking-wide text-neutral-400">
                  Color
                </p>
                <div className="flex gap-3 items-center">
                  <input
                    type="color"
                    value={form.colorHex || "#000000"}
                    onChange={(e) =>
                      setForm({ ...form, colorHex: e.target.value })
                    }
                    className="w-10 h-10 border border-neutral-300 p-0.5"
                  />
                  <input
                    placeholder="Nombre del color (ej. Rosa)"
                    value={form.color}
                    onChange={(e) =>
                      setForm({ ...form, color: e.target.value })
                    }
                    className="flex-1 border border-neutral-300 px-3 py-2.5 text-sm"
                  />
                </div>

                <p className="text-xs uppercase tracking-wide text-neutral-400 pt-2">
                  Vincular con otro color del mismo artículo
                </p>
                <div className="flex gap-2">
                  <select
                    value={linkTargetId}
                    onChange={(e) => setLinkTargetId(e.target.value)}
                    className="flex-1 border border-neutral-300 px-3 py-2.5 text-sm"
                  >
                    <option value="">Selecciona un producto</option>
                    {products
                      .filter((p) => p.id !== editingId)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title} {p.color ? `(${p.color})` : ""}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleLinkColor}
                    className="px-4 border border-neutral-900 text-[12px] uppercase tracking-wide"
                  >
                    Vincular
                  </button>
                </div>

                {editingProduct?.colorSiblings &&
                  editingProduct.colorSiblings.length > 0 && (
                    <p className="text-xs text-neutral-500">
                      Ya vinculado con:{" "}
                      {editingProduct.colorSiblings
                        .map((s) => s.color ?? s.id.slice(0, 6))
                        .join(", ")}
                    </p>
                  )}
              </div>
            )}

            <div className="space-y-3 pt-4 border-t border-neutral-200">
              <p className="text-xs uppercase tracking-wide text-neutral-400">
                Imágenes{" "}
                {editingId ? `(${editingProduct?.images.length ?? 0}/5)` : ""}
              </p>

              {editingId ? (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    {editingProduct?.images.map((img) => (
                      <div
                        key={img.id}
                        className="relative bg-neutral-100"
                        style={{ aspectRatio: "2 / 3" }}
                      >
                        <img
                          src={img.url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteImage(img.id)}
                          className="absolute top-1 right-1 bg-white/90 text-red-500 text-xs w-6 h-6"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  {(editingProduct?.images.length ?? 0) < 5 && (
                    <label className="block text-center text-xs uppercase tracking-wide text-neutral-500 border border-dashed border-neutral-300 py-3 cursor-pointer">
                      {uploading ? "Subiendo..." : "+ Agregar imágenes"}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageUpload}
                        className="hidden"
                        disabled={uploading}
                      />
                    </label>
                  )}
                </>
              ) : (
                <p className="text-xs text-neutral-400 border border-dashed border-neutral-200 py-6 text-center">
                  Guarda el producto primero para poder subir imágenes
                </p>
              )}
            </div>

            {variantGroups.length > 0 && (
              <div className="space-y-4 pt-4 border-t border-neutral-200">
                <p className="text-xs uppercase tracking-wide text-neutral-400">
                  Variantes
                </p>
                {!editingId && (
                  <p className="text-xs text-neutral-400">
                    Guarda el producto primero para activarlas
                  </p>
                )}

                {variantGroups.map((group) => (
                  <div key={group.id} className="space-y-1.5">
                    <p className="text-sm text-neutral-700">{group.name}</p>
                    <div className="flex flex-wrap gap-2">
                      {group.options.map((option) => {
                        const active = isVariantActive(option.id);
                        return (
                          <button
                            key={option.id}
                            type="button"
                            disabled={!editingId}
                            onClick={() =>
                              handleToggleVariant(option.id, !active)
                            }
                            className={`text-xs px-3 py-1.5 border disabled:opacity-40 ${
                              active
                                ? "border-neutral-900 bg-neutral-900 text-white"
                                : "border-neutral-300 text-neutral-500"
                            }`}
                          >
                            {option.value}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {formError && <p className="text-xs text-red-600">{formError}</p>}
            {successMessage && (
              <p className="text-xs text-green-600">{successMessage}</p>
            )}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-neutral-900 text-white py-3 text-[13px] uppercase tracking-[0.1em] font-medium disabled:opacity-50"
              >
                {submitting
                  ? "Guardando..."
                  : editingId
                    ? "Guardar cambios"
                    : "Crear producto"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-4 border border-neutral-300 text-[13px] uppercase tracking-wide"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

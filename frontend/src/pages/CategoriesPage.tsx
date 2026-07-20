import { fetchSettings } from "../api/settings";
import { useEffect, useState } from "react";
import {
  fetchCategories,
  createCategory,
  updateCategory,
  type Category,
} from "../api/categories";
import {
  fetchVariantGroups,
  createVariantGroup,
  type VariantGroup,
} from "../api/variantGroups";

const INVENTORY_OPTIONS = [
  { value: "", label: "Sin definir" },
  { value: "UNLIMITED", label: "Sin inventario (venta libre)" },
  { value: "TRACKED", label: "Con inventario (descuenta stock)" },
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [parentId, setParentId] = useState("");
  const [defaultInventoryMode, setDefaultInventoryMode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [inventoryPolicy, setInventoryPolicy] = useState<
    "HYBRID" | "TRACKED" | "UNLIMITED"
  >("HYBRID");

  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(
    null,
  );
  const [categoryVariantGroups, setCategoryVariantGroups] = useState<
    Record<string, VariantGroup[]>
  >({});
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupOptions, setNewGroupOptions] = useState([""]);

  const load = async () => {
    const data = await fetchCategories();
    setCategories(data);
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    fetchSettings().then((s) => setInventoryPolicy(s.inventoryPolicy));
  }, []);

  const rootCategories = categories.filter((c) => !c.parentId);
  const childrenOf = (id: string) =>
    categories.filter((c) => c.parentId === id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createCategory({
        name,
        parentId: parentId || undefined,
        defaultInventoryMode: (defaultInventoryMode || undefined) as any,
      });
      setName("");
      setParentId("");
      setDefaultInventoryMode("");
      load();
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (category: Category) => {
    await updateCategory(category.id, { isActive: !category.isActive });
    load();
  };

  const toggleExpand = async (categoryId: string) => {
    if (expandedCategoryId === categoryId) {
      setExpandedCategoryId(null);
      return;
    }
    setExpandedCategoryId(categoryId);
    setNewGroupName("");
    setNewGroupOptions([""]);
    const groups = await fetchVariantGroups(categoryId);
    setCategoryVariantGroups((prev) => ({ ...prev, [categoryId]: groups }));
  };

  const updateOptionValue = (index: number, value: string) => {
    setNewGroupOptions((opts) => opts.map((o, i) => (i === index ? value : o)));
  };

  const addOptionField = () => setNewGroupOptions((opts) => [...opts, ""]);

  const removeOptionField = (index: number) => {
    setNewGroupOptions((opts) => opts.filter((_, i) => i !== index));
  };

  const handleCreateVariantGroup = async (categoryId: string) => {
    const options = newGroupOptions.map((o) => o.trim()).filter(Boolean);
    if (!newGroupName.trim() || options.length === 0) return;

    await createVariantGroup({
      categoryId,
      name: newGroupName.trim(),
      options,
    });
    const groups = await fetchVariantGroups(categoryId);
    setCategoryVariantGroups((prev) => ({ ...prev, [categoryId]: groups }));
    setNewGroupName("");
    setNewGroupOptions([""]);
  };

  const renderCategory = (category: Category, depth: number) => (
    <div key={category.id}>
      <div
        className="flex items-center justify-between py-2.5 border-b border-neutral-100"
        style={{ paddingLeft: depth * 16 }}
      >
        <div>
          <p
            className={`text-sm ${category.isActive ? "text-neutral-900" : "text-neutral-400 line-through"}`}
          >
            {category.name}
          </p>
          {category.defaultInventoryMode && (
            <p className="text-[11px] text-neutral-400 uppercase tracking-wide">
              {category.defaultInventoryMode === "TRACKED"
                ? "Con inventario"
                : "Sin inventario"}{" "}
              por default
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => toggleExpand(category.id)}
            className="text-[11px] uppercase tracking-wide border border-neutral-300 px-3 py-1.5"
          >
            Variantes
          </button>
          <button
            onClick={() => toggleActive(category)}
            className="text-[11px] uppercase tracking-wide border border-neutral-300 px-3 py-1.5"
          >
            {category.isActive ? "Desactivar" : "Activar"}
          </button>
        </div>
      </div>

      {expandedCategoryId === category.id && (
        <div
          className="py-4 px-4 bg-neutral-50 space-y-4"
          style={{ marginLeft: depth * 16 }}
        >
          {(categoryVariantGroups[category.id] ?? []).map((group) => (
            <div key={group.id}>
              <p className="text-xs uppercase tracking-wide text-neutral-500">
                {group.name}
              </p>
              <p className="text-sm text-neutral-700">
                {group.options.map((o) => o.value).join(", ")}
              </p>
            </div>
          ))}

          {(categoryVariantGroups[category.id] ?? []).length === 0 && (
            <p className="text-xs text-neutral-400">
              Esta categoría todavía no tiene grupos de variantes
            </p>
          )}

          <div className="space-y-2 pt-3 border-t border-neutral-200">
            <p className="text-xs uppercase tracking-wide text-neutral-400">
              Nuevo grupo de variantes
            </p>
            <input
              placeholder='Nombre (ej. "Talla")'
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              className="w-full border border-neutral-300 px-3 py-2 text-sm"
            />

            {newGroupOptions.map((opt, i) => (
              <div key={i} className="flex gap-2">
                <input
                  placeholder={`Opción ${i + 1} (ej. "S")`}
                  value={opt}
                  onChange={(e) => updateOptionValue(i, e.target.value)}
                  className="flex-1 border border-neutral-300 px-3 py-2 text-sm"
                />
                {newGroupOptions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeOptionField(i)}
                    className="text-xs text-red-500"
                  >
                    Quitar
                  </button>
                )}
              </div>
            ))}

            <button
              type="button"
              onClick={addOptionField}
              className="text-xs underline text-neutral-600"
            >
              + Otra opción
            </button>

            <button
              type="button"
              onClick={() => handleCreateVariantGroup(category.id)}
              className="w-full bg-neutral-900 text-white py-2 text-[12px] uppercase tracking-wide"
            >
              Crear grupo
            </button>
          </div>
        </div>
      )}

      {childrenOf(category.id).map((child) => renderCategory(child, depth + 1))}
    </div>
  );
  return (
    <div className="min-h-screen bg-white">
      <header className="px-4 lg:px-8 py-3.5 border-b border-neutral-200">
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Categorías
        </h1>
      </header>

      <div className="lg:flex lg:gap-12 lg:max-w-5xl lg:mx-auto lg:px-8 lg:pt-8">
        <div className="lg:w-3/5 px-4 lg:px-0 pt-4 lg:pt-0">
          {rootCategories.length === 0 && (
            <p className="text-sm text-neutral-400 py-4">
              Todavía no hay categorías
            </p>
          )}
          {rootCategories.map((category) => renderCategory(category, 0))}
        </div>

        <div className="lg:w-2/5 px-4 lg:px-0 pt-6 lg:pt-0 pb-10">
          <form
            onSubmit={handleSubmit}
            className="space-y-3 lg:sticky lg:top-24"
          >
            <p className="text-xs uppercase tracking-wide text-neutral-400">
              Nueva categoría
            </p>

            <input
              required
              placeholder="Nombre"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-neutral-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />

            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
            >
              <option value="">Sin categoría padre (raíz)</option>
              {categories
                .filter((c) => c.isActive)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>

            {inventoryPolicy === "HYBRID" && (
              <select
                value={defaultInventoryMode}
                onChange={(e) => setDefaultInventoryMode(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
              >
                {INVENTORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-neutral-900 text-white py-3 text-[13px] uppercase tracking-[0.1em] font-medium disabled:opacity-50"
            >
              {submitting ? "Creando..." : "Crear categoría"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

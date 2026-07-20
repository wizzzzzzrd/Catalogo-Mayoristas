import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchTenantInfo,
  fetchPublicCategories,
  type PublicCategory,
} from "../api/publicApi";
import { useCartStore } from "../store/cartStore";
import { useClientAuthStore } from "../store/clientAuthStore";
import { SearchBar, SearchIcon, CloseIcon } from "./SearchBar";

export default function StorefrontHeader({
  slug,
  searchTerm,
  onSearchChange,
  searchPlaceholder = "Encuentra estilos y marcas",
}: {
  slug: string;
  searchTerm?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
}) {
  const [tenantName, setTenantName] = useState("");
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [categories, setCategories] = useState<PublicCategory[]>([]);
  const [showSearch, setShowSearch] = useState(false);
  const [openCategoryId, setOpenCategoryId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const cartCount = useCartStore((s) => s.items.length);
  const clientAccessToken = useClientAuthStore((s) => s.accessToken);
  const clientLogout = useClientAuthStore((s) => s.logout);

  useEffect(() => {
    fetchTenantInfo(slug).then((info) => {
      setTenantName(info.name);
      setAnnouncement(info.announcementText || null);
    });
    fetchPublicCategories(slug).then(setCategories);
  }, [slug]);

  const goToCategory = (categoryId: string) => {
    setOpenCategoryId(null);
    setMobileMenuOpen(false);
    navigate(`/tienda/${slug}/catalogo?categoria=${categoryId}`);
  };

  return (
    <div className="sticky top-0 z-20 bg-white">
      {announcement && (
        <div className="bg-neutral-900 text-white text-center text-[11px] py-1.5 px-4 tracking-wide">
          {announcement}
        </div>
      )}

      <header className="border-b border-neutral-200 px-4 py-3.5">
        <div className="flex items-center">
          <div className="flex-1 flex items-center gap-3">
            <button
              onClick={() => setShowSearch((s) => !s)}
              aria-label={showSearch ? "Cerrar búsqueda" : "Buscar"}
              className="text-neutral-900"
            >
              {showSearch ? <CloseIcon /> : <SearchIcon />}
            </button>
            {categories.length > 0 && (
              <button
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-label="Categorías"
                className="md:hidden text-neutral-900 text-lg leading-none"
              >
                {mobileMenuOpen ? "✕" : "☰"}
              </button>
            )}
          </div>

          <Link
            to={`/tienda/${slug}/catalogo`}
            className="flex-shrink-0 text-[13px] font-medium uppercase tracking-[0.2em] text-neutral-900 truncate max-w-[50%]"
          >
            {tenantName}
          </Link>

          <div className="flex-1 flex items-center justify-end gap-4">
            {clientAccessToken ? (
              <>
                <Link
                  to={`/tienda/${slug}/mis-pedidos`}
                  className="hidden sm:inline text-[11px] uppercase tracking-wide text-neutral-900"
                >
                  Mis pedidos
                </Link>
                <button
                  onClick={clientLogout}
                  className="hidden sm:inline text-[11px] uppercase tracking-wide text-neutral-400"
                >
                  Salir
                </button>
              </>
            ) : (
              <Link
                to={`/tienda/${slug}/cuenta/login`}
                className="hidden sm:inline text-[11px] uppercase tracking-wide text-neutral-900"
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
        </div>

        {showSearch && onSearchChange && (
          <div className="pt-3">
            <SearchBar
              value={searchTerm ?? ""}
              onChange={onSearchChange}
              placeholder={searchPlaceholder}
              showIcon={false}
            />
          </div>
        )}
      </header>

      {categories.length > 0 && (
        <nav className="hidden md:flex justify-center gap-8 border-b border-neutral-200 py-2.5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="relative"
              onMouseEnter={() => setOpenCategoryId(cat.id)}
              onMouseLeave={() =>
                setOpenCategoryId((id) => (id === cat.id ? null : id))
              }
            >
              <button
                onClick={() => goToCategory(cat.id)}
                className="text-[11px] uppercase tracking-wide text-neutral-700 hover:text-neutral-900"
              >
                {cat.name}
              </button>

              {openCategoryId === cat.id && cat.children.length > 0 && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 z-30">
                  <div className="bg-white border border-neutral-200 shadow-lg flex p-6 gap-8 w-max">
                    <div className="flex flex-col gap-2">
                      {cat.children.map((child) => (
                        <button
                          key={child.id}
                          onClick={() => goToCategory(child.id)}
                          className="text-left text-sm text-neutral-600 hover:text-neutral-900 whitespace-nowrap"
                        >
                          {child.name}
                        </button>
                      ))}
                    </div>
                    {cat.imageUrl && (
                      <div
                        className="w-40 bg-neutral-100 overflow-hidden"
                        style={{ aspectRatio: "2 / 3" }}
                      >
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>
      )}

      {mobileMenuOpen && (
        <div className="md:hidden border-b border-neutral-200 divide-y divide-neutral-100 max-h-[70vh] overflow-y-auto">
          {categories.map((cat) => (
            <div key={cat.id}>
              <button
                onClick={() => goToCategory(cat.id)}
                className="w-full text-left px-4 py-3 text-sm text-neutral-900"
              >
                {cat.name}
              </button>
              {cat.children.length > 0 && (
                <div className="pl-8 pb-2 flex flex-col gap-1">
                  {cat.children.map((child) => (
                    <button
                      key={child.id}
                      onClick={() => goToCategory(child.id)}
                      className="text-left text-xs text-neutral-500 py-1.5"
                    >
                      {child.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

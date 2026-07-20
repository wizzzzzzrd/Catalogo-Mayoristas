import { Navigate, Outlet, Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuthStore } from "../store/authStore";
import { fetchUnseenOrdersCount } from "../api/orders";

const NAV_LINKS = [
  { to: "/catalogo", label: "Catálogo", matchExtra: "/producto" },
  { to: "/pedidos", label: "Pedidos" },
  { to: "/categorias", label: "Categorías" },
  { to: "/productos", label: "Productos" },
  { to: "/clientes", label: "Clientes" },
  { to: "/configuracion", label: "Config" },
];

export default function ProtectedRoute() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const location = useLocation();
  const [unseenCount, setUnseenCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const checkUnseen = async () => {
    const lastSeen =
      localStorage.getItem("lastSeenOrdersAt") ?? new Date(0).toISOString();
    try {
      const { count } = await fetchUnseenOrdersCount(lastSeen);
      setUnseenCount(count);
    } catch {
      // sin conexión o sesión vencida; no interrumpe la navegación
    }
  };

  useEffect(() => {
    if (!accessToken) return;
    checkUnseen();
    const interval = setInterval(checkUnseen, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    if (location.pathname === "/pedidos") {
      localStorage.setItem("lastSeenOrdersAt", new Date().toISOString());
      setUnseenCount(0);
    }
    setMobileMenuOpen(false);
  }, [location.pathname]);

  if (!accessToken) return <Navigate to="/login" replace />;

  const isActive = (path: string, matchExtra?: string) =>
    location.pathname.startsWith(path) ||
    (matchExtra ? location.pathname.startsWith(matchExtra) : false);

  const linkClass = (path: string, matchExtra?: string) =>
    `text-[11px] uppercase tracking-wide ${
      isActive(path, matchExtra)
        ? "text-neutral-900 font-medium"
        : "text-neutral-400"
    }`;

  return (
    <div>
      <nav className="border-b border-neutral-200 bg-white sticky top-0 z-20">
        <div className="flex items-center justify-between px-4 py-3">
          <button
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="md:hidden text-neutral-900 text-lg leading-none"
            aria-label="Menú"
          >
            {mobileMenuOpen ? "✕" : "☰"}
          </button>

          <div className="hidden md:flex gap-6">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`relative ${linkClass(link.to, link.matchExtra)}`}
              >
                {link.label}
                {link.to === "/pedidos" && unseenCount > 0 && (
                  <span className="absolute -top-2 -right-3 bg-red-500 text-white text-[9px] leading-none rounded-full px-1.5 py-0.5">
                    {unseenCount > 9 ? "9+" : unseenCount}
                  </span>
                )}
              </Link>
            ))}
          </div>

          {unseenCount > 0 && (
            <span className="md:hidden bg-red-500 text-white text-[10px] leading-none rounded-full px-1.5 py-1">
              {unseenCount > 9 ? "9+" : unseenCount} nuevo
              {unseenCount > 1 ? "s" : ""}
            </span>
          )}
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden flex flex-col border-t border-neutral-100">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`px-4 py-3 border-b border-neutral-100 ${linkClass(link.to, link.matchExtra)}`}
              >
                {link.label}
                {link.to === "/pedidos" &&
                  unseenCount > 0 &&
                  ` (${unseenCount})`}
              </Link>
            ))}
          </div>
        )}
      </nav>
      <Outlet />
    </div>
  );
}

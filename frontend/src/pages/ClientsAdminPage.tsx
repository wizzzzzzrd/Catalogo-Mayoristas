import { useEffect, useRef, useState, useCallback } from "react";
import { fetchClients, updateClient, type Client } from "../api/clients";
import { SearchBar } from "../components/SearchBar";

const CUSTOMER_TYPE_OPTIONS = [
  { value: "REGULAR", label: "Regular" },
  { value: "WHOLESALE", label: "Mayorista" },
  { value: "VIP", label: "VIP" },
];

export default function ClientsAdminPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const isFetchingRef = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadFirstPage = useCallback(async (search: string) => {
    isFetchingRef.current = true;
    setLoadingMore(true);
    try {
      const data = await fetchClients({ search: search || undefined });
      setClients(data.items);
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
      const data = await fetchClients({
        cursor: cursor ?? undefined,
        search: searchTerm || undefined,
      });
      setClients((prev) => {
        const existingIds = new Set(prev.map((c) => c.id));
        return [...prev, ...data.items.filter((c) => !existingIds.has(c.id))];
      });
      setCursor(data.nextCursor);
      setHasMore(!!data.nextCursor);
    } finally {
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, [cursor, hasMore, searchTerm]);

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

  const handleTypeChange = async (client: Client, customerType: string) => {
    setClients((prev) =>
      prev.map((c) =>
        c.id === client.id ? { ...c, customerType: customerType as any } : c,
      ),
    );
    await updateClient(client.id, { customerType });
  };

  const handleLayawayToggle = async (client: Client) => {
    const next = !client.layawayEnabled;
    setClients((prev) =>
      prev.map((c) =>
        c.id === client.id ? { ...c, layawayEnabled: next } : c,
      ),
    );
    await updateClient(client.id, { layawayEnabled: next });
  };

  return (
    <div className="min-h-screen bg-white">
      <header className="px-4 lg:px-8 py-3.5 border-b border-neutral-200">
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Clientes
        </h1>
      </header>

      <div className="lg:max-w-4xl lg:mx-auto lg:px-8 lg:pt-6 px-4 pt-4">
        <div className="mb-4">
          <SearchBar
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar por nombre o teléfono..."
          />
        </div>

        {!loadingMore && clients.length === 0 && (
          <p className="text-sm text-neutral-400 py-6">Sin resultados</p>
        )}

        <div className="divide-y divide-neutral-100">
          {clients.map((client) => (
            <div
              key={client.id}
              className="py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm text-neutral-900">{client.name}</p>
                <p className="text-xs text-neutral-400">{client.phone}</p>
              </div>

              <select
                value={client.customerType}
                onChange={(e) => handleTypeChange(client, e.target.value)}
                className="border border-neutral-300 px-3 py-2 text-sm"
              >
                {CUSTOMER_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2 text-sm text-neutral-600">
                <input
                  type="checkbox"
                  checked={client.layawayEnabled}
                  onChange={() => handleLayawayToggle(client)}
                />
                Apartado habilitado
              </label>
            </div>
          ))}
        </div>

        <div ref={sentinelRef} className="h-8" />
        {loadingMore && (
          <p className="text-center text-xs uppercase tracking-wide text-neutral-400 py-3">
            Cargando...
          </p>
        )}
        {!hasMore && clients.length > 0 && (
          <p className="text-center text-xs uppercase tracking-wide text-neutral-300 py-3">
            Fin de la lista
          </p>
        )}
      </div>
    </div>
  );
}

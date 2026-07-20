import { useEffect, useRef, useState, useCallback } from "react";
import { fetchProducts, type Product } from "../api/products";
import ProductCard from "../components/ProductCard";

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const isFetchingRef = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasMore) return;
    isFetchingRef.current = true;
    setLoading(true);
    try {
      const data = await fetchProducts({ cursor: cursor ?? undefined });
      setProducts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const newItems = data.items.filter((p) => !existingIds.has(p.id));
        return [...prev, ...newItems];
      });
      setCursor(data.nextCursor);
      setHasMore(!!data.nextCursor);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [cursor, hasMore]);

  useEffect(() => {
    loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!sentinelRef.current) return;
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) loadMore();
    });
    observerRef.current.observe(sentinelRef.current);
    return () => observerRef.current?.disconnect();
  }, [loadMore]);

  return (
    <div className="min-h-screen bg-white pb-16">
      <header className="sticky top-0 bg-white/95 backdrop-blur border-b border-neutral-200 px-4 py-3.5 z-10">
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Catálogo
        </h1>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 p-4 lg:p-6">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            to={`/producto/${product.id}`}
          />
        ))}
      </div>

      <div ref={sentinelRef} className="h-10" />
      {loading && (
        <p className="text-center text-xs uppercase tracking-wide text-neutral-400 py-6">
          Cargando...
        </p>
      )}
      {!hasMore && products.length > 0 && (
        <p className="text-center text-xs uppercase tracking-wide text-neutral-300 py-6">
          Fin del catálogo
        </p>
      )}
    </div>
  );
}

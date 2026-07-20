import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { fetchPublicProducts } from "../api/publicApi";
import type { Product } from "../types";
import ProductCard from "../components/ProductCard";
import StorefrontHeader from "../components/StorefrontHeader";

export default function PublicCatalogPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const categoryId = searchParams.get("categoria") ?? undefined;

  const [products, setProducts] = useState<Product[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const isFetchingRef = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loadFirstPage = useCallback(
    async (search: string) => {
      if (!slug) return;
      isFetchingRef.current = true;
      setLoading(true);
      try {
        const data = await fetchPublicProducts(slug, {
          search: search || undefined,
          categoryId,
        });
        setProducts(data.items);
        setCursor(data.nextCursor);
        setHasMore(!!data.nextCursor);
      } finally {
        setLoading(false);
        isFetchingRef.current = false;
      }
    },
    [slug, categoryId],
  );

  const loadMore = useCallback(async () => {
    if (!slug || isFetchingRef.current || !hasMore) return;
    isFetchingRef.current = true;
    setLoading(true);
    try {
      const data = await fetchPublicProducts(slug, {
        cursor: cursor ?? undefined,
        search: searchTerm || undefined,
        categoryId,
      });
      setProducts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        return [...prev, ...data.items.filter((p) => !existingIds.has(p.id))];
      });
      setCursor(data.nextCursor);
      setHasMore(!!data.nextCursor);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, [slug, cursor, hasMore, searchTerm, categoryId]);

  useEffect(() => {
    const timeout = setTimeout(
      () => {
        loadFirstPage(searchTerm);
      },
      searchTerm ? 400 : 0,
    );
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, categoryId, slug]);

  useEffect(() => {
    if (!sentinelRef.current) return;
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) loadMore();
    });
    observerRef.current.observe(sentinelRef.current);
    return () => observerRef.current?.disconnect();
  }, [loadMore]);

  if (!slug) return null;

  return (
    <div className="min-h-screen bg-white pb-16">
      <StorefrontHeader
        slug={slug}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 p-4 lg:p-6">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            to={`/tienda/${slug}/producto/${product.id}`}
            showQuickAdd
          />
        ))}
      </div>

      {!loading && products.length === 0 && (
        <p className="text-center text-sm text-neutral-400 py-16">
          Sin resultados
        </p>
      )}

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

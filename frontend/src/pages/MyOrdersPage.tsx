import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchMyOrders } from "../api/publicApi";

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Pendiente de pago",
  PAYMENT_IN_REVIEW: "Pago en revisión",
  PREPARING: "Preparando",
  READY_FOR_PICKUP: "Listo para recolectar",
  SHIPPED: "Enviado",
  COMPLETED: "Completado",
  CANCELLED: "Cancelado",
};

export default function MyOrdersPage() {
  const { slug } = useParams<{ slug: string }>();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    fetchMyOrders(slug).then((data) => {
      setOrders(data);
      setLoading(false);
    });
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-neutral-400">
        Cargando...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 bg-white/95 backdrop-blur border-b border-neutral-200 px-4 py-3.5 z-10 flex items-center gap-3">
        <Link
          to={`/tienda/${slug}/catalogo`}
          className="text-neutral-900 text-lg leading-none"
        >
          ←
        </Link>
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Mis pedidos
        </h1>
      </header>

      {orders.length === 0 && (
        <p className="text-center text-sm text-neutral-400 py-16">
          Todavía no tienes pedidos
        </p>
      )}

      <div className="divide-y divide-neutral-100">
        {orders.map((order) => {
          const total = Number(order.totalAmount);
          const paid = Number(order.paidAmount ?? 0);
          const remaining = Math.max(total - paid, 0);
          const progressPct =
            total > 0 ? Math.min((paid / total) * 100, 100) : 0;

          return (
            <div key={order.id} className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-neutral-900">
                  Folio #{order.id.slice(0, 8)}
                </p>
                <p className="text-sm text-neutral-500">${total.toFixed(2)}</p>
              </div>
              <p className="text-[11px] uppercase tracking-wide text-neutral-400 mt-1">
                {STATUS_LABELS[order.status] ?? order.status}
              </p>
              <p className="text-[11px] text-neutral-400">
                {new Date(order.createdAt).toLocaleString("es-MX", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>

              {order.paymentMethod === "LAYAWAY" && (
                <div className="mt-3 space-y-1.5">
                  <div className="flex justify-between text-xs text-neutral-500">
                    <span>Apartado</span>
                    <span>
                      ${paid.toFixed(2)} pagado — faltan ${remaining.toFixed(2)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-neutral-100 overflow-hidden">
                    <div
                      className="h-full bg-neutral-900"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5 mt-2">
                {order.items.map((item: any) => {
                  const isPartial =
                    item.packedQuantity != null &&
                    item.packedQuantity < item.quantity;
                  return (
                    <div key={item.id} className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-neutral-100 flex-shrink-0 overflow-hidden">
                        {item.product.images?.[0] && (
                          <img
                            src={item.product.images[0].url}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-neutral-900 truncate">
                          {isPartial
                            ? `${item.packedQuantity} de ${item.quantity}`
                            : item.quantity}{" "}
                          × {item.product.title}
                        </p>
                        <p className="text-[11px] text-neutral-400 flex items-center gap-1">
                          {item.product.color && (
                            <>
                              <span
                                className="inline-block w-2.5 h-2.5 border border-neutral-300 flex-shrink-0"
                                style={{
                                  backgroundColor:
                                    item.product.colorHex ?? "#e5e5e5",
                                }}
                              />
                              {item.product.color}
                            </>
                          )}
                          {item.variants?.length > 0 &&
                            (item.product.color
                              ? ` · ${item.variants.map((v: any) => v.variantOption.value).join(" / ")}`
                              : item.variants
                                  .map((v: any) => v.variantOption.value)
                                  .join(" / "))}
                          {isPartial && (
                            <span className="text-yellow-600"> — parcial</span>
                          )}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

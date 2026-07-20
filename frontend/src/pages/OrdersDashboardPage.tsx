import { useEffect, useRef, useState, useCallback } from "react";
import {
  fetchStaffOrders,
  fetchOrder,
  updateOrderStatus,
  addOrderPayment,
  updateItemPacking,
} from "../api/orders";
import { SearchBar } from "../components/SearchBar";

interface OrderItem {
  id: string;
  quantity: number;
  unitPrice: string;
  packedQuantity: number | null;
  product: {
    title: string;
    color: string | null;
    colorHex: string | null;
    images: { url: string }[];
  };
  variants: { variantOption: { value: string } }[];
}

interface Order {
  id: string;
  status: string;
  flowType: "PAYMENT_FIRST" | "PACK_FIRST";
  paymentMethod: string;
  totalAmount: string;
  paidAmount: string;
  createdAt: string;
  rejectionReason: string | null;
  client: { name: string; phone: string };
  deliverySlot: { label: string } | null;
  items: OrderItem[];
}

const STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Pendiente de pago",
  PAYMENT_IN_REVIEW: "Pago en revisión",
  PREPARING: "Preparando",
  READY_FOR_PICKUP: "Listo para recolectar",
  SHIPPED: "Enviado",
  COMPLETED: "Completado",
  CANCELLED: "Cancelado",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  TRANSFER: "Transferencia",
  CASH_ON_DELIVERY: "Contra entrega",
  LAYAWAY: "Apartado",
  CARD_OFFLINE: "Tarjeta (fuera de la app)",
};

const NEXT_STATUS_OPTIONS_BY_FLOW: Record<
  string,
  Record<string, { value: string; label: string }[]>
> = {
  PAYMENT_FIRST: {
    PENDING_PAYMENT: [
      { value: "PAYMENT_IN_REVIEW", label: "Marcar pago en revisión" },
    ],
    PAYMENT_IN_REVIEW: [
      { value: "PREPARING", label: "Confirmar pago y preparar" },
    ],
    PREPARING: [
      { value: "READY_FOR_PICKUP", label: "Listo para recolectar" },
      { value: "SHIPPED", label: "Marcar como enviado" },
    ],
    READY_FOR_PICKUP: [{ value: "COMPLETED", label: "Marcar como completado" }],
    SHIPPED: [{ value: "COMPLETED", label: "Marcar como completado" }],
    COMPLETED: [],
    CANCELLED: [],
  },
  PACK_FIRST: {
    PREPARING: [
      { value: "PAYMENT_IN_REVIEW", label: "Enviar a revisión de pago" },
    ],
    PAYMENT_IN_REVIEW: [
      { value: "READY_FOR_PICKUP", label: "Listo para recolectar" },
      { value: "SHIPPED", label: "Marcar como enviado" },
    ],
    READY_FOR_PICKUP: [{ value: "COMPLETED", label: "Marcar como completado" }],
    SHIPPED: [{ value: "COMPLETED", label: "Marcar como completado" }],
    COMPLETED: [],
    CANCELLED: [],
  },
};

const CAN_CANCEL = ["PENDING_PAYMENT", "PAYMENT_IN_REVIEW", "PREPARING"];

const REJECTION_REASONS = [
  "Comprobante de pago inválido",
  "Inventario insuficiente",
  "Pedido fuera de tiempo",
  "Otro motivo",
];

function ItemDetail({ item }: { item: OrderItem }) {
  const variantText = item.variants
    .map((v) => v.variantOption.value)
    .join(" / ");
  if (!item.product.color && !variantText) return null;

  return (
    <p className="text-[11px] text-neutral-400 flex items-center gap-1 flex-wrap">
      {item.product.color && (
        <>
          <span
            className="inline-block w-2.5 h-2.5 border border-neutral-300 flex-shrink-0"
            style={{ backgroundColor: item.product.colorHex ?? "#e5e5e5" }}
          />
          {item.product.color}
        </>
      )}
      {variantText && (
        <span>{item.product.color ? `· ${variantText}` : variantText}</span>
      )}
    </p>
  );
}

function itemDetailText(item: OrderItem): string {
  const parts: string[] = [];
  if (item.product.color) parts.push(item.product.color);
  if (item.variants.length > 0)
    parts.push(item.variants.map((v) => v.variantOption.value).join(" / "));
  return parts.join(" · ");
}

function buildPackingWhatsAppUrl(order: Order): string | null {
  if (!order.client.phone) return null;

  const lines = order.items.map((item) => {
    const packed = item.packedQuantity ?? item.quantity;
    const complete = packed >= item.quantity;
    const detail = itemDetailText(item);
    const detailText = detail ? ` (${detail})` : "";
    return `${complete ? "✓" : "⚠"} ${packed}/${item.quantity} × ${item.product.title}${detailText}`;
  });

  const message = `Hola ${order.client.name}, tu pedido #${order.id.slice(0, 8)} ya está listo:\n${lines.join("\n")}`;
  return `https://wa.me/${order.client.phone}?text=${encodeURIComponent(message)}`;
}

function formatDayLabel(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (isSameDay(date, today)) return "Hoy";
  if (isSameDay(date, yesterday)) return "Ayer";
  return date.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function OrdersDashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const isFetchingRef = useRef(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState(REJECTION_REASONS[0]);
  const [paymentInputs, setPaymentInputs] = useState<Record<string, string>>(
    {},
  );
  const [paymentErrors, setPaymentErrors] = useState<Record<string, string>>(
    {},
  );
  const [packingInputs, setPackingInputs] = useState<Record<string, number>>(
    {},
  );

  const loadFirstPage = useCallback(async (search: string) => {
    isFetchingRef.current = true;
    setLoadingMore(true);
    try {
      const data = await fetchStaffOrders({ search: search || undefined });
      setOrders(data.items);
      setCursor(data.nextCursor);
      setHasMore(!!data.nextCursor);
    } finally {
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, []);

  const loadMore = useCallback(async () => {
    if (isFetchingRef.current || !hasMore) return;
    const effective = dateFilter || searchTerm;
    isFetchingRef.current = true;
    setLoadingMore(true);
    try {
      const data = await fetchStaffOrders({
        cursor: cursor ?? undefined,
        search: effective || undefined,
      });
      setOrders((prev) => {
        const existingIds = new Set(prev.map((o) => o.id));
        return [
          ...prev,
          ...data.items.filter((o: Order) => !existingIds.has(o.id)),
        ];
      });
      setCursor(data.nextCursor);
      setHasMore(!!data.nextCursor);
    } finally {
      setLoadingMore(false);
      isFetchingRef.current = false;
    }
  }, [cursor, hasMore, searchTerm, dateFilter]);

  useEffect(() => {
    const effective = dateFilter || searchTerm;
    const timeout = setTimeout(
      () => {
        loadFirstPage(effective);
      },
      effective ? 400 : 0,
    );
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, dateFilter]);

  useEffect(() => {
    if (!sentinelRef.current) return;
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) loadMore();
    });
    observerRef.current.observe(sentinelRef.current);
    return () => observerRef.current?.disconnect();
  }, [loadMore]);

  const refreshOrder = async (orderId: string) => {
    const updated = await fetchOrder(orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
  };

  const handleAdvance = async (orderId: string, status: string) => {
    await updateOrderStatus(orderId, { status });
    refreshOrder(orderId);
  };

  const handleReject = async (orderId: string) => {
    await updateOrderStatus(orderId, { status: "CANCELLED", rejectionReason });
    setRejectingId(null);
    refreshOrder(orderId);
  };

  const handleAddPayment = async (orderId: string) => {
    const amount = Number(paymentInputs[orderId]);
    if (!amount || amount <= 0) return;

    setPaymentErrors((prev) => ({ ...prev, [orderId]: "" }));
    try {
      await addOrderPayment(orderId, amount);
      setPaymentInputs((prev) => ({ ...prev, [orderId]: "" }));
      refreshOrder(orderId);
    } catch (err: any) {
      setPaymentErrors((prev) => ({
        ...prev,
        [orderId]:
          err?.response?.data?.message ?? "No se pudo registrar el pago",
      }));
    }
  };

  const handleSavePacking = async (orderId: string, itemId: string) => {
    const value = packingInputs[itemId];
    if (value === undefined) return;
    await updateItemPacking(orderId, itemId, value);
    refreshOrder(orderId);
  };

  let lastDayLabel = "";

  return (
    <div className="min-h-screen bg-white">
      <header className="px-4 lg:px-8 py-3.5 border-b border-neutral-200">
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Pedidos
        </h1>
      </header>

      <div className="lg:max-w-5xl lg:mx-auto lg:px-8 lg:pt-8">
        <div className="px-4 lg:px-0">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-4">
            <div className="flex-1">
              <SearchBar
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Buscar por folio, cliente o teléfono..."
              />
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="border-b border-neutral-300 pb-2 text-sm text-neutral-600 focus:outline-none bg-transparent"
              />
              {dateFilter && (
                <button
                  onClick={() => setDateFilter("")}
                  className="text-xs text-neutral-400 underline pb-2"
                >
                  Quitar
                </button>
              )}
            </div>
          </div>

          {!loadingMore && orders.length === 0 && (
            <p className="text-center text-sm text-neutral-400 py-16">
              Sin resultados
            </p>
          )}

          {orders.map((order) => {
            const total = Number(order.totalAmount);
            const paid = Number(order.paidAmount);
            const remaining = Math.max(total - paid, 0);
            const progressPct =
              total > 0 ? Math.min((paid / total) * 100, 100) : 0;
            const whatsappUrl = buildPackingWhatsAppUrl(order);
            const dayLabel = formatDayLabel(order.createdAt);
            const showDayHeader = dayLabel !== lastDayLabel;
            lastDayLabel = dayLabel;
            const nextOptions =
              NEXT_STATUS_OPTIONS_BY_FLOW[order.flowType]?.[order.status] ?? [];

            return (
              <div key={order.id}>
                {showDayHeader && (
                  <p className="text-[11px] uppercase tracking-wide text-neutral-400 pt-5 pb-1 first:pt-0">
                    {dayLabel}
                  </p>
                )}

                <div className="py-4 space-y-3 border-b border-neutral-100">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-neutral-400">
                        Folio #{order.id.slice(0, 8)}
                      </p>
                      <p className="text-sm text-neutral-900">
                        {order.client.name}
                      </p>
                      <p className="text-xs text-neutral-400">
                        {order.client.phone}
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        {new Date(order.createdAt).toLocaleString("es-MX", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-neutral-900">
                        ${total.toFixed(2)}
                      </p>
                      <p className="text-[11px] uppercase tracking-wide text-neutral-500">
                        {STATUS_LABELS[order.status]}
                      </p>
                      <p className="text-[11px] text-neutral-400">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                          order.paymentMethod}
                      </p>
                    </div>
                  </div>

                  {order.deliverySlot && (
                    <p className="text-xs text-neutral-500">
                      Entrega: {order.deliverySlot.label}
                    </p>
                  )}
                  {order.rejectionReason && (
                    <p className="text-xs text-red-500">
                      Motivo de cancelación: {order.rejectionReason}
                    </p>
                  )}

                  {order.status === "PREPARING" ? (
                    <div className="space-y-2 pt-1">
                      <p className="text-xs uppercase tracking-wide text-neutral-400">
                        Armar pedido
                      </p>
                      {order.items.map((item) => {
                        const packed =
                          packingInputs[item.id] ??
                          item.packedQuantity ??
                          item.quantity;
                        const complete = packed >= item.quantity;
                        const partial = packed > 0 && packed < item.quantity;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center gap-3 border border-neutral-200 p-2"
                          >
                            <div className="w-10 h-10 bg-neutral-100 flex-shrink-0 overflow-hidden">
                              {item.product.images[0] && (
                                <img
                                  src={item.product.images[0].url}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-neutral-900 truncate">
                                {item.product.title}
                              </p>
                              <ItemDetail item={item} />
                              <p className="text-[11px] text-neutral-400">
                                Pedido: {item.quantity}
                              </p>
                            </div>
                            <input
                              type="number"
                              min={0}
                              max={item.quantity}
                              value={packed}
                              onChange={(e) =>
                                setPackingInputs((prev) => ({
                                  ...prev,
                                  [item.id]: Number(e.target.value),
                                }))
                              }
                              onBlur={() =>
                                handleSavePacking(order.id, item.id)
                              }
                              className="w-16 border border-neutral-300 px-2 py-1.5 text-xs text-center"
                            />
                            <span
                              className={`w-5 h-5 flex-shrink-0 flex items-center justify-center text-xs rounded-full ${
                                complete
                                  ? "bg-green-100 text-green-700"
                                  : partial
                                    ? "bg-yellow-100 text-yellow-700"
                                    : "bg-neutral-100 text-neutral-400"
                              }`}
                            >
                              {complete ? "✓" : partial ? "!" : "·"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {order.items.map((item) => {
                        const isPartial =
                          item.packedQuantity != null &&
                          item.packedQuantity < item.quantity;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center gap-2"
                          >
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
                              <ItemDetail item={item} />
                              {isPartial && (
                                <p className="text-[11px] text-yellow-600">
                                  Parcial
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {order.paymentMethod === "LAYAWAY" && (
                    <div className="bg-neutral-50 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="uppercase tracking-wide text-neutral-500">
                          Apartado
                        </span>
                        <span className="text-neutral-900">
                          ${paid.toFixed(2)} de ${total.toFixed(2)} — faltan $
                          {remaining.toFixed(2)}
                        </span>
                      </div>
                      <div className="h-1.5 bg-neutral-200 overflow-hidden">
                        <div
                          className="h-full bg-neutral-900"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      {remaining > 0 && (
                        <div className="space-y-1 pt-1">
                          <div className="flex gap-2">
                            <input
                              type="number"
                              step="0.01"
                              placeholder="Monto abonado"
                              value={paymentInputs[order.id] ?? ""}
                              onChange={(e) =>
                                setPaymentInputs((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              className="flex-1 border border-neutral-300 px-2 py-1.5 text-xs"
                            />
                            <button
                              onClick={() => handleAddPayment(order.id)}
                              className="text-[11px] uppercase tracking-wide bg-neutral-900 text-white px-3 py-1.5"
                            >
                              Registrar pago
                            </button>
                          </div>
                          {paymentErrors[order.id] && (
                            <p className="text-xs text-red-600">
                              {paymentErrors[order.id]}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {(order.status === "READY_FOR_PICKUP" ||
                    order.status === "SHIPPED") &&
                    whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block text-[11px] uppercase tracking-wide border border-neutral-900 text-neutral-900 px-3 py-1.5"
                      >
                        Notificar armado por WhatsApp
                      </a>
                    )}

                  {(nextOptions.length > 0 ||
                    CAN_CANCEL.includes(order.status)) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {nextOptions.map((opt) => (
                        <button
                          key={opt.value}
                          onClick={() => handleAdvance(order.id, opt.value)}
                          className="text-[11px] uppercase tracking-wide border border-neutral-900 text-neutral-900 px-3 py-1.5"
                        >
                          {opt.label}
                        </button>
                      ))}
                      {CAN_CANCEL.includes(order.status) && (
                        <button
                          onClick={() =>
                            setRejectingId(
                              rejectingId === order.id ? null : order.id,
                            )
                          }
                          className="text-[11px] uppercase tracking-wide border border-red-300 text-red-500 px-3 py-1.5"
                        >
                          Rechazar
                        </button>
                      )}
                    </div>
                  )}

                  {rejectingId === order.id && (
                    <div className="flex items-center gap-2 pt-2">
                      <select
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        className="text-xs border border-neutral-300 px-2 py-1.5 flex-1"
                      >
                        {REJECTION_REASONS.map((reason) => (
                          <option key={reason} value={reason}>
                            {reason}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleReject(order.id)}
                        className="text-[11px] uppercase tracking-wide bg-red-500 text-white px-3 py-1.5"
                      >
                        Confirmar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <div ref={sentinelRef} className="h-8" />
          {loadingMore && (
            <p className="text-center text-xs uppercase tracking-wide text-neutral-400 py-3">
              Cargando...
            </p>
          )}
          {!hasMore && orders.length > 0 && (
            <p className="text-center text-xs uppercase tracking-wide text-neutral-300 py-3">
              Fin de la lista
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

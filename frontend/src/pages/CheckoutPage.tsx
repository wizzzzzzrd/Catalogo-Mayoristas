import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCartStore } from "../store/cartStore";
import { useClientAuthStore } from "../store/clientAuthStore";
import {
  fetchPublicDeliverySlots,
  fetchTenantInfo,
  fetchMyProfile,
  createGuestOrder,
  type DeliverySlot,
  type ClientProfile,
  type TenantInfo,
} from "../api/publicApi";
import { calculateDiscountedPriceFromRules } from "../utils/pricing";

const DAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

const METHOD_LABELS: Record<string, string> = {
  TRANSFER: "Transferencia bancaria",
  CASH_ON_DELIVERY: "Pago contra entrega",
  CARD_OFFLINE: "Tarjeta (fuera de la app)",
  LAYAWAY: "Sistema de apartado",
};

function buildPaymentOptions(
  paymentConfig: Record<string, any> | null,
  layawayAllowed: boolean,
) {
  const hasConfig = paymentConfig && Object.keys(paymentConfig).length > 0;
  const baseKeys = ["TRANSFER", "CASH_ON_DELIVERY", "CARD_OFFLINE"];

  if (!hasConfig) {
    const options = baseKeys.map((key) => ({
      value: key,
      label: METHOD_LABELS[key],
    }));
    if (layawayAllowed)
      options.push({ value: "LAYAWAY", label: METHOD_LABELS.LAYAWAY });
    return options;
  }

  const options = baseKeys
    .filter((key) => paymentConfig![key]?.enabled)
    .map((key) => ({ value: key, label: METHOD_LABELS[key] }));

  if (layawayAllowed && paymentConfig!["LAYAWAY"]?.enabled) {
    options.push({ value: "LAYAWAY", label: METHOD_LABELS.LAYAWAY });
  }

  return options;
}

function PaymentInstructions({
  method,
  config,
}: {
  method: string;
  config: any;
}) {
  if (!config) return null;

  return (
    <div className="bg-neutral-50 p-3 space-y-1 text-sm text-neutral-700">
      {method === "TRANSFER" && (
        <>
          {config.bank && <p>Banco: {config.bank}</p>}
          {config.accountName && <p>Titular: {config.accountName}</p>}
          {config.accountNumber && <p>Cuenta/CLABE: {config.accountNumber}</p>}
        </>
      )}
      {method === "CASH_ON_DELIVERY" && config.address && (
        <p>Dirección: {config.address}</p>
      )}
      {config.instructions && (
        <p className="text-neutral-500">{config.instructions}</p>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { items, clear } = useCartStore();
  const isLoggedIn = !!useClientAuthStore((s) => s.accessToken);

  const [slots, setSlots] = useState<DeliverySlot[]>([]);
  const [tenantInfo, setTenantInfo] = useState<TenantInfo | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [deliverySlotId, setDeliverySlotId] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [confirmation, setConfirmation] = useState<{
    orderId: string;
    total: number;
    flowType: "PAYMENT_FIRST" | "PACK_FIRST";
    whatsappUrl: string | null;
  } | null>(null);

  useEffect(() => {
    if (!slug) return;
    fetchPublicDeliverySlots(slug).then(setSlots);
    fetchTenantInfo(slug).then(setTenantInfo);
  }, [slug]);

  useEffect(() => {
    if (!slug || !isLoggedIn) return;
    fetchMyProfile(slug)
      .then(setProfile)
      .catch(() => setProfile(null));
  }, [slug, isLoggedIn]);

  const paymentOptions = buildPaymentOptions(
    tenantInfo?.paymentConfig ?? null,
    !!profile?.layawayEnabled,
  );

  useEffect(() => {
    if (!paymentMethod && paymentOptions.length > 0) {
      setPaymentMethod(paymentOptions[0].value);
    }
  }, [paymentOptions, paymentMethod]);

  const subtotal = items.reduce(
    (sum, i) =>
      sum +
      calculateDiscountedPriceFromRules(i, i.quantity, profile?.customerType) *
        i.quantity,
    0,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setError("");
    setSubmitting(true);

    try {
      const order = await createGuestOrder(slug, {
        clientName: isLoggedIn ? undefined : clientName,
        clientPhone: isLoggedIn ? undefined : clientPhone,
        paymentMethod: paymentMethod as any,
        deliverySlotId,
        items: items.map((i) => ({
          productId: i.productId,
          variantOptionIds: i.variantOptionIds,
          quantity: i.quantity,
        })),
      });

      const total = Number(order.totalAmount);
      const whatsappUrl =
        order.flowType === "PAYMENT_FIRST" && tenantInfo?.whatsappNumber
          ? `https://wa.me/${tenantInfo.whatsappNumber}?text=${encodeURIComponent(
              `Hola, soy ${clientName || profile?.name || ""}, adjunto el comprobante de mi pedido #${order.id.slice(0, 8)} por el monto de $${total.toFixed(2)}`,
            )}`
          : null;

      setConfirmation({
        orderId: order.id,
        total,
        flowType: order.flowType,
        whatsappUrl,
      });
      clear();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ??
          "No se pudo crear el pedido, intenta de nuevo",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 text-center gap-4">
        <p className="text-lg text-neutral-900">¡Pedido recibido!</p>
        <p className="text-sm text-neutral-500 max-w-xs">
          Folio #{confirmation.orderId.slice(0, 8)} — Total $
          {confirmation.total.toFixed(2)}
        </p>

        {confirmation.flowType === "PAYMENT_FIRST" ? (
          <>
            <p className="text-sm text-neutral-500 max-w-xs">
              El vendedor revisará tu pedido en cuanto reciba tu comprobante de
              pago.
            </p>
            {confirmation.whatsappUrl && (
              <a
                href={confirmation.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full max-w-xs bg-neutral-900 text-white py-3.5 text-[13px] uppercase tracking-[0.1em] font-medium text-center"
              >
                Enviar comprobante por WhatsApp
              </a>
            )}
          </>
        ) : (
          <p className="text-sm text-neutral-500 max-w-xs">
            Estamos armando tu pedido en tienda. Te avisaremos por WhatsApp
            {isLoggedIn ? " y aquí en tu cuenta" : ""} en cuanto sepamos
            exactamente qué se pudo completar — ahí te indicaremos cómo proceder
            con el pago.
          </p>
        )}

        <button
          onClick={() => navigate(`/tienda/${slug}/catalogo`)}
          className="text-sm underline text-neutral-500 mt-2"
        >
          Volver al catálogo
        </button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-neutral-500">
        Tu carrito está vacío
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-28">
      <header className="sticky top-0 bg-white/95 backdrop-blur border-b border-neutral-200 px-4 py-3.5 z-10 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="text-neutral-900 text-lg leading-none"
        >
          ←
        </button>
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Confirmar pedido
        </h1>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="px-4 py-6 space-y-8 max-w-md mx-auto">
          {error && (
            <p className="text-sm text-red-600 bg-red-50 px-3 py-2">{error}</p>
          )}

          {!isLoggedIn && (
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-wide text-neutral-400">
                Tus datos
              </p>
              <input
                required
                placeholder="Nombre o negocio"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
              <input
                required
                placeholder="Teléfono (WhatsApp)"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>
          )}

          {slots.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-wide text-neutral-400">
                Punto y horario de entrega
              </p>
              {slots.map((slot) => (
                <label
                  key={slot.id}
                  className="flex items-center justify-between border border-neutral-300 px-3 py-2.5 text-sm cursor-pointer has-[:checked]:border-neutral-900"
                >
                  <span>
                    {slot.label} — {DAYS[slot.dayOfWeek]} {slot.startTime}–
                    {slot.endTime}
                  </span>
                  <input
                    type="radio"
                    name="deliverySlot"
                    value={slot.id}
                    checked={deliverySlotId === slot.id}
                    onChange={() => setDeliverySlotId(slot.id)}
                    className="accent-neutral-900"
                  />
                </label>
              ))}
            </div>
          )}

          <div className="space-y-3">
            <p className="text-xs uppercase tracking-wide text-neutral-400">
              Método de pago
            </p>
            {paymentOptions.length === 0 && (
              <p className="text-sm text-neutral-400">
                Esta tienda todavía no tiene métodos de pago configurados.
              </p>
            )}
            {paymentOptions.map((option) => (
              <div key={option.value}>
                <label className="flex items-center justify-between border border-neutral-300 px-3 py-2.5 text-sm cursor-pointer has-[:checked]:border-neutral-900">
                  <span>{option.label}</span>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={option.value}
                    checked={paymentMethod === option.value}
                    onChange={() => setPaymentMethod(option.value)}
                    className="accent-neutral-900"
                  />
                </label>
                {paymentMethod === option.value && (
                  <PaymentInstructions
                    method={option.value}
                    config={tenantInfo?.paymentConfig?.[option.value]}
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-sm pt-2 border-t border-neutral-200">
            <span className="text-neutral-500">Total</span>
            <span className="text-neutral-900 font-medium">
              ${subtotal.toFixed(2)}
            </span>
          </div>
        </div>

        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-neutral-200 p-4">
          <button
            type="submit"
            disabled={submitting || paymentOptions.length === 0}
            className="w-full bg-neutral-900 text-white py-3.5 text-[13px] uppercase tracking-[0.1em] font-medium disabled:opacity-50"
          >
            {submitting ? "Enviando..." : "Enviar pedido"}
          </button>
        </div>
      </form>
    </div>
  );
}

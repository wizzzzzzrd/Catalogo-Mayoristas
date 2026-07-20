import { useEffect, useState } from "react";
import {
  fetchSettings,
  updateSettings,
  type StoreSettings,
} from "../api/settings";

const PAYMENT_METHODS = [
  { key: "TRANSFER", label: "Transferencia bancaria" },
  { key: "CASH_ON_DELIVERY", label: "Pago contra entrega" },
  { key: "CARD_OFFLINE", label: "Tarjeta (fuera de la app)" },
  { key: "LAYAWAY", label: "Sistema de apartado" },
];

export default function SettingsPage() {
  const [loaded, setLoaded] = useState(false);
  const [inventoryPolicy, setInventoryPolicy] = useState<
    "HYBRID" | "TRACKED" | "UNLIMITED"
  >("HYBRID");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [announcementText, setAnnouncementText] = useState("");
  const [paymentConfig, setPaymentConfig] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    fetchSettings().then((data: StoreSettings) => {
      setInventoryPolicy(data.inventoryPolicy);
      setWhatsappNumber(data.whatsappNumber ?? "");
      setAnnouncementText(data.announcementText ?? "");
      setPaymentConfig(data.paymentConfig ?? {});
      setLoaded(true);
    });
  }, []);

  const updateMethodField = (method: string, field: string, value: any) => {
    setPaymentConfig((prev) => ({
      ...prev,
      [method]: { ...(prev[method] ?? {}), [field]: value },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings({
        inventoryPolicy,
        whatsappNumber,
        announcementText,
        paymentConfig,
      });
      setSuccessMessage("Configuración guardada");
      setTimeout(() => setSuccessMessage(""), 2500);
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-neutral-400">
        Cargando...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="px-4 lg:px-8 py-3.5 border-b border-neutral-200">
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Configuración
        </h1>
      </header>

      <div className="lg:max-w-2xl lg:mx-auto lg:px-8 lg:pt-8 px-4 pt-4 pb-16 space-y-10">
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wide text-neutral-400">
            Manejo de inventario
          </p>
          <div className="space-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={inventoryPolicy === "HYBRID"}
                onChange={() => setInventoryPolicy("HYBRID")}
              />
              Híbrido — cada producto o categoría decide
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={inventoryPolicy === "TRACKED"}
                onChange={() => setInventoryPolicy("TRACKED")}
              />
              Con stock — toda la tienda descuenta inventario
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                checked={inventoryPolicy === "UNLIMITED"}
                onChange={() => setInventoryPolicy("UNLIMITED")}
              />
              Sin stock — venta libre en toda la tienda
            </label>
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wide text-neutral-400">
            WhatsApp de la tienda
          </p>
          <input
            placeholder="Ej. 5215512345678 (con código de país)"
            value={whatsappNumber}
            onChange={(e) => setWhatsappNumber(e.target.value)}
            className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wide text-neutral-400">
            Anuncio en la parte superior de la tienda
          </p>
          <input
            placeholder="Ej. Envío gratis en pedidos mayores a $2,000"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
          />
        </div>

        <div className="space-y-6">
          <p className="text-xs uppercase tracking-wide text-neutral-400">
            Métodos de pago
          </p>

          {PAYMENT_METHODS.map((method) => {
            const config = paymentConfig[method.key] ?? {};
            return (
              <div
                key={method.key}
                className="border border-neutral-200 p-4 space-y-3"
              >
                <label className="flex items-center gap-2 text-sm font-medium text-neutral-900">
                  <input
                    type="checkbox"
                    checked={config.enabled ?? false}
                    onChange={(e) =>
                      updateMethodField(method.key, "enabled", e.target.checked)
                    }
                  />
                  {method.label}
                </label>

                {config.enabled && (
                  <div className="space-y-2 pl-6">
                    {method.key === "TRANSFER" && (
                      <>
                        <input
                          placeholder="Banco"
                          value={config.bank ?? ""}
                          onChange={(e) =>
                            updateMethodField(
                              method.key,
                              "bank",
                              e.target.value,
                            )
                          }
                          className="w-full border border-neutral-300 px-3 py-2 text-sm"
                        />
                        <input
                          placeholder="Nombre del titular"
                          value={config.accountName ?? ""}
                          onChange={(e) =>
                            updateMethodField(
                              method.key,
                              "accountName",
                              e.target.value,
                            )
                          }
                          className="w-full border border-neutral-300 px-3 py-2 text-sm"
                        />
                        <input
                          placeholder="Número de cuenta / CLABE"
                          value={config.accountNumber ?? ""}
                          onChange={(e) =>
                            updateMethodField(
                              method.key,
                              "accountNumber",
                              e.target.value,
                            )
                          }
                          className="w-full border border-neutral-300 px-3 py-2 text-sm"
                        />
                      </>
                    )}
                    {method.key === "CASH_ON_DELIVERY" && (
                      <input
                        placeholder="Dirección de la tienda"
                        value={config.address ?? ""}
                        onChange={(e) =>
                          updateMethodField(
                            method.key,
                            "address",
                            e.target.value,
                          )
                        }
                        className="w-full border border-neutral-300 px-3 py-2 text-sm"
                      />
                    )}
                    <textarea
                      placeholder="Instrucciones adicionales para el cliente"
                      value={config.instructions ?? ""}
                      onChange={(e) =>
                        updateMethodField(
                          method.key,
                          "instructions",
                          e.target.value,
                        )
                      }
                      rows={2}
                      className="w-full border border-neutral-300 px-3 py-2 text-sm"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {successMessage && (
          <p className="text-xs text-green-600">{successMessage}</p>
        )}

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-neutral-900 text-white py-3 text-[13px] uppercase tracking-[0.1em] font-medium disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar configuración"}
        </button>
      </div>
    </div>
  );
}

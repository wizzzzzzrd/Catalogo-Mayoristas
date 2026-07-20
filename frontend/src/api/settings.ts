import { apiClient } from "./client";

export interface StoreSettings {
  inventoryPolicy: "HYBRID" | "TRACKED" | "UNLIMITED";
  whatsappNumber: string | null;
  announcementText: string | null;
  paymentConfig: Record<string, any> | null;
}

export async function fetchSettings() {
  const { data } = await apiClient.get("/settings");
  return data as StoreSettings;
}

export async function updateSettings(payload: Partial<StoreSettings>) {
  const { data } = await apiClient.patch("/settings", payload);
  return data as StoreSettings;
}

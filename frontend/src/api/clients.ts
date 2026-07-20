import { apiClient } from "./client";

export interface Client {
  id: string;
  name: string;
  phone: string;
  customerType: "REGULAR" | "WHOLESALE" | "VIP";
  layawayEnabled: boolean;
  createdAt: string;
}

export async function fetchClients(
  params: { cursor?: string; search?: string } = {},
) {
  const { data } = await apiClient.get("/clients", { params });
  return data as { items: Client[]; nextCursor: string | null };
}

export async function updateClient(
  id: string,
  payload: Partial<{
    customerType: string;
    layawayEnabled: boolean;
    name: string;
    phone: string;
  }>,
) {
  const { data } = await apiClient.patch(`/clients/${id}`, payload);
  return data as Client;
}

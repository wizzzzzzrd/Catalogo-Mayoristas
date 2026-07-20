import axios from "axios";
import { useClientAuthStore } from "../store/clientAuthStore";
import type { Product } from "../types";

const client = axios.create({ baseURL: "http://localhost:3000" });

client.interceptors.request.use((config) => {
  const token = useClientAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function fetchPublicProducts(
  slug: string,
  params: { cursor?: string; search?: string; categoryId?: string } = {},
) {
  const { data } = await client.get(`/public/${slug}/products`, { params });
  return data as { items: Product[]; nextCursor: string | null };
}
export async function fetchPublicProduct(slug: string, id: string) {
  const { data } = await client.get(`/public/${slug}/products/${id}`);
  return data as Product;
}

export interface DeliverySlot {
  id: string;
  label: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export async function fetchPublicDeliverySlots(slug: string) {
  const { data } = await client.get(`/public/${slug}/delivery-slots`);
  return data as DeliverySlot[];
}

export interface TenantInfo {
  name: string;
  whatsappNumber: string | null;
  announcementText: string | null;
  paymentConfig: Record<string, any> | null;
}

export interface PublicCategory {
  id: string;
  name: string;
  imageUrl: string | null;
  children: { id: string; name: string; imageUrl: string | null }[];
}

export async function fetchPublicCategories(slug: string) {
  const { data } = await client.get(`/public/${slug}/categories`);
  return data as PublicCategory[];
}

export async function fetchTenantInfo(slug: string) {
  const { data } = await client.get(`/public/${slug}`);
  return data as TenantInfo;
}

export interface GuestOrderPayload {
  clientName: string;
  clientPhone: string;
  paymentMethod: "TRANSFER" | "CASH_ON_DELIVERY" | "LAYAWAY" | "CARD_OFFLINE";
  deliverySlotId?: string;
  items: { productId: string; quantity: number }[];
}

export async function createGuestOrder(
  slug: string,
  payload: GuestOrderPayload,
) {
  const { data } = await client.post(`/public/${slug}/orders`, payload);
  return data as {
    id: string;
    totalAmount: string;
    flowType: "PAYMENT_FIRST" | "PACK_FIRST";
    status: string;
  };
}
export async function registerClient(
  slug: string,
  payload: { name: string; phone: string; email: string; password: string },
) {
  const { data } = await client.post(`/public/${slug}/auth/register`, payload);
  return data as { accessToken: string; refreshToken: string };
}

export async function loginClient(
  slug: string,
  payload: { email: string; password: string },
) {
  const { data } = await client.post(`/public/${slug}/auth/login`, payload);
  return data as { accessToken: string; refreshToken: string };
}

export async function fetchMyOrders(slug: string) {
  const { data } = await client.get(`/public/${slug}/my-orders`);
  return data;
}

export interface ClientProfile {
  id: string;
  name: string;
  phone: string;
  customerType: "REGULAR" | "WHOLESALE" | "VIP";
  layawayEnabled: boolean;
}

export async function fetchMyProfile(slug: string) {
  const { data } = await client.get(`/public/${slug}/me`);
  return data as ClientProfile;
}

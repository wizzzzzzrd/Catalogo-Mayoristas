import { apiClient } from "./client";

export async function fetchStaffOrders(
  params: { cursor?: string; search?: string } = {},
) {
  const { data } = await apiClient.get("/orders", { params });
  return data;
}

export async function fetchOrder(orderId: string) {
  const { data } = await apiClient.get(`/orders/${orderId}`);
  return data;
}

export async function fetchUnseenOrdersCount(since: string) {
  const { data } = await apiClient.get("/orders/count", { params: { since } });
  return data as { count: number };
}

export async function updateOrderStatus(
  orderId: string,
  payload: { status: string; rejectionReason?: string },
) {
  const { data } = await apiClient.patch(`/orders/${orderId}/status`, payload);
  return data;
}

export async function addOrderPayment(orderId: string, amount: number) {
  const { data } = await apiClient.patch(`/orders/${orderId}/payment`, {
    amount,
  });
  return data;
}

export async function updateItemPacking(
  orderId: string,
  itemId: string,
  packedQuantity: number,
) {
  const { data } = await apiClient.patch(
    `/orders/${orderId}/items/${itemId}/packing`,
    { packedQuantity },
  );
  return data;
}

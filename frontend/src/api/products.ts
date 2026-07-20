import { apiClient } from "./client";
import type { Product } from "../types";

export type { Product, ProductImage } from "../types";

export async function fetchProducts(
  params: { cursor?: string; search?: string } = {},
) {
  const { data } = await apiClient.get("/products", { params });
  return data as { items: Product[]; nextCursor: string | null };
}

export async function fetchProduct(id: string) {
  const { data } = await apiClient.get(`/products/${id}`);
  return data as Product;
}

export async function createProduct(payload: Record<string, any>) {
  const { data } = await apiClient.post("/products", payload);
  return data as Product;
}

export async function updateProduct(id: string, payload: Record<string, any>) {
  const { data } = await apiClient.patch(`/products/${id}`, payload);
  return data as Product;
}

export async function uploadProductImages(productId: string, files: File[]) {
  const formData = new FormData();
  files.forEach((file) => formData.append("images", file));
  const { data } = await apiClient.post(
    `/products/${productId}/images`,
    formData,
  );
  return data;
}

export async function deleteProductImage(productId: string, imageId: string) {
  const { data } = await apiClient.delete(
    `/products/${productId}/images/${imageId}`,
  );
  return data;
}

export async function linkColorSibling(
  productId: string,
  targetProductId: string,
) {
  const { data } = await apiClient.patch(`/products/${productId}/link-color`, {
    targetProductId,
  });
  return data;
}

import { apiClient } from "./client";

export interface VariantOption {
  id: string;
  value: string;
  position: number;
}

export interface VariantGroup {
  id: string;
  name: string;
  categoryId: string;
  options: VariantOption[];
}

export async function fetchVariantGroups(categoryId: string) {
  const { data } = await apiClient.get("/variant-groups", {
    params: { categoryId },
  });
  return data as VariantGroup[];
}

export async function setProductVariant(
  productId: string,
  variantOptionId: string,
  isActive: boolean,
) {
  const { data } = await apiClient.post(`/products/${productId}/variants`, {
    variantOptionId,
    isActive,
  });
  return data;
}

export async function createVariantGroup(payload: {
  categoryId: string;
  name: string;
  options: string[];
}) {
  const { data } = await apiClient.post("/variant-groups", payload);
  return data as VariantGroup;
}

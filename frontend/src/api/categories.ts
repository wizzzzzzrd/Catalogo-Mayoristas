import { apiClient } from "./client";

export interface Category {
  id: string;
  name: string;
  parentId: string | null;
  defaultInventoryMode: "TRACKED" | "UNLIMITED" | null;
  isActive: boolean;
}

export async function fetchCategories() {
  const { data } = await apiClient.get("/categories");
  return data as Category[];
}

export async function createCategory(payload: {
  name: string;
  parentId?: string;
  defaultInventoryMode?: "TRACKED" | "UNLIMITED";
}) {
  const { data } = await apiClient.post("/categories", payload);
  return data as Category;
}

export async function updateCategory(
  id: string,
  payload: Partial<{
    name: string;
    parentId: string;
    defaultInventoryMode: string;
    isActive: boolean;
  }>,
) {
  const { data } = await apiClient.patch(`/categories/${id}`, payload);
  return data as Category;
}

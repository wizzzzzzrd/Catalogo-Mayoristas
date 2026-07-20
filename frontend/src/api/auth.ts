import { apiClient } from "./client";

export async function loginRequest(email: string, password: string) {
  const { data } = await apiClient.post("/auth/login", { email, password });
  return data as { accessToken: string; refreshToken: string };
}

export async function getMe() {
  const { data } = await apiClient.get("/me");
  return data as { userId: string; tenantId: string; role: string };
}

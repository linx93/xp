import type {
  ToyDashboardStats,
  ToyProductDetailResponse,
  ToyProductListResponse
} from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:3210/api";

async function request<T>(path: string) {
  const response = await fetch(`${API_BASE}${path}`);

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const message =
      payload && typeof payload === "object" && "message" in payload
        ? (payload as { message: string }).message
        : `API request failed: ${response.status} ${response.statusText}`;
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export async function getDashboardStats() {
  return request<ToyDashboardStats>("/stats");
}

export async function getProducts(limit?: number) {
  const params = new URLSearchParams();
  if (limit) {
    params.append("limit", String(limit));
  }

  const query = params.toString() ? `?${params.toString()}` : "";
  return request<ToyProductListResponse>(`/products${query}`);
}

export async function getProductDetail(productId: string) {
  return request<ToyProductDetailResponse>(`/products/${encodeURIComponent(productId)}`);
}

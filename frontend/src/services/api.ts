import {
  Order,
  OrderStatus,
  OrderAnalytics,
  PaginatedResponse,
  OrderFilters,
  DataQualityWarning,
  CreateOrderRequest,
} from "../../../shared/types";

const API_BASE_URL =
  (import.meta.env.VITE_API_URL || "http://localhost:3000") + "/api";

/** Checks for HTTP errors, then parses and returns typed JSON. */
async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({
      error: `HTTP ${response.status}`,
      message: response.statusText,
    }));
    throw new Error(
      errorData.message || errorData.error || "An unknown error occurred",
    );
  }
  return response.json() as Promise<T>;
}

/** Builds a URL with query params, omitting undefined values. */
function buildUrl(
  path: string,
  params?: Record<string, string | number | undefined>,
): string {
  const url = new URL(`${API_BASE_URL}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

export const ordersApi = {
  async getOrders(filters?: OrderFilters): Promise<PaginatedResponse<Order>> {
    const url = buildUrl(
      "/orders",
      filters as Record<string, string | number | undefined>,
    );
    const response = await fetch(url);
    return handleResponse<PaginatedResponse<Order>>(response);
  },

  async getOrderById(id: string): Promise<Order> {
    const response = await fetch(`${API_BASE_URL}/orders/${id}`);
    return handleResponse<Order>(response);
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const response = await fetch(`${API_BASE_URL}/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    return handleResponse<Order>(response);
  },

  async createOrder(order: CreateOrderRequest): Promise<Order> {
    const response = await fetch(`${API_BASE_URL}/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(order),
    });
    return handleResponse<Order>(response);
  },

  async getAnalytics(): Promise<OrderAnalytics> {
    const response = await fetch(`${API_BASE_URL}/orders/analytics`);
    return handleResponse<OrderAnalytics>(response);
  },

  async getWarnings(): Promise<DataQualityWarning[]> {
    const response = await fetch(`${API_BASE_URL}/orders/warnings`);
    return handleResponse<DataQualityWarning[]>(response);
  },
};

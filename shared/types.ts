export type OrderStatus = "pending" | "preparing" | "ready" | "delivered";

export type OrderType = "delivery" | "pickup";

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

// NOTE: customer data is embedded per order — in a real app, this would
// be a separate Customer table with a foreign key.
export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerRewardPoints: number;
  orderType: OrderType;
  status: OrderStatus;
  items: OrderItem[];
  total: number;
  createdAt: string; // ISO 8601 date string
  updatedAt?: string; // ISO 8601 date string — set on every status change
}

export interface ApiError {
  error: string;
  message?: string;
}

export interface CreateOrderRequest {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerRewardPoints?: number;
  orderType: OrderType;
  items: Omit<OrderItem, "id">[];
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface OrderFilters {
  status?: OrderStatus;
  orderType?: OrderType;
  search?: string;
  sortBy?: "createdAt" | "total" | "customerName";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface OrderAnalytics {
  totalOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
  ordersByStatus: Record<OrderStatus, number>;
  ordersByType: Record<OrderType, number>;
  revenueByType: Record<OrderType, number>;
  topItems: { name: string; quantity: number; revenue: number }[];
  recentOrdersCount: number; // orders in last hour
}

export interface DataQualityWarning {
  orderId: string;
  field: string;
  issue: string;
  severity: "warning" | "error";
}

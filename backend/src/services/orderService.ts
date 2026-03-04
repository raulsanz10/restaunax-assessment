import { v4 as uuidv4 } from "uuid";
import {
  Order,
  OrderStatus,
  OrderAnalytics,
  DataQualityWarning,
} from "../../../shared/types";
import { mockOrders } from "../data/mockOrders";
import {
  CreateOrderInput,
  OrderFiltersInput,
} from "../validators/orderValidators";

// In-memory store seeded from mock data.
// Backfill updatedAt for legacy entries that don't have it.
let orders: Order[] = mockOrders.map((o) => ({
  ...o,
  updatedAt: o.updatedAt ?? o.createdAt,
}));

// Valid status transitions — enforces a linear workflow
const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["preparing"],
  preparing: ["ready"],
  ready: ["delivered"],
  delivered: [], // terminal state
};

/** Scans orders for common data quality problems (empty names, bad emails, etc.). */
export function getDataQualityWarnings(): DataQualityWarning[] {
  const warnings: DataQualityWarning[] = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  for (const order of orders) {
    if (!order.customerName || order.customerName.trim() === "") {
      warnings.push({
        orderId: order.id,
        field: "customerName",
        issue: "Customer name is empty",
        severity: "error",
      });
    }

    if (!emailRegex.test(order.customerEmail)) {
      warnings.push({
        orderId: order.id,
        field: "customerEmail",
        issue: `Invalid email format: ${order.customerEmail}`,
        severity: "error",
      });
    }

    if (order.customerRewardPoints < 0) {
      warnings.push({
        orderId: order.id,
        field: "customerRewardPoints",
        issue: `Negative reward points: ${order.customerRewardPoints}`,
        severity: "warning",
      });
    }

    // Verify total matches item sum
    const calculatedTotal = order.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    );
    const roundedCalculated = Math.round(calculatedTotal * 100) / 100;
    if (Math.abs(roundedCalculated - order.total) > 0.01) {
      warnings.push({
        orderId: order.id,
        field: "total",
        issue: `Total mismatch: listed as $${order.total}, calculated as $${roundedCalculated}`,
        severity: "warning",
      });
    }
  }

  return warnings;
}

export function getOrders(filters: OrderFiltersInput): {
  data: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  let filtered = [...orders];

  if (filters.status) {
    filtered = filtered.filter((o) => o.status === filters.status);
  }

  if (filters.orderType) {
    filtered = filtered.filter((o) => o.orderType === filters.orderType);
  }

  if (filters.search) {
    const searchLower = filters.search.toLowerCase();
    filtered = filtered.filter(
      (o) =>
        o.customerName.toLowerCase().includes(searchLower) ||
        o.customerEmail.toLowerCase().includes(searchLower) ||
        o.id.toLowerCase().includes(searchLower) ||
        o.items.some((item) => item.name.toLowerCase().includes(searchLower)),
    );
  }

  // Sort
  const sortBy = filters.sortBy || "createdAt";
  const sortOrder = filters.sortOrder || "desc";
  filtered.sort((a, b) => {
    let comparison = 0;
    switch (sortBy) {
      case "createdAt":
        comparison =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
      case "total":
        comparison = a.total - b.total;
        break;
      case "customerName":
        comparison = a.customerName.localeCompare(b.customerName);
        break;
    }
    return sortOrder === "asc" ? comparison : -comparison;
  });

  // Paginate
  const page = filters.page || 1;
  const limit = filters.limit || 20;
  const total = filtered.length;
  const totalPages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const data = filtered.slice(startIndex, startIndex + limit);

  return { data, total, page, limit, totalPages };
}

export function getOrderById(id: string): Order | undefined {
  return orders.find((o) => o.id === id);
}

export function createOrder(input: CreateOrderInput): Order {
  const itemsWithIds = input.items.map((item) => ({
    ...item,
    id: `item_${uuidv4().slice(0, 8)}`,
  }));

  const total =
    Math.round(
      itemsWithIds.reduce((sum, item) => sum + item.price * item.quantity, 0) *
        100,
    ) / 100;

  const now = new Date().toISOString();

  const newOrder: Order = {
    id: `ord_${uuidv4().slice(0, 8)}`,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    customerRewardPoints: input.customerRewardPoints ?? 0,
    orderType: input.orderType,
    status: "pending",
    items: itemsWithIds,
    total,
    createdAt: now,
    updatedAt: now,
  };

  orders.unshift(newOrder);
  analyticsCache = null;
  return newOrder;
}

/** Advance an order through the status state machine. */
export function updateOrderStatus(
  id: string,
  newStatus: OrderStatus,
): { order: Order } | { error: string } {
  const orderIndex = orders.findIndex((o) => o.id === id);
  if (orderIndex === -1) {
    return { error: "Order not found" };
  }

  const order = orders[orderIndex];
  const allowedTransitions = STATUS_TRANSITIONS[order.status];

  if (!allowedTransitions.includes(newStatus)) {
    return {
      error: `Invalid status transition: cannot move from '${order.status}' to '${newStatus}'. Allowed: ${allowedTransitions.length > 0 ? allowedTransitions.join(", ") : "none (terminal state)"}`,
    };
  }

  orders[orderIndex] = {
    ...order,
    status: newStatus,
    updatedAt: new Date().toISOString(),
  };
  analyticsCache = null;
  return { order: orders[orderIndex] };
}

// ---- Analytics (cached, invalidated on mutations) ----
let analyticsCache: OrderAnalytics | null = null;

export function getAnalytics(): OrderAnalytics {
  if (analyticsCache) return analyticsCache;
  const ordersByStatus: Record<OrderStatus, number> = {
    pending: 0,
    preparing: 0,
    ready: 0,
    delivered: 0,
  };

  const ordersByType: Record<string, number> = {
    delivery: 0,
    pickup: 0,
  };

  const revenueByType: Record<string, number> = {
    delivery: 0,
    pickup: 0,
  };

  const itemMap = new Map<string, { quantity: number; revenue: number }>();
  let totalRevenue = 0;

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  let recentOrdersCount = 0;

  for (const order of orders) {
    ordersByStatus[order.status]++;
    ordersByType[order.orderType]++;
    revenueByType[order.orderType] += order.total;
    totalRevenue += order.total;

    if (new Date(order.createdAt) > oneHourAgo) {
      recentOrdersCount++;
    }

    for (const item of order.items) {
      const existing = itemMap.get(item.name);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += item.price * item.quantity;
      } else {
        itemMap.set(item.name, {
          quantity: item.quantity,
          revenue: item.price * item.quantity,
        });
      }
    }
  }

  const topItems = Array.from(itemMap.entries())
    .map(([name, data]) => ({
      name,
      quantity: data.quantity,
      revenue: Math.round(data.revenue * 100) / 100,
    }))
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 10);

  analyticsCache = {
    totalOrders: orders.length,
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    averageOrderValue:
      orders.length > 0
        ? Math.round((totalRevenue / orders.length) * 100) / 100
        : 0,
    ordersByStatus,
    ordersByType: ordersByType as Record<"delivery" | "pickup", number>,
    revenueByType: revenueByType as Record<"delivery" | "pickup", number>,
    topItems,
    recentOrdersCount,
  };

  return analyticsCache;
}

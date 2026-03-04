import { describe, it, expect } from "vitest";
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrderStatus,
  getAnalytics,
  getDataQualityWarnings,
} from "./orderService";
import type { CreateOrderInput } from "../validators/orderValidators";

/* ---------- helpers ---------- */

function validOrderInput(
  overrides?: Partial<CreateOrderInput>,
): CreateOrderInput {
  return {
    customerName: "Test User",
    customerEmail: "test@example.com",
    customerPhone: "+1-555-0000",
    customerRewardPoints: 0,
    orderType: "delivery",
    items: [{ name: "Margherita Pizza", quantity: 1, price: 12.99 }],
    ...overrides,
  };
}

/* ---------- suites ---------- */

describe("orderService", () => {
  /* -------- getOrders -------- */
  describe("getOrders", () => {
    it("returns paginated results from mock data", () => {
      const result = getOrders({ page: 1, limit: 5 });
      expect(result.data.length).toBeLessThanOrEqual(5);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(5);
      expect(result.total).toBeGreaterThan(0);
      expect(result.totalPages).toBeGreaterThanOrEqual(1);
    });

    it("filters by status", () => {
      const result = getOrders({ status: "pending", page: 1, limit: 100 });
      result.data.forEach((o) => expect(o.status).toBe("pending"));
    });

    it("filters by orderType", () => {
      const result = getOrders({ orderType: "pickup", page: 1, limit: 100 });
      result.data.forEach((o) => expect(o.orderType).toBe("pickup"));
    });

    it("searches by customer name", () => {
      const result = getOrders({
        search: "Sarah",
        page: 1,
        limit: 100,
      });
      expect(result.data.some((o) => o.customerName.includes("Sarah"))).toBe(
        true,
      );
    });

    it("sorts by total ascending", () => {
      const result = getOrders({
        sortBy: "total",
        sortOrder: "asc",
        page: 1,
        limit: 100,
      });
      for (let i = 1; i < result.data.length; i++) {
        expect(result.data[i].total).toBeGreaterThanOrEqual(
          result.data[i - 1].total,
        );
      }
    });
  });

  /* -------- getOrderById -------- */
  describe("getOrderById", () => {
    it("returns an order when the id exists", () => {
      const order = getOrderById("ord_001");
      expect(order).toBeDefined();
      expect(order?.id).toBe("ord_001");
    });

    it("returns undefined for non-existent id", () => {
      expect(getOrderById("ord_NOPE")).toBeUndefined();
    });
  });

  /* -------- createOrder -------- */
  describe("createOrder", () => {
    it("creates an order with correct fields", () => {
      const order = createOrder(validOrderInput());
      expect(order.id).toMatch(/^ord_/);
      expect(order.status).toBe("pending");
      expect(order.customerName).toBe("Test User");
      expect(order.items).toHaveLength(1);
      expect(order.total).toBe(12.99);
      expect(order.createdAt).toBeDefined();
      expect(order.updatedAt).toBeDefined();
      expect(order.updatedAt).toBe(order.createdAt);
    });

    it("calculates total from item prices and quantities", () => {
      const order = createOrder(
        validOrderInput({
          items: [
            { name: "A", quantity: 2, price: 10.0 },
            { name: "B", quantity: 1, price: 5.5 },
          ],
        }),
      );
      expect(order.total).toBe(25.5);
    });

    it("is retrievable by id after creation", () => {
      const created = createOrder(validOrderInput());
      const fetched = getOrderById(created.id);
      expect(fetched).toEqual(created);
    });
  });

  /* -------- updateOrderStatus -------- */
  describe("updateOrderStatus — state machine", () => {
    it("allows pending → preparing", () => {
      const order = createOrder(validOrderInput());
      const result = updateOrderStatus(order.id, "preparing");
      expect("order" in result).toBe(true);
      if ("order" in result) {
        expect(result.order.status).toBe("preparing");
        // updatedAt should be a valid ISO date (may equal createdAt within same ms)
        expect(
          new Date(result.order.updatedAt!).getTime(),
        ).toBeGreaterThanOrEqual(new Date(order.createdAt).getTime());
      }
    });

    it("allows preparing → ready → delivered", () => {
      const order = createOrder(validOrderInput());
      updateOrderStatus(order.id, "preparing");
      updateOrderStatus(order.id, "ready");
      const result = updateOrderStatus(order.id, "delivered");
      expect("order" in result).toBe(true);
      if ("order" in result) {
        expect(result.order.status).toBe("delivered");
      }
    });

    it("rejects skipping a status (pending → ready)", () => {
      const order = createOrder(validOrderInput());
      const result = updateOrderStatus(order.id, "ready");
      expect("error" in result).toBe(true);
    });

    it("rejects backward transition (preparing → pending)", () => {
      const order = createOrder(validOrderInput());
      updateOrderStatus(order.id, "preparing");
      const result = updateOrderStatus(order.id, "pending");
      expect("error" in result).toBe(true);
    });

    it("rejects transition from terminal state (delivered)", () => {
      const order = createOrder(validOrderInput());
      updateOrderStatus(order.id, "preparing");
      updateOrderStatus(order.id, "ready");
      updateOrderStatus(order.id, "delivered");
      const result = updateOrderStatus(order.id, "preparing");
      expect("error" in result).toBe(true);
    });

    it("returns error for non-existent order", () => {
      const result = updateOrderStatus("ord_NOPE", "preparing");
      expect("error" in result).toBe(true);
    });
  });

  /* -------- getAnalytics -------- */
  describe("getAnalytics", () => {
    it("returns correct aggregate shape", () => {
      const a = getAnalytics();
      expect(a.totalOrders).toBeGreaterThan(0);
      expect(a.totalRevenue).toBeGreaterThan(0);
      expect(a.averageOrderValue).toBeGreaterThan(0);
      expect(a.ordersByStatus).toHaveProperty("pending");
      expect(a.ordersByStatus).toHaveProperty("preparing");
      expect(a.ordersByStatus).toHaveProperty("ready");
      expect(a.ordersByStatus).toHaveProperty("delivered");
      expect(a.ordersByType).toHaveProperty("delivery");
      expect(a.ordersByType).toHaveProperty("pickup");
    });

    it("topItems is sorted descending by quantity", () => {
      const { topItems } = getAnalytics();
      for (let i = 1; i < topItems.length; i++) {
        expect(topItems[i].quantity).toBeLessThanOrEqual(
          topItems[i - 1].quantity,
        );
      }
    });

    it("returns cached result on second call", () => {
      const a = getAnalytics();
      const b = getAnalytics();
      // Should be the exact same object reference (cache hit)
      expect(a).toBe(b);
    });

    it("cache is busted after creating an order", () => {
      const before = getAnalytics();
      createOrder(validOrderInput());
      const after = getAnalytics();
      expect(after).not.toBe(before);
      expect(after.totalOrders).toBe(before.totalOrders + 1);
    });
  });

  /* -------- getDataQualityWarnings -------- */
  describe("getDataQualityWarnings", () => {
    it("detects known data quality issues in mock data", () => {
      const warnings = getDataQualityWarnings();
      // mock data has: empty name (ord_007), invalid email (ord_005),
      // negative reward points (ord_009), total mismatches (ord_002, ord_013)
      expect(warnings.length).toBeGreaterThanOrEqual(4);
    });

    it("each warning has required fields", () => {
      const warnings = getDataQualityWarnings();
      for (const w of warnings) {
        expect(w.orderId).toBeDefined();
        expect(w.field).toBeDefined();
        expect(w.issue).toBeDefined();
        expect(["error", "warning"]).toContain(w.severity);
      }
    });
  });
});

import { describe, it, expect } from "vitest";
import {
  createOrderSchema,
  updateOrderStatusSchema,
  orderFiltersSchema,
} from "./orderValidators";

/* ---------- createOrderSchema ---------- */
describe("createOrderSchema", () => {
  const validInput = {
    customerName: "Test User",
    customerEmail: "test@example.com",
    customerPhone: "+1-555-0000",
    orderType: "delivery" as const,
    items: [{ name: "Pizza", quantity: 1, price: 15.0 }],
  };

  it("accepts a valid input", () => {
    const result = createOrderSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("defaults customerRewardPoints to 0", () => {
    const result = createOrderSchema.safeParse(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.customerRewardPoints).toBe(0);
    }
  });

  it("rejects missing customerName", () => {
    const result = createOrderSchema.safeParse({
      ...validInput,
      customerName: "",
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email", () => {
    const result = createOrderSchema.safeParse({
      ...validInput,
      customerEmail: "not-an-email",
    });
    expect(result.success).toBe(false);
  });

  it("rejects empty items array", () => {
    const result = createOrderSchema.safeParse({
      ...validInput,
      items: [],
    });
    expect(result.success).toBe(false);
  });

  it("rejects item with quantity < 1", () => {
    const result = createOrderSchema.safeParse({
      ...validInput,
      items: [{ name: "Pizza", quantity: 0, price: 10 }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative price", () => {
    const result = createOrderSchema.safeParse({
      ...validInput,
      items: [{ name: "Pizza", quantity: 1, price: -5 }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects negative reward points", () => {
    const result = createOrderSchema.safeParse({
      ...validInput,
      customerRewardPoints: -10,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid orderType", () => {
    const result = createOrderSchema.safeParse({
      ...validInput,
      orderType: "dine-in",
    });
    expect(result.success).toBe(false);
  });
});

/* ---------- updateOrderStatusSchema ---------- */
describe("updateOrderStatusSchema", () => {
  it("accepts valid statuses", () => {
    for (const status of ["pending", "preparing", "ready", "delivered"]) {
      expect(updateOrderStatusSchema.safeParse({ status }).success).toBe(true);
    }
  });

  it("rejects invalid status", () => {
    expect(
      updateOrderStatusSchema.safeParse({ status: "cancelled" }).success,
    ).toBe(false);
  });
});

/* ---------- orderFiltersSchema ---------- */
describe("orderFiltersSchema", () => {
  it("accepts empty object (all optional + defaults)", () => {
    const result = orderFiltersSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(1);
      expect(result.data.limit).toBe(20);
    }
  });

  it("coerces string numbers for page and limit", () => {
    const result = orderFiltersSchema.safeParse({ page: "3", limit: "10" });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(3);
      expect(result.data.limit).toBe(10);
    }
  });

  it("rejects limit > 100", () => {
    const result = orderFiltersSchema.safeParse({ limit: 200 });
    expect(result.success).toBe(false);
  });

  it("accepts valid filter combinations", () => {
    const result = orderFiltersSchema.safeParse({
      status: "pending",
      orderType: "pickup",
      search: "pizza",
      sortBy: "total",
      sortOrder: "asc",
    });
    expect(result.success).toBe(true);
  });
});

import { z } from "zod";
import { Request, Response, NextFunction } from "express";

const ORDER_STATUSES = ["pending", "preparing", "ready", "delivered"] as const;
const ORDER_TYPES = ["delivery", "pickup"] as const;

export const createOrderSchema = z.object({
  customerName: z
    .string()
    .min(1, "Customer name is required")
    .max(100, "Customer name must be 100 characters or less"),
  customerEmail: z.string().email("Invalid email address format"),
  customerPhone: z
    .string()
    .min(1, "Customer phone is required")
    .max(20, "Phone number must be 20 characters or less"),
  customerRewardPoints: z
    .number()
    .int()
    .min(0, "Reward points cannot be negative")
    .optional()
    .default(0),
  orderType: z.enum(ORDER_TYPES, {
    message: `Order type must be one of: ${ORDER_TYPES.join(", ")}`,
  }),
  items: z
    .array(
      z.object({
        name: z.string().min(1, "Item name is required"),
        quantity: z.number().int().min(1, "Quantity must be at least 1"),
        price: z.number().min(0, "Price cannot be negative"),
      }),
    )
    .min(1, "Order must have at least one item"),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, {
    message: `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
  }),
});

export const orderFiltersSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  orderType: z.enum(ORDER_TYPES).optional(),
  search: z.string().optional(),
  sortBy: z.enum(["createdAt", "total", "customerName"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

interface FieldError {
  field: string;
  message: string;
}

/** Extracts field-level errors from a Zod error for the API response. */
function extractFieldErrors(error: z.ZodError): FieldError[] {
  return error.issues.map((issue) => ({
    field: issue.path.join("."),
    message: issue.message,
  }));
}

/** Validates req.body against the given Zod schema; returns 400 on failure. */
export function validateBody<T>(schema: z.ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fieldErrors = extractFieldErrors(result.error);
      res.status(400).json({
        error: "Validation failed",
        message: fieldErrors.map((e) => `${e.field}: ${e.message}`).join("; "),
        details: fieldErrors,
      });
      return;
    }
    req.body = result.data;
    next();
  };
}

/** Validates & coerces query params for the orders list endpoint. */
export function validateQuery(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const result = orderFiltersSchema.safeParse(req.query);
  if (!result.success) {
    const fieldErrors = extractFieldErrors(result.error);
    res.status(400).json({
      error: "Invalid query parameters",
      message: fieldErrors.map((e) => `${e.field}: ${e.message}`).join("; "),
      details: fieldErrors,
    });
    return;
  }
  // Attach parsed/coerced query params
  (
    req as Request & { parsedQuery: z.infer<typeof orderFiltersSchema> }
  ).parsedQuery = result.data;
  next();
}

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type OrderFiltersInput = z.infer<typeof orderFiltersSchema>;

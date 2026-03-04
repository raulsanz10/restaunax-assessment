import { Router, Request, Response } from "express";
import {
  validateBody,
  validateQuery,
  createOrderSchema,
  updateOrderStatusSchema,
  OrderFiltersInput,
} from "../validators/orderValidators";
import * as orderService from "../services/orderService";
import { getIO } from "../socket";

const router = Router();

// Placed before /:id to avoid route shadowing
router.get("/analytics", (_req: Request, res: Response) => {
  const analytics = orderService.getAnalytics();
  res.json(analytics);
});

router.get("/warnings", (_req: Request, res: Response) => {
  const warnings = orderService.getDataQualityWarnings();
  res.json(warnings);
});

router.get("/", validateQuery, (req: Request, res: Response) => {
  const filters = (req as Request & { parsedQuery: OrderFiltersInput })
    .parsedQuery;
  const result = orderService.getOrders(filters);
  res.json(result);
});

router.get("/:id", (req: Request, res: Response) => {
  const order = orderService.getOrderById(req.params.id);
  if (!order) {
    res.status(404).json({
      error: "Order not found",
      message: `No order with ID '${req.params.id}'`,
    });
    return;
  }
  res.json(order);
});

router.post(
  "/",
  validateBody(createOrderSchema),
  (req: Request, res: Response) => {
    const newOrder = orderService.createOrder(req.body);

    try {
      getIO().emit("order:created", newOrder);
    } catch {
      // Socket.IO not initialized — non-critical
    }

    res.status(201).json(newOrder);
  },
);

router.patch(
  "/:id",
  validateBody(updateOrderStatusSchema),
  (req: Request, res: Response) => {
    const result = orderService.updateOrderStatus(
      req.params.id,
      req.body.status,
    );

    if ("error" in result) {
      const statusCode = result.error === "Order not found" ? 404 : 400;
      res.status(statusCode).json({ error: result.error });
      return;
    }

    try {
      getIO().emit("order:updated", result.order);
    } catch {
      // Socket.IO not initialized — non-critical
    }

    res.json(result.order);
  },
);

export default router;

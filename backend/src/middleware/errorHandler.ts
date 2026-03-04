import { Request, Response, NextFunction } from "express";

/** Global express error handler. */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error("Unhandled error:", err.message);

  if (err.name === "SyntaxError" && "body" in err) {
    res.status(400).json({
      error: "Invalid JSON",
      message: "The request body contains invalid JSON",
    });
    return;
  }

  res.status(500).json({
    error: "Internal Server Error",
    message: process.env.NODE_ENV === "production" ? undefined : err.message,
  });
}

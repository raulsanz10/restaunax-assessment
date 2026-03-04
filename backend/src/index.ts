import express from "express";
import cors from "cors";
import { createServer } from "http";
import ordersRouter from "./routes/orders";
import { errorHandler } from "./middleware/errorHandler";
import { initSocket } from "./socket";

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3000;

initSocket(httpServer);

app.use(cors());
app.use(express.json());

app.use("/api/orders", ordersRouter);

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", message: "Restaunax API is running" });
});

// Must be registered after routes
app.use(errorHandler);

// Start server (use httpServer for Socket.IO support)
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

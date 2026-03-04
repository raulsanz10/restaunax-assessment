import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, Socket } from "socket.io-client";
import { Order } from "../../../shared/types";

const SOCKET_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export interface UseSocketOptions {
  onNotification?: (message: string) => void;
}

/**
 * Connects to the Socket.IO server, invalidates React Query caches
 * on order:created / order:updated, and optionally fires a toast callback.
 */
export function useSocket(options?: UseSocketOptions) {
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);
  // Keep a stable ref so we don't re-run the effect on every render
  const notifyRef = useRef(options?.onNotification);
  notifyRef.current = options?.onNotification;

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Connected to Socket.IO server");
    });

    socket.on("order:created", (order: Order) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      queryClient.invalidateQueries({ queryKey: ["warnings"] });
      notifyRef.current?.(
        `New order #${order.id} from ${order.customerName || "unknown"}`,
      );
    });

    socket.on("order:updated", (order: Order) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      notifyRef.current?.(`Order #${order.id} → ${order.status}`);
    });

    socket.on("disconnect", () => {
      console.log("Disconnected from Socket.IO server");
    });

    return () => {
      socket.disconnect();
    };
  }, [queryClient]);

  return socketRef;
}

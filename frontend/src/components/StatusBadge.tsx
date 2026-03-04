import { Chip, ChipProps } from "@mui/material";
import { OrderStatus } from "../../../shared/types";

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; color: ChipProps["color"]; variant?: ChipProps["variant"] }
> = {
  pending: { label: "Pending", color: "warning" },
  preparing: { label: "Preparing", color: "info" },
  ready: { label: "Ready", color: "success" },
  delivered: { label: "Delivered", color: "default", variant: "outlined" },
};

interface StatusBadgeProps {
  status: OrderStatus;
  size?: "small" | "medium";
}

export default function StatusBadge({
  status,
  size = "small",
}: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <Chip
      label={config.label}
      color={config.color}
      variant={config.variant || "filled"}
      size={size}
      sx={{ fontWeight: 600, textTransform: "capitalize" }}
    />
  );
}

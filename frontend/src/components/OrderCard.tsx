import {
  Card,
  CardContent,
  CardActions,
  Typography,
  Box,
  Chip,
  Button,
  Divider,
  Tooltip,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import StorefrontIcon from "@mui/icons-material/Storefront";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useNavigate } from "react-router-dom";
import { Order, OrderStatus } from "../../../shared/types";
import StatusBadge from "./StatusBadge";
import { useUpdateOrderStatus } from "../hooks/useOrders";

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "preparing",
  preparing: "ready",
  ready: "delivered",
};

const NEXT_STATUS_LABEL: Partial<Record<OrderStatus, string>> = {
  pending: "Start Preparing",
  preparing: "Mark Ready",
  ready: "Mark Delivered",
};

interface OrderCardProps {
  order: Order;
  onStatusUpdated?: () => void;
}

export default function OrderCard({ order, onStatusUpdated }: OrderCardProps) {
  const navigate = useNavigate();
  const updateStatus = useUpdateOrderStatus();

  const handleAdvanceStatus = () => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    updateStatus.mutate(
      { id: order.id, status: next },
      { onSuccess: onStatusUpdated },
    );
  };

  const itemsSummary =
    order.items.length <= 3
      ? order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")
      : order.items
          .slice(0, 2)
          .map((i) => `${i.quantity}x ${i.name}`)
          .join(", ") + ` +${order.items.length - 2} more`;

  const timeAgo = getTimeAgo(order.createdAt);

  return (
    <Card
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        transition: "box-shadow 0.2s, transform 0.2s",
        "&:hover": {
          boxShadow: 4,
          transform: "translateY(-2px)",
        },
        cursor: "pointer",
      }}
      onClick={() => navigate(`/orders/${order.id}`)}
    >
      <CardContent sx={{ flexGrow: 1, pb: 1 }}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: 1.5,
          }}
        >
          <Typography
            variant="subtitle2"
            color="text.secondary"
            sx={{ fontFamily: "monospace" }}
          >
            #{order.id}
          </Typography>
          <StatusBadge status={order.status} />
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
          <PersonIcon fontSize="small" color="action" />
          <Typography variant="body1" fontWeight={600} noWrap>
            {order.customerName || "(No Name)"}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
          {order.orderType === "delivery" ? (
            <LocalShippingIcon fontSize="small" color="action" />
          ) : (
            <StorefrontIcon fontSize="small" color="action" />
          )}
          <Chip
            label={order.orderType}
            size="small"
            variant="outlined"
            sx={{ textTransform: "capitalize", fontSize: "0.75rem" }}
          />
        </Box>

        <Tooltip
          title={order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
        >
          <Typography
            variant="body2"
            color="text.secondary"
            noWrap
            sx={{ mb: 1 }}
          >
            {itemsSummary}
          </Typography>
        </Tooltip>

        <Divider sx={{ my: 1 }} />

        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography variant="h6" color="primary" fontWeight={700}>
            ${order.total.toFixed(2)}
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
            <AccessTimeIcon sx={{ fontSize: 14, color: "text.secondary" }} />
            <Typography variant="caption" color="text.secondary">
              {timeAgo}
            </Typography>
          </Box>
        </Box>
      </CardContent>

      {NEXT_STATUS[order.status] && (
        <CardActions sx={{ px: 2, pb: 2 }}>
          <Button
            size="small"
            variant="contained"
            fullWidth
            endIcon={<ArrowForwardIcon />}
            onClick={(e) => {
              e.stopPropagation();
              handleAdvanceStatus();
            }}
            disabled={updateStatus.isPending}
          >
            {updateStatus.isPending
              ? "Updating..."
              : NEXT_STATUS_LABEL[order.status]}
          </Button>
        </CardActions>
      )}
    </Card>
  );
}

function getTimeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

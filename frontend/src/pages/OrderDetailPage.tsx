import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Chip,
  Stepper,
  Step,
  StepLabel,
  Button,
  Skeleton,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Divider,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PersonIcon from "@mui/icons-material/Person";
import EmailIcon from "@mui/icons-material/Email";
import PhoneIcon from "@mui/icons-material/Phone";
import StarsIcon from "@mui/icons-material/Stars";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import StorefrontIcon from "@mui/icons-material/Storefront";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useOrder, useUpdateOrderStatus } from "../hooks/useOrders";
import StatusBadge from "../components/StatusBadge";
import { OrderStatus } from "../../../shared/types";

const STATUS_STEPS: OrderStatus[] = [
  "pending",
  "preparing",
  "ready",
  "delivered",
];

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  pending: "preparing",
  preparing: "ready",
  ready: "delivered",
};

const NEXT_STATUS_LABEL: Partial<Record<OrderStatus, string>> = {
  pending: "Start Preparing",
  preparing: "Mark as Ready",
  ready: "Mark as Delivered",
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: order, isLoading, isError, error } = useOrder(id || "");
  const updateStatus = useUpdateOrderStatus();

  if (isLoading) {
    return (
      <Box>
        <Skeleton variant="text" width={200} height={40} />
        <Skeleton variant="rounded" height={300} sx={{ mt: 2 }} />
      </Box>
    );
  }

  if (isError || !order) {
    return (
      <Box>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/orders")}
          sx={{ mb: 2 }}
        >
          Back to Orders
        </Button>
        <Alert severity="error">
          {error instanceof Error ? error.message : "Order not found"}
        </Alert>
      </Box>
    );
  }

  const activeStep = STATUS_STEPS.indexOf(order.status);
  const nextStatus = NEXT_STATUS[order.status];

  const handleAdvanceStatus = () => {
    if (!nextStatus) return;
    updateStatus.mutate({ id: order.id, status: nextStatus });
  };

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          mb: 3,
          flexWrap: "wrap",
        }}
      >
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate("/orders")}
          color="inherit"
        >
          Back
        </Button>
        <Typography
          variant="h4"
          fontWeight={700}
          sx={{ fontFamily: "monospace" }}
        >
          #{order.id}
        </Typography>
        <StatusBadge status={order.status} size="medium" />
        <Chip
          icon={
            order.orderType === "delivery" ? (
              <LocalShippingIcon />
            ) : (
              <StorefrontIcon />
            )
          }
          label={order.orderType}
          variant="outlined"
          sx={{ textTransform: "capitalize" }}
        />
      </Box>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="subtitle2" gutterBottom>
            Order Progress
          </Typography>
          <Stepper activeStep={activeStep} alternativeLabel sx={{ mt: 2 }}>
            {STATUS_STEPS.map((step) => (
              <Step
                key={step}
                completed={STATUS_STEPS.indexOf(step) <= activeStep}
              >
                <StepLabel sx={{ textTransform: "capitalize" }}>
                  {step}
                </StepLabel>
              </Step>
            ))}
          </Stepper>

          {nextStatus && (
            <Box sx={{ display: "flex", justifyContent: "center", mt: 3 }}>
              <Button
                variant="contained"
                endIcon={<ArrowForwardIcon />}
                onClick={handleAdvanceStatus}
                disabled={updateStatus.isPending}
                size="large"
              >
                {updateStatus.isPending
                  ? "Updating..."
                  : NEXT_STATUS_LABEL[order.status]}
              </Button>
            </Box>
          )}

          {updateStatus.isError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {updateStatus.error instanceof Error
                ? updateStatus.error.message
                : "Failed to update status"}
            </Alert>
          )}
        </CardContent>
      </Card>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Card sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                Customer Information
              </Typography>
              <Divider sx={{ mb: 2 }} />
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <PersonIcon color="action" fontSize="small" />
                  <Typography>{order.customerName || "(No Name)"}</Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <EmailIcon color="action" fontSize="small" />
                  <Typography variant="body2" sx={{ wordBreak: "break-all" }}>
                    {order.customerEmail}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <PhoneIcon color="action" fontSize="small" />
                  <Typography variant="body2">{order.customerPhone}</Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  <StarsIcon
                    fontSize="small"
                    color={order.customerRewardPoints < 0 ? "error" : "action"}
                  />
                  <Typography variant="body2">
                    {order.customerRewardPoints} reward points
                    {order.customerRewardPoints < 0 && (
                      <Chip
                        label="Invalid"
                        size="small"
                        color="error"
                        sx={{ ml: 1 }}
                      />
                    )}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" gutterBottom fontWeight={600}>
                Order Items
              </Typography>
              <Divider sx={{ mb: 1 }} />
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Item</TableCell>
                      <TableCell align="center">Qty</TableCell>
                      <TableCell align="right">Price</TableCell>
                      <TableCell align="right">Subtotal</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {order.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>{item.name}</TableCell>
                        <TableCell align="center">{item.quantity}</TableCell>
                        <TableCell align="right">
                          ${item.price.toFixed(2)}
                        </TableCell>
                        <TableCell align="right">
                          ${(item.price * item.quantity).toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                    <TableRow>
                      <TableCell
                        colSpan={3}
                        align="right"
                        sx={{ fontWeight: 700, border: 0 }}
                      >
                        Total
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontWeight: 700,
                          fontSize: "1.1rem",
                          color: "primary.main",
                          border: 0,
                        }}
                      >
                        ${order.total.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>

              {(() => {
                const calc =
                  Math.round(
                    order.items.reduce((s, i) => s + i.price * i.quantity, 0) *
                      100,
                  ) / 100;
                if (Math.abs(calc - order.total) > 0.01) {
                  return (
                    <Alert severity="warning" sx={{ mt: 2 }}>
                      Total mismatch: listed as ${order.total.toFixed(2)}, items
                      sum to ${calc.toFixed(2)}
                    </Alert>
                  );
                }
                return null;
              })()}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="subtitle2" gutterBottom fontWeight={600}>
            Order Details
          </Typography>
          <Divider sx={{ mb: 2 }} />
          <Grid container spacing={2}>
            <Grid item xs={6} sm={3}>
              <Typography variant="caption" color="text.secondary">
                Created At
              </Typography>
              <Typography variant="body2">
                {new Date(order.createdAt).toLocaleString()}
              </Typography>
            </Grid>
            {order.updatedAt && order.updatedAt !== order.createdAt && (
              <Grid item xs={6} sm={3}>
                <Typography variant="caption" color="text.secondary">
                  Last Updated
                </Typography>
                <Typography variant="body2">
                  {new Date(order.updatedAt).toLocaleString()}
                </Typography>
              </Grid>
            )}
            <Grid item xs={6} sm={3}>
              <Typography variant="caption" color="text.secondary">
                Order Type
              </Typography>
              <Typography variant="body2" sx={{ textTransform: "capitalize" }}>
                {order.orderType}
              </Typography>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Typography variant="caption" color="text.secondary">
                Items Count
              </Typography>
              <Typography variant="body2">
                {order.items.reduce((s, i) => s + i.quantity, 0)} items
              </Typography>
            </Grid>
            <Grid item xs={6} sm={3}>
              <Typography variant="caption" color="text.secondary">
                Status
              </Typography>
              <Typography variant="body2" sx={{ textTransform: "capitalize" }}>
                {order.status}
              </Typography>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
}

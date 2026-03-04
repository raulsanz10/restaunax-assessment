import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Skeleton,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
} from "@mui/material";
import PendingActionsIcon from "@mui/icons-material/PendingActions";
import OutdoorGrillIcon from "@mui/icons-material/OutdoorGrill";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { useNavigate } from "react-router-dom";
import { useAnalytics, useOrders, useWarnings } from "../hooks/useOrders";
import StatusBadge from "../components/StatusBadge";
import { OrderStatus } from "../../../shared/types";

const STATUS_ICONS: Record<OrderStatus, React.ReactElement> = {
  pending: <PendingActionsIcon />,
  preparing: <OutdoorGrillIcon />,
  ready: <CheckCircleIcon />,
  delivered: <LocalShippingIcon />,
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "#ed6c02",
  preparing: "#0288d1",
  ready: "#2e7d32",
  delivered: "#757575",
};

export default function DashboardPage() {
  const analytics = useAnalytics();
  const recentOrders = useOrders({
    limit: 5,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  const warnings = useWarnings();
  const navigate = useNavigate();

  if (analytics.isLoading) {
    return (
      <Box>
        <Typography variant="h4" fontWeight={700} gutterBottom>
          Dashboard
        </Typography>
        <Grid container spacing={3}>
          {[...Array(6)].map((_, i) => (
            <Grid item xs={12} sm={6} md={4} lg={2} key={i}>
              <Skeleton variant="rounded" height={120} />
            </Grid>
          ))}
        </Grid>
      </Box>
    );
  }

  if (analytics.isError) {
    return (
      <Alert severity="error" sx={{ mt: 2 }}>
        Failed to load dashboard data. Is the backend running?
      </Alert>
    );
  }

  const data = analytics.data!;

  const summaryCards = [
    {
      label: "Total Orders",
      value: data.totalOrders,
      icon: <ReceiptLongIcon />,
      color: "#FF6B35",
    },
    {
      label: "Pending",
      value: data.ordersByStatus.pending,
      icon: STATUS_ICONS.pending,
      color: STATUS_COLORS.pending,
    },
    {
      label: "Preparing",
      value: data.ordersByStatus.preparing,
      icon: STATUS_ICONS.preparing,
      color: STATUS_COLORS.preparing,
    },
    {
      label: "Ready",
      value: data.ordersByStatus.ready,
      icon: STATUS_ICONS.ready,
      color: STATUS_COLORS.ready,
    },
    {
      label: "Delivered",
      value: data.ordersByStatus.delivered,
      icon: STATUS_ICONS.delivered,
      color: STATUS_COLORS.delivered,
    },
    {
      label: "Revenue",
      value: `$${data.totalRevenue.toFixed(2)}`,
      icon: <AttachMoneyIcon />,
      color: "#004E89",
    },
  ];

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Dashboard
      </Typography>

      {warnings.data && warnings.data.length > 0 && (
        <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mb: 3 }}>
          <strong>{warnings.data.length} data quality issue(s) detected</strong>{" "}
          in the order dataset. Issues include invalid emails, empty names,
          negative reward points, and total mismatches.
        </Alert>
      )}

      <Grid container spacing={2} sx={{ mb: 4 }}>
        {summaryCards.map((card) => (
          <Grid item xs={6} sm={4} md={2} key={card.label}>
            <Card
              sx={{
                textAlign: "center",
                borderTop: `4px solid ${card.color}`,
                height: "100%",
              }}
            >
              <CardContent>
                <Box sx={{ color: card.color, mb: 1 }}>{card.icon}</Box>
                <Typography variant="h5" fontWeight={700}>
                  {card.value}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {card.label}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Avg Order Value
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                ${data.averageOrderValue.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Orders Last Hour
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                {data.recentOrdersCount}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Delivery Revenue
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                ${data.revenueByType.delivery.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Pickup Revenue
              </Typography>
              <Typography variant="h5" fontWeight={700}>
                ${data.revenueByType.pickup.toFixed(2)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Typography variant="h6" fontWeight={600} gutterBottom>
        Recent Orders
      </Typography>
      <TableContainer component={Paper} sx={{ mb: 4 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Order ID</TableCell>
              <TableCell>Customer</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Items</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {recentOrders.isLoading
              ? [...Array(5)].map((_, i) => (
                  <TableRow key={i}>
                    {[...Array(6)].map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : recentOrders.data?.data.map((order) => (
                  <TableRow
                    key={order.id}
                    hover
                    sx={{ cursor: "pointer" }}
                    onClick={() => navigate(`/orders/${order.id}`)}
                  >
                    <TableCell
                      sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}
                    >
                      {order.id}
                    </TableCell>
                    <TableCell>{order.customerName || "(No Name)"}</TableCell>
                    <TableCell>
                      <Chip
                        label={order.orderType}
                        size="small"
                        variant="outlined"
                        sx={{
                          textTransform: "capitalize",
                          fontSize: "0.75rem",
                        }}
                      />
                    </TableCell>
                    <TableCell>{order.items.length} item(s)</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600 }}>
                      ${order.total.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="h6" fontWeight={600} gutterBottom>
        Top Items
      </Typography>
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Item Name</TableCell>
              <TableCell align="right">Qty Sold</TableCell>
              <TableCell align="right">Revenue</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.topItems.slice(0, 5).map((item, i) => (
              <TableRow key={item.name}>
                <TableCell>{i + 1}</TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell align="right">{item.quantity}</TableCell>
                <TableCell align="right">${item.revenue.toFixed(2)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

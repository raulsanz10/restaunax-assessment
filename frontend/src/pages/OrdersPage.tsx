import { useState } from "react";
import {
  Box,
  Grid,
  Typography,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Pagination,
  Skeleton,
  Alert,
  Button,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Fab,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import { OrderStatus, OrderType, OrderFilters } from "../../../shared/types";
import { useOrders, useAnalytics } from "../hooks/useOrders";
import OrderCard from "../components/OrderCard";
import CreateOrderDialog from "../components/CreateOrderDialog";

const STATUSES: (OrderStatus | "all")[] = [
  "all",
  "pending",
  "preparing",
  "ready",
  "delivered",
];

export default function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [orderTypeFilter, setOrderTypeFilter] = useState<OrderType | "all">(
    "all",
  );
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"createdAt" | "total" | "customerName">(
    "createdAt",
  );
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const limit = 12;

  // Analytics provides the per-status counts for the filter tabs
  const analytics = useAnalytics();
  const statusCounts = analytics.data?.ordersByStatus;

  const filters: OrderFilters = {
    ...(statusFilter !== "all" && { status: statusFilter }),
    ...(orderTypeFilter !== "all" && { orderType: orderTypeFilter }),
    ...(search && { search }),
    sortBy,
    sortOrder,
    page,
    limit,
  };

  const { data, isLoading, isError, error } = useOrders(filters);

  const handleStatusChange = (
    _: React.MouseEvent<HTMLElement>,
    newValue: string | null,
  ) => {
    if (newValue) {
      setStatusFilter(newValue as OrderStatus | "all");
      setPage(1);
    }
  };

  return (
    <Box>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mb: 3,
        }}
      >
        <Typography variant="h4" fontWeight={700}>
          Orders
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setCreateDialogOpen(true)}
          sx={{ display: { xs: "none", sm: "flex" } }}
        >
          New Order
        </Button>
      </Box>

      <Box sx={{ mb: 3, display: "flex", flexDirection: "column", gap: 2 }}>
        <ToggleButtonGroup
          value={statusFilter}
          exclusive
          onChange={handleStatusChange}
          size="small"
          sx={{
            flexWrap: "wrap",
            "& .MuiToggleButton-root": { textTransform: "capitalize" },
          }}
        >
          {STATUSES.map((s) => (
            <ToggleButton key={s} value={s}>
              {s === "all" ? "All" : s}
              {statusCounts && s !== "all" && (
                <Box
                  component="span"
                  sx={{
                    ml: 1,
                    px: 0.8,
                    py: 0.1,
                    borderRadius: 10,
                    fontSize: "0.7rem",
                    fontWeight: 600,
                    bgcolor:
                      statusFilter === s
                        ? "rgba(255,255,255,0.3)"
                        : "rgba(0,0,0,0.08)",
                  }}
                >
                  {statusCounts[s as OrderStatus]}
                </Box>
              )}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>

        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
          <TextField
            placeholder="Search orders, customers, items..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            size="small"
            sx={{ flex: 1, minWidth: 250 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon color="action" />
                </InputAdornment>
              ),
            }}
          />

          <ToggleButtonGroup
            value={orderTypeFilter}
            exclusive
            onChange={(_, val) => val && (setOrderTypeFilter(val), setPage(1))}
            size="small"
          >
            <ToggleButton value="all">All Types</ToggleButton>
            <ToggleButton value="delivery">Delivery</ToggleButton>
            <ToggleButton value="pickup">Pickup</ToggleButton>
          </ToggleButtonGroup>

          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel>Sort By</InputLabel>
            <Select
              value={sortBy}
              label="Sort By"
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            >
              <MenuItem value="createdAt">Date</MenuItem>
              <MenuItem value="total">Total</MenuItem>
              <MenuItem value="customerName">Customer</MenuItem>
            </Select>
          </FormControl>

          <ToggleButtonGroup
            value={sortOrder}
            exclusive
            onChange={(_, val) => val && setSortOrder(val)}
            size="small"
          >
            <ToggleButton value="desc">Newest</ToggleButton>
            <ToggleButton value="asc">Oldest</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Box>

      {isError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error instanceof Error
            ? error.message
            : "Failed to load orders. Is the backend running?"}
        </Alert>
      )}

      {isLoading && (
        <Grid container spacing={2}>
          {[...Array(6)].map((_, i) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={i}>
              <Skeleton variant="rounded" height={220} />
            </Grid>
          ))}
        </Grid>
      )}

      {data && (
        <>
          {data.data.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 8 }}>
              <Typography variant="h6" color="text.secondary">
                No orders found
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Try adjusting your filters or search term
              </Typography>
            </Box>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Showing {data.data.length} of {data.total} orders
              </Typography>
              <Grid container spacing={2}>
                {data.data.map((order) => (
                  <Grid item xs={12} sm={6} md={4} lg={3} key={order.id}>
                    <OrderCard order={order} />
                  </Grid>
                ))}
              </Grid>

              {data.totalPages > 1 && (
                <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
                  <Pagination
                    count={data.totalPages}
                    page={page}
                    onChange={(_, p) => setPage(p)}
                    color="primary"
                    showFirstButton
                    showLastButton
                  />
                </Box>
              )}
            </>
          )}
        </>
      )}

      <Fab
        color="primary"
        aria-label="New Order"
        onClick={() => setCreateDialogOpen(true)}
        sx={{
          position: "fixed",
          bottom: 24,
          right: 24,
          display: { xs: "flex", sm: "none" },
        }}
      >
        <AddIcon />
      </Fab>

      <CreateOrderDialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
      />
    </Box>
  );
}

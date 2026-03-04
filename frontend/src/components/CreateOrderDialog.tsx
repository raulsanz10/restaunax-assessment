import { useState } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Box,
  Typography,
  IconButton,
  Divider,
  Alert,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { OrderType } from "../../../shared/types";
import { useCreateOrder } from "../hooks/useOrders";

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

interface CreateOrderDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function CreateOrderDialog({
  open,
  onClose,
}: CreateOrderDialogProps) {
  const createOrder = useCreateOrder();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderType, setOrderType] = useState<OrderType>("delivery");
  const [items, setItems] = useState<OrderItem[]>([
    { name: "", quantity: 1, price: 0 },
  ]);
  const [error, setError] = useState<string | null>(null);

  const handleAddItem = () => {
    setItems([...items, { name: "", quantity: 1, price: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (
    index: number,
    field: keyof OrderItem,
    value: string | number,
  ) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    setItems(updated);
  };

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const handleSubmit = () => {
    setError(null);

    // Basic client-side validation
    if (!customerName.trim()) {
      setError("Customer name is required");
      return;
    }
    if (!customerEmail.includes("@")) {
      setError("Valid email is required");
      return;
    }
    if (!customerPhone.trim()) {
      setError("Phone number is required");
      return;
    }
    if (items.some((i) => !i.name.trim() || i.quantity < 1 || i.price <= 0)) {
      setError("All items must have a name, quantity ≥ 1, and price > 0");
      return;
    }

    createOrder.mutate(
      {
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        items: items.map((i) => ({
          name: i.name.trim(),
          quantity: i.quantity,
          price: Number(i.price),
        })),
      },
      {
        onSuccess: () => {
          handleReset();
          onClose();
        },
        onError: (err) => {
          setError(
            err instanceof Error ? err.message : "Failed to create order",
          );
        },
      },
    );
  };

  const handleReset = () => {
    setCustomerName("");
    setCustomerEmail("");
    setCustomerPhone("");
    setOrderType("delivery");
    setItems([{ name: "", quantity: 1, price: 0 }]);
    setError(null);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>Create New Order</DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Typography variant="subtitle2" sx={{ mb: 1, mt: 1 }}>
          Customer Information
        </Typography>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, mb: 3 }}>
          <TextField
            label="Customer Name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            fullWidth
            size="small"
            required
          />
          <Box sx={{ display: "flex", gap: 2 }}>
            <TextField
              label="Email"
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              fullWidth
              size="small"
              required
            />
            <TextField
              label="Phone"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              fullWidth
              size="small"
              required
            />
          </Box>
        </Box>

        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Order Type
        </Typography>
        <ToggleButtonGroup
          value={orderType}
          exclusive
          onChange={(_, val) => val && setOrderType(val)}
          size="small"
          sx={{ mb: 3 }}
        >
          <ToggleButton value="delivery">
            <LocalShippingIcon sx={{ mr: 1 }} /> Delivery
          </ToggleButton>
          <ToggleButton value="pickup">
            <StorefrontIcon sx={{ mr: 1 }} /> Pickup
          </ToggleButton>
        </ToggleButtonGroup>

        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          Order Items
        </Typography>
        {items.map((item, index) => (
          <Box
            key={index}
            sx={{ display: "flex", gap: 1, mb: 1, alignItems: "center" }}
          >
            <TextField
              label="Item Name"
              value={item.name}
              onChange={(e) => handleItemChange(index, "name", e.target.value)}
              size="small"
              sx={{ flex: 2 }}
            />
            <TextField
              label="Qty"
              type="number"
              value={item.quantity}
              onChange={(e) =>
                handleItemChange(
                  index,
                  "quantity",
                  Math.max(1, parseInt(e.target.value) || 1),
                )
              }
              size="small"
              sx={{ width: 80 }}
              inputProps={{ min: 1 }}
            />
            <TextField
              label="Price"
              type="number"
              value={item.price || ""}
              onChange={(e) =>
                handleItemChange(
                  index,
                  "price",
                  parseFloat(e.target.value) || 0,
                )
              }
              size="small"
              sx={{ width: 100 }}
              inputProps={{ min: 0, step: 0.01 }}
            />
            <IconButton
              size="small"
              color="error"
              onClick={() => handleRemoveItem(index)}
              disabled={items.length === 1}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>
        ))}
        <Button
          startIcon={<AddIcon />}
          onClick={handleAddItem}
          size="small"
          sx={{ mt: 1 }}
        >
          Add Item
        </Button>

        <Divider sx={{ my: 2 }} />
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
          <Typography variant="h6" fontWeight={700}>
            Total: ${total.toFixed(2)}
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={createOrder.isPending}
        >
          {createOrder.isPending ? "Creating..." : "Create Order"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

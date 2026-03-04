import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Snackbar, Alert } from "@mui/material";
import { useState, useCallback } from "react";
import Layout from "./components/Layout";
import ErrorBoundary from "./components/ErrorBoundary";
import DashboardPage from "./pages/DashboardPage";
import OrdersPage from "./pages/OrdersPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import { useSocket } from "./hooks/useSocket";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
    },
  },
});

// Inner component that sits inside QueryClientProvider so we can
// use React Query hooks (needed by the Socket.IO integration).
function AppInner() {
  const [notification, setNotification] = useState<string | null>(null);
  const handleCloseNotification = useCallback(() => setNotification(null), []);
  const handleSocketNotification = useCallback(
    (message: string) => setNotification(message),
    [],
  );

  useSocket({ onNotification: handleSocketNotification });

  return (
    <>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
        </Route>
      </Routes>

      <Snackbar
        open={!!notification}
        autoHideDuration={4000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={handleCloseNotification}
          severity="info"
          variant="filled"
        >
          {notification}
        </Alert>
      </Snackbar>
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppInner />
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;

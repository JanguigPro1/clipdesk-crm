import { useState } from "react";
import { AppProvider, useApp } from "./store/AppContext";
import Login from "./pages/Login";
import Layout, { type PageKey } from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Orders from "./pages/Orders";
import Calendar from "./pages/Calendar";
import OrderDetails from "./pages/OrderDetails";
import Editors from "./pages/Editors";
import Expenses from "./pages/Expenses";
import Incomes from "./pages/Incomes";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import OrderForm from "./components/OrderForm";

function Shell() {
  const { currentUser } = useApp();
  const [page, setPage] = useState<PageKey>("dashboard");
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [openOrderId, setOpenOrderId] = useState<string | null>(null);
  const [openVideoId, setOpenVideoId] = useState<string | null>(null);
  const [openVideoInEdit, setOpenVideoInEdit] = useState(false);

  if (!currentUser) {
    return <Login />;
  }

  const navigate = (p: PageKey) => {
    setOpenOrderId(null);
    setOpenVideoId(null);
    setOpenVideoInEdit(false);
    setCreatingOrder(false);
    setPage(p);
  };

  const startNewOrder = () => {
    setPage("orders");
    setOpenOrderId(null);
    setOpenVideoId(null);
    setOpenVideoInEdit(false);
    setCreatingOrder(true);
  };

  const openOrder = (id: string) => {
    setPage("orders");
    setOpenOrderId(id);
    setOpenVideoId(null);
    setOpenVideoInEdit(false);
    setCreatingOrder(false);
  };

  const openVideo = (orderId: string, videoId: string, edit = false) => {
    setPage("orders");
    setOpenOrderId(orderId);
    setOpenVideoId(videoId);
    setOpenVideoInEdit(edit);
    setCreatingOrder(false);
  };

  return (
    <>
      <Layout
        page={page}
        onNavigate={navigate}
        onQuickAdd={startNewOrder}
        onOpenOrder={openOrder}
      >
        {page === "dashboard" && (
          <Dashboard
            onOpenOrder={openOrder}
            onNewOrder={startNewOrder}
            onSeeAll={() => navigate("orders")}
          />
        )}
        {page === "orders" && creatingOrder && (
          <OrderForm
            open
            embedded
            onClose={() => setCreatingOrder(false)}
            onSaved={() => setCreatingOrder(false)}
          />
        )}
        {page === "orders" && !openOrderId && !creatingOrder && (
          <Orders
            onOpenOrder={openOrder}
            onOpenVideo={openVideo}
            onNewOrder={startNewOrder}
          />
        )}
        {page === "orders" && openOrderId && (
          <OrderDetails
            orderId={openOrderId}
            videoId={openVideoId}
            videoEdit={openVideoInEdit}
            onBack={() => {
              setOpenOrderId(null);
              setOpenVideoId(null);
              setOpenVideoInEdit(false);
            }}
            onIdChange={(newId) => setOpenOrderId(newId)}
          />
        )}
        {page === "calendar" && currentUser.role !== "editor" && (
          <Calendar onOpenOrder={openOrder} />
        )}
        {page === "editors" && <Editors />}
        {page === "expenses" && <Expenses />}
        {page === "incomes" && <Incomes />}
        {page === "analytics" && <Analytics />}
        {page === "settings" && <Settings />}
      </Layout>
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

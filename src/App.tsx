import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { CartDrawer } from './components/CartDrawer.tsx';
import { Footer } from './components/Footer.tsx';
import { GatewayInspectorBanner } from './components/GatewayInspectorBanner.tsx';
import { Navbar } from './components/Navbar.tsx';
import { SearchModal } from './components/SearchModal.tsx';
import { SecurityGatewayModal } from './components/SecurityGatewayModal.tsx';
import { SecurityTestDrawer } from './components/SecurityTestDrawer.tsx';
import { GatewayProvider } from './context/GatewayContext.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { CraftPage } from './pages/CraftPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { OrdersPage } from './pages/OrdersPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { WishlistPage } from './pages/WishlistPage.tsx';

function ToastBanner() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 rounded-[10px] border border-[#1f1b16]/12 bg-[#1f1b16] px-4 py-2.5 text-[13px] text-[#fdfbf7] shadow-[0_10px_28px_rgba(31,27,22,0.18)]"
    >
      {toast}
    </div>
  );
}

export function AppShell() {
  return (
    <GatewayProvider>
      <div className="flex min-h-screen flex-col bg-[#f7f4ee] text-[#1f1b16]">
        <Navbar />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/:orderNumber" element={<OrderConfirmationPage />} />
            <Route path="/saved" element={<WishlistPage />} />
            <Route path="/craft" element={<CraftPage />} />
          </Routes>
        </div>
        <Footer />
        <CartDrawer />
        <SearchModal />
        <SecurityTestDrawer />
        <SecurityGatewayModal />
        <GatewayInspectorBanner />
        <ToastBanner />
      </div>
    </GatewayProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </BrowserRouter>
  );
}

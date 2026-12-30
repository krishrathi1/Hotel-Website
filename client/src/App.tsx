import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { AuthModal } from "./components/AuthModal";
import { AiAssistantWidget } from "./components/AiAssistantWidget";
import { HomePage } from "./pages/HomePage";
import { HotelsPage } from "./pages/HotelsPage";
import { HotelDetailPage } from "./pages/HotelDetailPage";
import { BookingPage } from "./pages/BookingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { WishlistPage } from "./pages/WishlistPage";
import { AdminPage } from "./pages/AdminPage";
import { AboutPage, DestinationsPage, HelpPage, OffersPage } from "./pages/InfoPages";

export default function App() {
  const [authModal, setAuthModal] = useState<{ open: boolean; tab: "login" | "register" }>({
    open: false,
    tab: "login",
  });

  const openAuth = (tab: "login" | "register") => setAuthModal({ open: true, tab });

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="min-h-screen flex flex-col bg-slate-50">
            <Navbar onOpenAuth={openAuth} />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomePage onOpenAuth={openAuth} />} />
                <Route path="/hotels" element={<HotelsPage onOpenAuth={openAuth} />} />
                <Route path="/hotels/:slug" element={<HotelDetailPage onOpenAuth={openAuth} />} />
                <Route path="/book" element={<BookingPage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/destinations" element={<DestinationsPage />} />
                <Route path="/offers" element={<OffersPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/help" element={<HelpPage />} />
              </Routes>
            </main>
            <Footer />
            <AiAssistantWidget />
            <AuthModal
              open={authModal.open}
              initialTab={authModal.tab}
              onClose={() => setAuthModal((prev) => ({ ...prev, open: false }))}
            />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

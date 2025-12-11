import { BrowserRouter, Routes, Route } from "react-router-dom";
import AuctionList from "./pages/AuctionList";
import AuctionDetail from "./pages/AuctionDetail";
import ChatPage from "./pages/ChatPage";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import SellerAuctions from "./pages/SellerAuctions";
import SellerReviews from "./pages/seller/SellerReviews";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/auction" element={<AuctionList />} />
        <Route path="/auction/:id" element={<AuctionDetail />} />
        <Route path="/seller/auctions" element={<SellerAuctions />} />
        <Route path="/seller/reviews" element={<SellerReviews />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import ConfirmModal from "./modals/ConfirmModal";
import AlertModal from "./modals/AlertModal";
import httpClient from "../api/http";

interface User {
  user_id: number;
  name: string;
  email: string;
  role: "BUYER" | "SELLER" | "ADMIN";
}

interface AuthResponse {
  success: boolean;
  user?: User;
}

interface StoreProfile {
  store_id: number;
  store_name: string;
  balance?: number;
}

interface ProfileResponse {
  success: boolean;
  data?: User & { store?: StoreProfile | null };
}

type FeatureKey = "checkout_enabled" | "chat_enabled" | "auction_enabled";
type FeatureFlag = { is_enabled: boolean; reason?: string | null; source?: string | null };
type FeatureFlagResponse = { success: boolean; data?: Record<FeatureKey, FeatureFlag> };

const SELLER_LINKS = [
  { href: "/seller/dashboard", label: "Dashboard" },
  { href: "/seller/products", label: "Produk" },
  { href: "/seller/orders", label: "Orders" },
  { href: "/seller/auctions", label: "Lelang" },
  { href: "/seller/reviews", label: "Ulasan" },
  { href: "/seller/profile", label: "Profil & Toko" },
  { href: "/chat", label: "Chat" },
];

export default function SellerNavbar() {
  const location = useLocation();
  const [, setUser] = useState<User | null>(null);
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [openMenu, setOpenMenu] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [alertState, setAlertState] = useState<{ open: boolean; title: string; message: string; type: "success" | "error" | "info" | "warning" }>({
    open: false,
    title: "",
    message: "",
    type: "info",
  });
  const [featureFlags, setFeatureFlags] = useState<Record<FeatureKey, FeatureFlag> | null>(null);

  const activePath = useMemo(() => location.pathname, [location.pathname]);

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent).detail;
      if (detail && typeof detail.balance === "number") {
        setStore((prev) => (prev ? { ...prev, balance: detail.balance } : prev));
        refreshStore();
      }
    };
    document.addEventListener("balanceUpdated", handler);
    return () => document.removeEventListener("balanceUpdated", handler);
  }, []);

  useEffect(() => {
    if (openMenu) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
    return () => document.body.classList.remove("overflow-hidden");
  }, [openMenu]);

  const checkAuth = async () => {
    try {
      const authRes = await httpClient.get("/api/auth/check");
      const authData: AuthResponse = authRes.data;
      if (authRes.status < 200 || authRes.status >= 300 || !authData.success || !authData.user || authData.user.role !== "SELLER") {
        window.location.href = "/login";
        return;
      }
      setUser(authData.user);
      try {
        const flagRes = await httpClient.get("/api/feature-flags/me");
        const flagData: FeatureFlagResponse = flagRes.data;
        if (flagData?.success && flagData.data) {
          setFeatureFlags(flagData.data);
        }
      } catch (err) {
        console.error("Failed to load feature flags", err);
      }
      await refreshStore();
    } catch (err) {
      console.error("Failed to load seller navbar:", err);
      window.location.href = "/login";
    } finally {
      setLoading(false);
    }
  };

  const refreshStore = async () => {
    try {
      const res = await httpClient.get("/api/profile");
      const data: ProfileResponse = res.data;
      if (data.success) {
        setStore(data.data?.store ?? null);
      }
    } catch (err) {
      console.error("Failed to refresh seller profile:", err);
    }
  };

  const openLogoutModal = () => {
    setConfirmLogoutOpen(true);
  };

  const closeLogoutModal = () => {
    if (logoutLoading) return;
    setConfirmLogoutOpen(false);
  };

  const showAlert = (title: string, message: string, type: "success" | "error" | "info" | "warning" = "info") => {
    setAlertState({ open: true, title, message, type });
  };

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      const res = await httpClient.get("/api/auth/logout");
      const data = res.data;
      if (data.success) {
        window.location.href = "/login";
      } else {
        showAlert("Logout Gagal", data.message || "Logout gagal. Silakan coba lagi.", "error");
      }
    } catch (err) {
      console.error("Logout failed:", err);
      showAlert("Logout Gagal", "Terjadi kesalahan. Silakan coba lagi.", "error");
    } finally {
      setLogoutLoading(false);
      setConfirmLogoutOpen(false);
    }
  };

  const formatBalance = (value?: number) => {
    if (value === undefined || value === null || Number.isNaN(value)) return "Rp 0";
    return `Rp ${value.toLocaleString("id-ID")}`;
  };

  const linkClasses = (href: string) => {
    const active =
      href === "/chat" ? activePath === href : activePath === href || activePath.startsWith(`${href}/`);
    return [
      "text-sm font-semibold transition-colors border-b-2 pb-1",
      active ? "text-indigo-600 border-indigo-600" : "text-gray-600 border-transparent hover:text-indigo-600",
      openMenu ? "block" : "md:inline-block",
    ].join(" ");
  };

  const menuClasses = openMenu
    ? "flex fixed top-[60px] right-0 h-[calc(100vh-60px)] w-64 flex-col bg-white shadow-[-2px_0_12px_rgba(0,0,0,0.12)] p-6 gap-6 border-l border-gray-200 z-[90] md:static md:h-auto md:w-auto md:bg-transparent md:shadow-none md:border-0 md:p-0"
    : "hidden md:static md:h-auto md:w-auto md:bg-transparent md:shadow-none md:border-0 md:p-0";

  const auctionEnabled = featureFlags?.auction_enabled?.is_enabled ?? true;
  const chatEnabled = featureFlags?.chat_enabled?.is_enabled ?? true;
  const filteredLinks = SELLER_LINKS.filter((link) => {
    if (link.href === "/seller/auctions") return auctionEnabled;
    if (link.href === "/chat") return chatEnabled;
    return true;
  });

  return (
    <nav className="bg-white border-b border-gray-200 h-[60px] px-4 md:px-6 sticky top-0 z-[80]">
      <div className="max-w-[1200px] mx-auto h-full flex items-center justify-between">
        <a href="/seller/dashboard" className="flex items-center gap-3 text-gray-900 no-underline">
          <img src="/image/logo.png" alt="Nimonspedia Logo" className="h-10 w-10 object-contain" />
          <div className="flex items-center gap-3 text-base font-semibold text-gray-900">
            <span className="text-gray-900">Nimonspedia</span>
            <span className="pl-3 border-l border-gray-300 text-[#2563eb]">Seller Center</span>
          </div>
        </a>

        <button
          onClick={() => setOpenMenu((prev) => !prev)}
          className="mobile-menu-btn md:hidden flex flex-col gap-[5px] p-1.5 rounded border border-transparent"
          aria-label="Toggle menu"
          aria-expanded={openMenu}>
          <span
            className={`w-6 h-[3px] rounded bg-[#2563eb] transition-transform duration-300 ${
              openMenu ? "rotate-45 translate-y-[6px]" : ""
            }`}
          />
          <span className={`w-6 h-[3px] rounded bg-[#2563eb] transition-opacity duration-300 ${openMenu ? "opacity-0" : ""}`} />
          <span
            className={`w-6 h-[3px] rounded bg-[#2563eb] transition-transform duration-300 ${
              openMenu ? "-rotate-45 -translate-y-[6px]" : ""
            }`}
          />
        </button>

        <div className={`${menuClasses} md:flex md:items-center md:gap-8`} role="navigation" aria-label="Seller navigation">
          <ul className="flex flex-col gap-4 md:flex-row md:items-center md:gap-6 list-none m-0 p-0">
            {filteredLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={linkClasses(link.href)}
                  onClick={() => {
                    setOpenMenu(false);
                  }}>
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 border-t border-gray-200 pt-4 md:border-none md:pt-0 md:flex-row md:items-center md:gap-4">
            <div className="text-sm font-semibold text-gray-700 bg-gray-100 border border-gray-200 rounded-lg px-3 py-1.5 text-center md:text-left min-w-[140px]">
              {loading ? "Memuat..." : formatBalance(store?.balance)}
            </div>
            <button
              onClick={openLogoutModal}
              className="text-sm font-semibold text-red-600 border border-red-500 rounded-lg px-3 py-1.5 hover:bg-red-50 transition-colors">
              Logout
            </button>
          </div>
        </div>
      </div>
      <ConfirmModal
        open={confirmLogoutOpen}
        title="Konfirmasi Logout"
        message="Apakah Anda yakin ingin keluar dari Seller Center?"
        confirmText="Ya, Keluar"
        cancelText="Batal"
        confirming={logoutLoading}
        onConfirm={handleLogout}
        onClose={closeLogoutModal}
      />
      <AlertModal
        open={alertState.open}
        title={alertState.title || "Notifikasi"}
        message={alertState.message}
        type={alertState.type}
        onClose={() => setAlertState((prev) => ({ ...prev, open: false }))}
      />
    </nav>
  );
}

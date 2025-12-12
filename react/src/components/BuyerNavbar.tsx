import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuctionSocket } from "../hooks/useAuctionSocket";
import httpClient from "../api/http";
import TopupModal from "./modals/TopupModal";
import ConfirmModal from "./modals/ConfirmModal";
import AlertModal from "./modals/AlertModal";

interface User {
  user_id: number;
  email: string;
  name: string;
  role: "BUYER" | "SELLER" | "ADMIN";
}

interface AuthResponse {
  success: boolean;
  user?: User;
}

interface CartResponse {
  success: boolean;
  count?: number;
}

interface ProfileResponse {
  success: boolean;
  data?: {
    balance: number;
  };
}

type FeatureKey = "checkout_enabled" | "chat_enabled" | "auction_enabled";
type FeatureFlag = { is_enabled: boolean; reason?: string | null; source?: string | null };
type FeatureFlagResponse = { success: boolean; data?: Record<FeatureKey, FeatureFlag> };

export default function BuyerNavbar() {
  const [userData, setUserData] = useState<User | null>(null);
  const [cartCount, setCartCount] = useState<number>(0);
  const [balance, setBalance] = useState<number>(0);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [isTopupOpen, setIsTopupOpen] = useState<boolean>(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [alertState, setAlertState] = useState<{ open: boolean; title: string; message: string; type: "success" | "error" | "info" | "warning" }>({
    open: false,
    title: "",
    message: "",
    type: "info",
  });
  const [featureFlags, setFeatureFlags] = useState<Record<FeatureKey, FeatureFlag> | null>(null);
  // Join a neutral socket to listen for balance updates
  const { socket } = useAuctionSocket(0, () => {});
  const fetchProfileBalance = async () => {
    try {
      const res = await httpClient.get("/api/profile");
      const data: ProfileResponse = res.data;
      if (data?.success && data?.data) {
        setBalance(data.data.balance || 0);
      }
    } catch (err) {
      console.error("Error refreshing profile balance:", err);
    }
  };

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  // Listen to global balanceUpdated events from other components
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail && typeof detail.balance === "number") {
        setBalance(detail.balance);
        // Double-check with server to avoid drift
        fetchProfileBalance();
      }
    };
    document.addEventListener("balanceUpdated", handler);
    return () => document.removeEventListener("balanceUpdated", handler);
  }, []);

  // Listen to socket event (if backend emits) for balance change
  useEffect(() => {
    if (!socket) return;
    const onBalance = (payload: any) => {
      if (payload && typeof payload.balance === "number") {
        setBalance(payload.balance);
        fetchProfileBalance();
      }
    };
    socket.on("balance_update", onBalance);
    return () => {
      socket.off("balance_update", onBalance);
    };
  }, [socket]);

  useEffect(() => {
    const handleClickOutside = () => {
      setIsProfileOpen(false);
    };

    if (isProfileOpen) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [isProfileOpen]);

  const checkAuthAndLoadData = async (): Promise<void> => {
    try {
      const authRes = await httpClient.get("/api/auth/check");
      const authData: AuthResponse = authRes.data;

      if (authRes.status < 200 || authRes.status >= 300 || !authData.success || !authData.user) {
        window.location.href = "/login";
        return;
      }

      setUserData(authData.user);

      let localFlags: Record<FeatureKey, FeatureFlag> | null = featureFlags;
      try {
        const flagRes = await httpClient.get("/api/feature-flags/me");
        const flagData: FeatureFlagResponse = flagRes.data;
        if (flagData?.success && flagData.data) {
          localFlags = flagData.data;
          setFeatureFlags(flagData.data);
        }
      } catch (err) {
        console.error("Failed to load feature flags", err);
      }

      const checkoutEnabled = localFlags?.checkout_enabled?.is_enabled ?? true;
      if (checkoutEnabled) {
        const cartRes = await httpClient.get("/api/cart/count");
        const cartData: CartResponse = cartRes.data;
        if (cartData.success) {
          setCartCount(cartData.count || 0);
        }
      } else {
        setCartCount(0);
      }

      const profileRes = await httpClient.get("/api/profile");
      const profileData: ProfileResponse = profileRes.data;
      if (profileData.success && profileData.data) {
        setBalance(profileData.data.balance || 0);
      }

      setLoading(false);
    } catch (err) {
      console.error("Error loading navbar data:", err);
      window.location.href = "/login";
    }
  };

  const handleLogout = async (): Promise<void> => {
    setLogoutLoading(true);
    try {
      const res = await httpClient.get("/api/auth/logout");
      const data = res.data as any;

      if (data.success) {
        window.location.href = "/login";
      } else {
        setAlertState({ open: true, title: "Logout Gagal", message: data.message || "Logout gagal. Silakan coba lagi.", type: "error" });
      }
    } catch (err) {
      console.error("Logout error:", err);
      setAlertState({ open: true, title: "Logout Gagal", message: "Terjadi kesalahan. Silakan coba lagi.", type: "error" });
    } finally {
      setLogoutLoading(false);
      setConfirmLogoutOpen(false);
    }
  };

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
    return () => document.body.classList.remove("overflow-hidden");
  }, [isMobileMenuOpen]);

  const toggleProfileMenu = (e: React.MouseEvent): void => {
    e.stopPropagation();
    setIsProfileOpen(!isProfileOpen);
  };

  const toggleMobileMenu = (): void => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const getInitial = (name: string): string => {
    return name ? name.charAt(0).toUpperCase() : "U";
  };

  const navActionsClass = isMobileMenuOpen
    ? "flex flex-col gap-5 items-stretch fixed top-[60px] right-0 w-[280px] h-[calc(100vh-60px)] bg-white shadow-[-2px_0_10px_rgba(0,0,0,0.1)] px-5 py-5 z-[99] overflow-y-auto md:static md:h-auto md:w-auto md:bg-transparent md:shadow-none md:flex-row md:items-center md:gap-5"
    : "hidden md:flex md:items-center md:gap-5";
  const mobileBtnClass = `flex flex-col gap-[5px] bg-transparent border-0 cursor-pointer p-[5px] z-101 md:hidden`;
  const balanceClasses = isMobileMenuOpen
    ? "w-full text-center font-semibold text-[#0f4ab8] px-4 py-4 border border-[#e5e7eb] rounded-lg bg-[#f8f9fa]"
    : "font-semibold text-[#0055d4] px-3 py-2 border border-[#0055d4] rounded-md bg-[#e6f0ff] text-sm cursor-pointer hover:bg-[#d0e4ff] transition-colors";
  const cartClasses = isMobileMenuOpen
    ? "relative w-full flex items-center justify-center gap-0 px-4 py-4 bg-[#f8f9fa] border border-[#e5e7eb] rounded-lg no-underline text-[#374151] transition-colors hover:border-[#d1d5db]"
    : "relative cursor-pointer p-2 no-underline text-inherit transition-colors hover:text-[#0055d4]";
  const cartBadgeClasses = isMobileMenuOpen
    ? "absolute top-3 right-3 bg-[#ff4d4d] text-white text-[11px] font-semibold px-1.5 py-0.5 rounded-[10px] min-w-[18px] text-center"
    : "absolute top-0 right-0 bg-[#ff4d4d] text-white text-[11px] font-semibold px-1.5 py-0.5 rounded-[10px] min-w-[18px] text-center";
  const actionBoxClasses = isMobileMenuOpen
    ? "relative w-full flex items-center justify-center gap-0 px-4 py-4 bg-[#f8f9fa] border border-[#e5e7eb] rounded-lg text-[#374151] no-underline transition-colors hover:border-[#d1d5db]"
    : "font-semibold text-base p-2 no-underline text-inherit transition-colors hover:text-[#0055d4]";
  const profileButtonClasses = isMobileMenuOpen
    ? "flex items-center gap-3 w-full justify-center bg-[#f8f9fa] border border-[#e5e7eb] px-4 py-4 rounded-lg cursor-pointer transition-all text-[#374151]"
    : "flex items-center gap-2 bg-white border border-[#ddd] px-3 py-1.5 rounded-[20px] cursor-pointer transition-all hover:border-[#0055d4]";
  const profileMenuClasses = isMobileMenuOpen
    ? "static mt-3 flex flex-col gap-2 bg-transparent border-0 shadow-none w-full"
    : "absolute top-full right-0 bg-white border border-[#ddd] rounded-lg shadow-[0_4px_12px_rgba(0,0,0,0.15)] min-w-[200px] mt-[5px] z-[1000]";
  const profileMenuItemClasses = isMobileMenuOpen
    ? "block w-full px-4 py-3 border border-[#e5e7eb] rounded-md bg-[#f8f9fa] text-left cursor-pointer text-sm transition-colors hover:border-[#d1d5db] text-[#333] no-underline"
    : "block w-full px-4 py-3 border-0 bg-transparent text-left cursor-pointer text-sm transition-colors hover:bg-[#f7f9fc] text-[#333] no-underline";
  const logoutButtonClasses = isMobileMenuOpen
    ? "block w-full px-4 py-3 border border-[#e5e7eb] rounded-md bg-[#f8f9fa] text-left cursor-pointer text-sm transition-colors hover:border-[#d1d5db] text-[#ff4d4d]"
    : "block w-full px-4 py-3 border-0 border-t border-t-[#eee] bg-transparent text-left cursor-pointer text-sm transition-colors hover:bg-[#f7f9fc] text-[#ff4d4d]";

  const checkoutEnabled = featureFlags?.checkout_enabled?.is_enabled ?? true;
  const chatEnabled = featureFlags?.chat_enabled?.is_enabled ?? true;
  const auctionEnabled = featureFlags?.auction_enabled?.is_enabled ?? true;

  if (loading) {
    return (
      <nav className="bg-white shadow-[0_1px_3px_rgba(0,0,0,0.1)] sticky top-0 z-100">
        <div className="max-w-[1200px] mx-auto px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/image/logo.png" alt="Nimonspedia Logo" className="h-9" />
            <span className="text-xl font-bold text-[#0055d4]">Nimonspedia</span>
          </div>
          <div className="text-gray-500">Loading...</div>
        </div>
      </nav>
    );
  }

  return (
    <>
      <nav className="bg-white text-[#333] shadow-[0_1px_3px_rgba(0,0,0,0.1)] sticky top-0 z-100 font-['Poppins',sans-serif]">
        <div className="max-w-[1200px] mx-auto px-5 py-3 flex items-center justify-between gap-5">
          <a href="/buyer/home" className="flex items-center gap-2 no-underline text-inherit shrink-0">
            <img src="/image/logo.png" alt="Nimonspedia Logo" className="h-9" />
            <span className="text-xl font-bold tracking-[0.3px] text-[#0055d4]">Nimonspedia</span>
          </a>

          <button
            onClick={toggleMobileMenu}
            className={mobileBtnClass}
            aria-expanded={isMobileMenuOpen}
            aria-label="Toggle menu">
            <span
              className={`w-[25px] h-[3px] bg-[#0055d4] rounded transition-all duration-300 ${
                isMobileMenuOpen ? "rotate-45 translate-x-[7px] translate-y-[7px]" : ""
              }`}
            />
            <span
              className={`w-[25px] h-[3px] bg-[#0055d4] rounded transition-all duration-300 ${isMobileMenuOpen ? "opacity-0" : ""}`}
            />
            <span
              className={`w-[25px] h-[3px] bg-[#0055d4] rounded transition-all duration-300 ${
                isMobileMenuOpen ? "-rotate-45 -translate-x-[7px] -translate-y-[7px]" : ""
              }`}
            />
          </button>

          <div className={`${navActionsClass} transition-all duration-300`}>
            <button
              type="button"
              className={balanceClasses}
              onClick={() => {
                setIsTopupOpen(true);
                setIsMobileMenuOpen(false);
              }}>
              Rp {balance.toLocaleString("id-ID")}
            </button>

            {checkoutEnabled && (
              <a
                href="/buyer/cart"
                className={cartClasses}
                aria-label="Keranjang belanja"
                onClick={() => setIsMobileMenuOpen(false)}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round">
                  <circle cx="9" cy="21" r="1" />
                  <circle cx="20" cy="21" r="1" />
                  <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                </svg>
                {cartCount > 0 && <span className={cartBadgeClasses}>{cartCount}</span>}
              </a>
            )}

            {auctionEnabled && (
              <Link to="/auction" className={actionBoxClasses} aria-label="Lelang" onClick={() => setIsMobileMenuOpen(false)}>
              <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" width="36" height="36">
                <g fill="currentColor">
                  <path d="M11.623 7.603l6.062 3.5c0.479 0.276 1.090 0.112 1.365-0.366 0.277-0.478 0.113-1.090-0.365-1.365l-6.062-3.5c-0.479-0.276-1.090-0.112-1.366 0.365s-0.112 1.089 0.366 1.366z" />
                  <path d="M17.186 11.969l-6.062-3.5-3.5 6.062 6.062 3.5 3.5-6.062z" />
                  <path d="M6.123 17.129l6.062 3.5c0.478 0.276 1.090 0.112 1.365-0.366s0.112-1.090-0.365-1.365l-6.062-3.5c-0.479-0.276-1.090-0.112-1.366 0.365-0.277 0.478-0.112 1.090 0.366 1.366z" />
                  <path d="M27.012 19.951l-11.076-5.817-1 1.732 10.576 6.683c0.717 0.414 1.635 0.169 2.049-0.549s0.168-1.635-0.549-2.049z" />
                  <path d="M16.033 25c0-0.553-0.448-1-1-1h-9c-0.553 0-1 0.447-1 1 0 0.552 0 1 0 1l-1.033-0.021 0.033 1.021h13l0.047-0.958-0.984-0.042c0 0-0.063-0.448-0.063-1z" />
                </g>
              </svg>
            </Link>
            )}

            {chatEnabled && (
              <Link to="/chat" className={actionBoxClasses} aria-label="Chat" onClick={() => setIsMobileMenuOpen(false)}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </Link>
            )}
          {/* Review link placeholder if needed, usually accessed via product details or profile */}

            <div className={`relative ${isProfileOpen ? "md:block" : "md:block"}`}>
              <button onClick={toggleProfileMenu} className={profileButtonClasses} aria-label="Menu profil">
              <div className="w-7 h-7 rounded-full bg-[#0055d4] text-white flex items-center justify-center font-semibold text-[13px]">
                {getInitial(userData?.name || "")}
              </div>
              <span className="text-sm font-medium max-w-[100px] overflow-hidden text-ellipsis whitespace-nowrap">
                {userData?.name}
              </span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
              </button>

              {isProfileOpen && (
                <div className={profileMenuClasses}>
                  <a href="/buyer/profile" className={profileMenuItemClasses} onClick={() => setIsProfileOpen(false)}>
                  Profil Saya
                </a>
                  <a href="/buyer/orders" className={profileMenuItemClasses} onClick={() => setIsProfileOpen(false)}>
                  Pesanan Saya
                </a>
                  <button onClick={() => setConfirmLogoutOpen(true)} className={logoutButtonClasses}>
                  Keluar
                </button>
                </div>
              )}
            </div>
        </div>
      </div>
    </nav>
      <TopupModal open={isTopupOpen} onClose={() => setIsTopupOpen(false)} />
      <ConfirmModal
        open={confirmLogoutOpen}
        title="Konfirmasi Logout"
        message="Apakah Anda yakin ingin keluar?"
        confirmText="Ya, Keluar"
        cancelText="Batal"
        confirming={logoutLoading}
        onConfirm={handleLogout}
        onClose={() => {
          if (!logoutLoading) setConfirmLogoutOpen(false);
        }}
      />
      <AlertModal
        open={alertState.open}
        title={alertState.title || "Notifikasi"}
        message={alertState.message}
        type={alertState.type}
        onClose={() => setAlertState((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}

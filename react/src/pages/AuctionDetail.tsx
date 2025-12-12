import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { auctionApi } from "../api/auctionApi";
import type { Auction, Bid } from "../types/auction";
import { useAuctionSocket } from "../hooks/useAuctionSocket";
import BuyerNavbar from "../components/BuyerNavbar";
import httpClient from "../api/http";
import AlertModal from "../components/modals/AlertModal";

const formatRupiahInput = (value: string) => {
  const numeric = value.replace(/[^\d]/g, "");
  if (!numeric) return "";
  return "Rp " + Number(numeric).toLocaleString("id-ID");
};

const parseRupiahInput = (value: string) => {
  return Number(value.replace(/[^\d]/g, ""));
};

const extractBidderName = (bid: any): string => {
  return bid?.bidder_name || bid?.username || bid?.buyer_name || bid?.name || "Anonim";
};

const formatDateTime = (d?: string | null) => {
  if (!d) return "-";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "-";
  return dt.toLocaleString("id-ID");
};

const formatTimeOnly = (ts?: number | null) => {
  if (!ts) return "-";
  const dt = new Date(ts);
  if (Number.isNaN(dt.getTime())) return "-";
  return dt.toLocaleTimeString("id-ID");
};

export default function AuctionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auctionId = Number(id);

  const [auction, setAuction] = useState<Auction | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [bidsMeta, setBidsMeta] = useState<{
    offset: number;
    limit: number;
    hasMore: boolean;
    loading: boolean;
  }>({
    offset: 0,
    limit: 10,
    hasMore: true,
    loading: false,
  });

  const [user, setUser] = useState<{ id: number | null; role: string | null; balance: number }>({
    id: null,
    role: null,
    balance: 0,
  });

  const [lastBidAt, setLastBidAt] = useState<number | null>(null);
  const [roundCountdown, setRoundCountdown] = useState<number | null>(null);
  const [scheduledCountdown, setScheduledCountdown] = useState<number | null>(null);

  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [alertModal, setAlertModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "info" | "warning";
  }>({ open: false, title: "", message: "", type: "info" });

  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ open: false, title: "", message: "", onConfirm: () => {} });

  const [accessDenied, setAccessDenied] = useState<{ message: string; reason?: string | null } | null>(null);

  const showModal = (title: string, message: string, type: "success" | "error" | "info" | "warning" = "info") =>
    setAlertModal({ open: true, title, message, type });
  const closeModal = () => setAlertModal((prev) => ({ ...prev, open: false }));

  const showConfirmModal = (title: string, message: string, onConfirm: () => void) =>
    setConfirmModal({ open: true, title, message, onConfirm });
  const closeConfirmModal = () => setConfirmModal((prev) => ({ ...prev, open: false }));

  // Initial load: auction + bids + profile
  useEffect(() => {
    setLoading(true);

    Promise.all([
      auctionApi.getAuctionById(auctionId),
      auctionApi.getRecentBids(auctionId, { limit: 10, offset: 0 }),
      httpClient
        .get("/api/profile")
        .then((r) => r.data)
        .catch(() => null),
    ])
      .then(([auctionRes, bidsRes, profileRes]) => {
        if (
          auctionRes?.status === 401 ||
          auctionRes?.status === 403 ||
          bidsRes?.status === 401 ||
          bidsRes?.status === 403
        ) {
          const msg =
            auctionRes?.message ||
            bidsRes?.message ||
            "Auction dinonaktifkan atau Anda tidak memiliki izin (pastikan login sebagai buyer dan feature auction_enabled aktif).";
          setAccessDenied({
            message: msg,
            reason: auctionRes?.reason ?? bidsRes?.reason ?? null,
          });
          setLoading(false);
          return;
        }

        if (!auctionRes?.success) {
          setError(auctionRes?.message || "Failed to load auction");
          setLoading(false);
          return;
        }

        const auctionData = auctionRes?.data?.auction as Auction | undefined;
        const bidsData = (auctionRes?.data?.bids || bidsRes?.data || []) as Bid[];

        if (!auctionData) {
          setError("Auction not found");
          setLoading(false);
          return;
        }

        setAuction(auctionData);
        setBids(bidsData);

        setBidsMeta((prev) => ({
          ...prev,
          offset: bidsData.length,
          hasMore: bidsData.length >= prev.limit,
        }));

        const latestBidTime = bidsData?.[0]?.bid_time ? new Date(bidsData[0].bid_time as any).getTime() : null;
        setLastBidAt(latestBidTime);

        if (profileRes?.success && profileRes?.data) {
          setUser({
            id: profileRes.data.user_id ?? null,
            role: profileRes.data.role ?? null,
            balance: profileRes.data.balance ?? 0,
          });
        }

        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load auction:", err);
        setError("Failed to load auction");
        setLoading(false);
      });
  }, [auctionId]);

  // Socket realtime
  const { socket, isConnected } = useAuctionSocket(auctionId, async (data) => {
    if (data.type === "new_bid") {
      try {
        // Ambil 1 bid terbaru biar datanya lengkap (nama/time/id konsisten)
        const freshBids = await auctionApi.getRecentBids(auctionId, { limit: 1, offset: 0 });

        if (freshBids?.success && Array.isArray(freshBids.data) && freshBids.data.length > 0) {
          const completeBid = freshBids.data[0] as Bid;

          setBids((prev) => {
            const exists = prev.some((b) => b.bid_id === completeBid.bid_id);
            if (exists) return prev.map((b) => (b.bid_id === completeBid.bid_id ? completeBid : b));
            return [completeBid, ...prev];
          });

          setAuction((prev) => (prev ? { ...prev, current_price: (completeBid as any).bid_amount } : prev));

          const bidTime = (completeBid as any).bid_time ? new Date((completeBid as any).bid_time).getTime() : Date.now();
          setLastBidAt(bidTime);
        } else {
          const normalizedBid = {
            ...(data.bid as any),
            bid_amount: data.bid?.bid_amount ?? data.bid?.amount ?? 0,
            bidder_name: extractBidderName(data.bid),
          } as Bid;

          setBids((prev) => [normalizedBid, ...prev]);
          setAuction((prev) => (prev ? { ...prev, current_price: (normalizedBid as any).bid_amount } : prev));

          const bidTime = data.bid?.bid_time ? new Date(data.bid.bid_time).getTime() : Date.now();
          setLastBidAt(bidTime);
        }
      } catch (e) {
        console.error("Failed to fetch fresh bid data:", e);

        const normalizedBid = {
          ...(data.bid as any),
          bid_amount: data.bid?.bid_amount ?? data.bid?.amount ?? 0,
          bidder_name: extractBidderName(data.bid),
        } as Bid;

        setBids((prev) => [normalizedBid, ...prev]);
        setAuction((prev) => (prev ? { ...prev, current_price: (normalizedBid as any).bid_amount } : prev));

        const bidTime = data.bid?.bid_time ? new Date(data.bid.bid_time).getTime() : Date.now();
        setLastBidAt(bidTime);
      }
    }

    if (data.type === "auction_ended") {
      setAuction((prev) =>
        prev
          ? ({
              ...prev,
              status: "ended",
              winner_id: data.winner_id,
              winner_name: data.winner_name || data.bidder_name,
            } as any)
          : prev
      );
      setRoundCountdown(0);

      if (user.id && data.winner_id === user.id) {
        showModal("Selamat!", "Anda memenangkan lelang ini! Order akan otomatis dibuat.", "success");
      }
    }

    if (data.type === "auction_activated") {
      setAuction((prev) => (prev ? ({ ...prev, status: "active" } as any) : prev));
    }

    if (data.type === "auction_cancelled") {
      setAuction((prev) =>
        prev
          ? ({
              ...prev,
              status: "cancelled",
              cancel_reason: data.reason || data.message || (prev as any).cancel_reason,
            } as any)
          : prev
      );
    }
  });

  // Derived
  const bidderCount = auction?.bidder_count ?? (auction as any)?.total_bidders ?? (auction as any)?.total_bids ?? bids.length;
  const isBuyer = user.role !== "SELLER";
  const isAuctionOwner = user.role === "SELLER" && (auction as any)?.seller_id === user.id;

  const winnerId = (auction as any)?.winner_id ?? bids?.[0]?.bidder_id ?? null;
  const winnerName = (auction as any)?.winner_name || (bids.length > 0 ? extractBidderName(bids[0]) : null);
  const hasWinner = (auction as any)?.status === "ended" && bids.length > 0;
  const isWinner = (auction as any)?.status === "ended" && user.id && winnerId && user.id === winnerId;

  const isTopBidder = bids.length > 0 && user.id && user.id === bids[0]?.bidder_id;

  const canCancelAuction =
    isAuctionOwner &&
    ((auction as any)?.status === "scheduled" || ((auction as any)?.status === "active" && bids.length === 0));

  const canStopAuction = isAuctionOwner && (auction as any)?.status === "active" && bids.length > 0;

  // Keep lastBidAt from bids when active
  useEffect(() => {
    if ((auction as any)?.status !== "active") {
      setRoundCountdown(null);
      return;
    }
    if (bids.length === 0) {
      setLastBidAt(null);
      setRoundCountdown(null);
      return;
    }
    const latest = bids[0] as any;
    if (latest?.bid_time) {
      setLastBidAt(new Date(latest.bid_time).getTime());
    }
  }, [bids, (auction as any)?.status]);

  // Active round countdown (15s since last bid) - update tiap detik
  useEffect(() => {
    if (!auction || (auction as any).status !== "active" || !lastBidAt) {
      setRoundCountdown(null);
      return;
    }

    const updateCountdown = () => {
      const elapsed = Date.now() - lastBidAt;
      const remaining = Math.max(0, Math.ceil((15000 - elapsed) / 1000));
      setRoundCountdown(remaining);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [(auction as any)?.status, lastBidAt]);

  // Scheduled countdown to start - update tiap detik
  useEffect(() => {
    if (!auction || (auction as any).status !== "scheduled") {
      setScheduledCountdown(null);
      return;
    }
    const start = (auction as any).start_time ? new Date((auction as any).start_time).getTime() : null;
    if (!start) {
      setScheduledCountdown(null);
      return;
    }

    const tick = () => {
      const diff = Math.max(0, Math.ceil((start - Date.now()) / 1000));
      setScheduledCountdown(diff);
    };

    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [(auction as any)?.status, (auction as any)?.start_time]);

  // Poll status (safety net)
  useEffect(() => {
    if (!auction || (auction as any).status !== "active") return;
    const poll = setInterval(async () => {
      try {
        const res = await auctionApi.getAuctionById(auctionId);
        const nextStatus = res?.data?.auction?.status;
        if (res?.success && nextStatus && nextStatus !== (auction as any).status) {
          setAuction((prev) => (prev ? ({ ...prev, status: nextStatus } as any) : prev));
        }
      } catch (err) {
        console.error("Failed to poll auction status:", err);
      }
    }, 5000);

    return () => clearInterval(poll);
  }, [(auction as any)?.status, auctionId]);

  const refreshProfileBalance = async () => {
    try {
      const res = await httpClient.get("/api/profile");
      const data = res.data;
      if (data?.success && data?.data) {
        const serverBalance = data.data.balance ?? 0;
        setUser((prev) => ({ ...prev, balance: serverBalance }));
        document.dispatchEvent(new CustomEvent("balanceUpdated", { detail: { balance: serverBalance } }));
      }
    } catch (err) {
      console.error("Failed to refresh profile balance:", err);
    }
  };

  // Seller actions
  const handleCancelAuction = async () => {
    closeConfirmModal();
    try {
      const res = await auctionApi.cancelAuction(auctionId);
      if (res.success) {
        showModal("Berhasil", "Lelang berhasil dibatalkan", "success");
        setAuction((prev) => (prev ? ({ ...prev, status: "cancelled" } as any) : prev));
      } else {
        showModal("Gagal", res.message || "Gagal membatalkan lelang", "error");
      }
    } catch (error) {
      console.error("Failed to cancel auction:", error);
      showModal("Gagal", "Terjadi kesalahan saat membatalkan lelang", "error");
    }
  };

  const handleStopAuction = async () => {
    closeConfirmModal();
    try {
      const res = await auctionApi.stopAuction(auctionId);
      if (res.success) {
        showModal("Berhasil", "Lelang berhasil dihentikan", "success");
        setAuction((prev) => (prev ? ({ ...prev, status: "ended" } as any) : prev));
      } else {
        showModal("Gagal", res.message || "Gagal menghentikan lelang", "error");
      }
    } catch (error) {
      console.error("Failed to stop auction:", error);
      showModal("Gagal", "Terjadi kesalahan saat menghentikan lelang", "error");
    }
  };

  // Real-time validation (buyer input)
  const bidValidation = useMemo(() => {
    if (!auction) {
      return {
        bidAmount: 0,
        minBid: 0,
        valid: false,
        reason: "Auction belum tersedia",
      };
    }

    const status = (auction as any).status;
    const bidAmount = parseRupiahInput(amount);
    const currentPrice = (auction as any).current_price ?? 0;
    const minInc = (auction as any).min_increment ?? 0;
    const minBid = currentPrice + minInc;

    if (!amount || bidAmount <= 0) {
      return { bidAmount, minBid, valid: false, reason: "Masukkan nominal bid" };
    }
    if (status !== "active") {
      return { bidAmount, minBid, valid: false, reason: "Bid hanya bisa saat lelang AKTIF" };
    }
    if (!user.id) {
      return { bidAmount, minBid, valid: false, reason: "Silakan login sebagai buyer" };
    }
    if (user.role === "SELLER") {
      return { bidAmount, minBid, valid: false, reason: "Seller tidak bisa melakukan bid" };
    }
    if (isTopBidder) {
      return { bidAmount, minBid, valid: false, reason: "Anda sudah Top Bidder, tunggu bid dari peserta lain" };
    }
    if (bidAmount < minBid) {
      return { bidAmount, minBid, valid: false, reason: `Minimum bid adalah Rp ${minBid.toLocaleString("id-ID")}` };
    }
    if (user.balance < bidAmount) {
      return {
        bidAmount,
        minBid,
        valid: false,
        reason: `Saldo tidak cukup (Saldo Rp ${user.balance.toLocaleString("id-ID")})`,
      };
    }

    return { bidAmount, minBid, valid: true, reason: "" };
  }, [amount, auction, user.id, user.role, user.balance, isTopBidder]);

  const submit = async () => {
    if (!auction) return;

    if (!bidValidation.valid) {
      showModal("Tidak bisa bid", bidValidation.reason || "Input tidak valid", "warning");
      return;
    }

    const bidAmount = bidValidation.bidAmount;

    if (socket && isConnected) {
      return new Promise<void>((resolve) => {
        const handleSuccess = async () => {
          setUser((prev) => ({ ...prev, balance: Math.max(0, (prev.balance ?? 0) - bidAmount) }));
          document.dispatchEvent(
            new CustomEvent("balanceUpdated", {
              detail: { balance: Math.max(0, (user.balance ?? 0) - bidAmount) },
            })
          );

          setAmount("");

          const fresh = await auctionApi.getRecentBids(auctionId, { limit: bidsMeta.limit, offset: 0 });
          if (fresh?.success && Array.isArray(fresh.data)) {
            setBids(fresh.data as any);
            setBidsMeta((prev) => ({
              ...prev,
              offset: (fresh.data as any).length,
              hasMore: (fresh.data as any).length >= prev.limit,
            }));
          }

          await refreshProfileBalance();

          socket.off("bid_success", handleSuccess);
          socket.off("bid_error", handleError);
          resolve();
        };

        const handleError = (payload: any) => {
          showModal("Bid gagal", payload?.message || "Failed to place bid", "error");
          socket.off("bid_success", handleSuccess);
          socket.off("bid_error", handleError);
          resolve();
        };

        socket.on("bid_success", handleSuccess);
        socket.on("bid_error", handleError);

        socket.emit("place_bid", { auction_id: auctionId, amount: bidAmount });
      });
    }

    try {
      const res = await auctionApi.placeBid(auctionId, bidAmount);
      if (res.success) {
        setAmount("");
        setAuction((prev) => (prev ? ({ ...prev, current_price: bidAmount } as any) : prev));
        setUser((prev) => ({ ...prev, balance: Math.max(0, (prev.balance ?? 0) - bidAmount) }));
        document.dispatchEvent(
          new CustomEvent("balanceUpdated", {
            detail: { balance: Math.max(0, (user.balance ?? 0) - bidAmount) },
          })
        );

        const fresh = await auctionApi.getRecentBids(auctionId, { limit: bidsMeta.limit, offset: 0 });
        if (fresh?.success && Array.isArray(fresh.data)) {
          setBids(fresh.data as any);
          setBidsMeta((prev) => ({
            ...prev,
            offset: (fresh.data as any).length,
            hasMore: (fresh.data as any).length >= prev.limit,
          }));
        }

        await refreshProfileBalance();
      } else {
        showModal("Bid gagal", res.message || "Failed to place bid", "error");
      }
    } catch (error) {
      console.error("Failed to place bid:", error);
      showModal("Bid gagal", "Failed to place bid. Please try again.", "error");
    }
  };

  const loadMore = async () => {
    if (bidsMeta.loading || !bidsMeta.hasMore) return;
    setBidsMeta((prev) => ({ ...prev, loading: true }));

    try {
      const res = await auctionApi.getRecentBids(auctionId, { limit: bidsMeta.limit, offset: bidsMeta.offset });
      if (res?.success && Array.isArray(res.data)) {
        const incoming = res.data as Bid[];

        setBids((prev) => {
          const existing = new Set(prev.map((b: any) => b.bid_id));
          const filtered = incoming.filter((b: any) => !existing.has(b.bid_id));
          return [...prev, ...filtered];
        });

        setBidsMeta((prev) => ({
          ...prev,
          offset: prev.offset + incoming.length,
          hasMore: incoming.length >= prev.limit,
          loading: false,
        }));
      } else {
        setBidsMeta((prev) => ({ ...prev, loading: false }));
      }
    } catch (e) {
      console.error("Load more bids failed:", e);
      setBidsMeta((prev) => ({ ...prev, loading: false }));
    }
  };

  if (accessDenied) {
    return (
      <>
        <BuyerNavbar />
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-6 space-y-3 text-center">
            <h2 className="text-xl font-semibold text-gray-800">Tidak Dapat Mengakses Lelang</h2>
            <p className="text-gray-600">{accessDenied.message}</p>
            {accessDenied.reason && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                Alasan: {accessDenied.reason}
              </div>
            )}
            <div className="flex gap-3 flex-wrap justify-center pt-2">
              <button
                onClick={() => (window.location.href = "/buyer/home")}
                className="px-4 py-2 bg-gradient-to-r from-[#0055d4] to-[#0066ff] text-white rounded-lg hover:brightness-110 font-semibold transition"
              >
                Kembali ke Home
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Loading auction...</p>
      </div>
    );
  }

  if (error || !auction) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="text-red-500 mb-4">{error || "Auction not found"}</p>
        <button onClick={() => navigate("/auction")} className="px-4 py-2 bg-blue-500 text-white rounded">
          Back to Auctions
        </button>
      </div>
    );
  }

  const cancelReason =
    (auction as any).cancel_reason || (auction as any).cancelled_reason || (auction as any).reason || "Lelang dibatalkan.";

  return (
    <>
      <BuyerNavbar />
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-[1200px] mx-auto p-6">
          <div className="mb-4 flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
            <span className="text-sm text-gray-600">{isConnected ? "Connected" : "Disconnected"}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="col-span-2 bg-white rounded-lg shadow p-6">
              <div className="mb-6">
                <img
                  src={(auction as any).product_image || "/placeholder.jpg"}
                  alt={(auction as any).product_name}
                  className="w-full h-72 object-cover rounded-lg mb-4"
                />

                <h1 className="text-3xl font-bold mb-2">{(auction as any).product_name}</h1>

                {(auction as any).store_id && (auction as any).store_name ? (
                  <a
                    href={`/store/${(auction as any).store_id}`}
                    className="text-blue-600 hover:text-blue-800 hover:underline mb-2 inline-block transition-colors"
                  >
                    {(auction as any).store_name}
                  </a>
                ) : (
                  <p className="text-gray-600 mb-2">{(auction as any).store_name || "Toko tidak tersedia"}</p>
                )}

                <div className="flex items-center gap-4 mb-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 rounded-full">
                    <span className="text-sm text-gray-600">Quantity:</span>
                    <span className="font-semibold text-blue-700">{(auction as any).quantity ?? 1} item</span>
                  </div>
                </div>

                {(auction as any).product_description && (
                  <div className="prose max-w-none text-gray-700">
                    <div dangerouslySetInnerHTML={{ __html: (auction as any).product_description }} />
                  </div>
                )}
              </div>

              <div className="border-t pt-6 mb-6">
                <h2 className="text-xl font-bold mb-4">Informasi Lelang</h2>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">
                      {(auction as any).status === "scheduled" ? "Starting Price" : "Current Highest Bid"}
                    </p>
                    <p className="text-2xl font-bold text-blue-600">
                      Rp {(((auction as any).current_price ?? (auction as any).starting_price ?? 0) as number).toLocaleString("id-ID")}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Minimum Increment</p>
                    <p className="text-lg font-semibold">
                      Rp {(((auction as any).min_increment ?? 0) as number).toLocaleString("id-ID")}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Total Bidders</p>
                    <p className="text-lg font-semibold">{bidderCount}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Status</p>
                    <p className="text-lg font-semibold capitalize">{(auction as any).status}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Waktu Mulai</p>
                    <p className="text-sm font-medium">{formatDateTime((auction as any).start_time)}</p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Waktu Berakhir</p>
                    <p className="text-sm font-medium">{formatDateTime((auction as any).end_time)}</p>
                  </div>
                </div>
              </div>

              {(auction as any).status === "scheduled" && (
                <div className="p-4 bg-blue-50 rounded-lg mb-6">
                  <p className="text-lg font-semibold text-gray-700">Lelang Belum Dimulai</p>
                  <p className="text-sm text-gray-600 mt-1">Mulai: {formatDateTime((auction as any).start_time)}</p>

                  <div className="mt-3 p-3 bg-white rounded-lg border">
                    <p className="text-sm text-gray-600">Countdown to start:</p>
                    <p className="text-2xl font-bold text-blue-700">
                      {scheduledCountdown === null
                        ? "Menunggu jadwal start"
                        : scheduledCountdown === 0
                        ? "Siap dimulai"
                        : `${scheduledCountdown}s`}
                    </p>
                  </div>

                  {isAuctionOwner && canCancelAuction && (
                    <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                      <p className="text-sm font-semibold text-amber-800 mb-3">Kontrol Seller</p>
                      <button
                        onClick={() =>
                          showConfirmModal(
                            "Batalkan Lelang",
                            "Apakah Anda yakin ingin membatalkan lelang ini? Lelang yang dibatalkan tidak dapat diaktifkan kembali.",
                            handleCancelAuction
                          )
                        }
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold transition"
                      >
                        Cancel Lelang
                      </button>
                    </div>
                  )}
                </div>
              )}

              {(auction as any).status === "active" && (
                <>
                  {bids.length > 0 && (
                    <div
                      className={`mb-4 p-3 border rounded-lg ${
                        user.id === bids[0]?.bidder_id ? "bg-green-50 border-green-300" : "bg-blue-50 border-blue-200"
                      }`}
                    >
                      <p className="text-sm text-gray-600">Top Bidder Saat Ini:</p>
                      <p className={`text-lg font-bold ${user.id === bids[0]?.bidder_id ? "text-green-700" : "text-blue-700"}`}>
                        {user.id === bids[0]?.bidder_id ? "#1 Anda" : extractBidderName(bids[0])}
                      </p>
                      {user.id === bids[0]?.bidder_id && (
                        <p className="text-xs text-green-600 mt-1">Anda tidak dapat bid lagi sampai ada peserta lain yang bid</p>
                      )}
                    </div>
                  )}

                  <div className="mb-6 p-4 bg-red-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Berakhir otomatis jika tidak ada bid baru dalam 15 detik</p>
                    <p className="text-2xl font-bold text-red-600">
                      {roundCountdown === null ? "Menunggu bid pertama" : `${roundCountdown}s`}
                    </p>
                    {lastBidAt && <p className="text-xs text-gray-500 mt-1">Bid terakhir: {formatTimeOnly(lastBidAt)}</p>}
                  </div>

                  {isBuyer && (
                    <>
                      <div className="flex gap-4">
                        <input
                          type="text"
                          className={`flex-1 border p-3 rounded-lg ${
                            amount && !bidValidation.valid ? "border-red-400 focus:outline-red-300" : "border-gray-300"
                          }`}
                          placeholder={`Min: Rp ${bidValidation.minBid.toLocaleString("id-ID")}`}
                          value={amount}
                          onChange={(e) => setAmount(formatRupiahInput(e.target.value))}
                        />
                        <button
                          onClick={submit}
                          disabled={!bidValidation.valid}
                          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        >
                          {isTopBidder ? "Anda Top Bidder" : "Place Bid"}
                        </button>
                      </div>

                      <div className="mt-2 text-sm">
                        <p className="text-gray-500">
                          Saldo: <span className="font-semibold">Rp {user.balance.toLocaleString("id-ID")}</span> — Min bid:{" "}
                          <span className="font-semibold">Rp {bidValidation.minBid.toLocaleString("id-ID")}</span>
                        </p>
                        {amount && !bidValidation.valid && (
                          <p className="text-red-600 mt-1 font-medium">{bidValidation.reason}</p>
                        )}
                      </div>
                    </>
                  )}

                  {isAuctionOwner && (
                    <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                      <p className="text-sm font-semibold text-amber-800 mb-3">Kontrol Seller</p>
                      <div className="flex gap-3 flex-wrap">
                        {canCancelAuction && (
                          <button
                            onClick={() =>
                              showConfirmModal(
                                "Batalkan Lelang",
                                "Apakah Anda yakin ingin membatalkan lelang ini? Lelang yang dibatalkan tidak dapat diaktifkan kembali.",
                                handleCancelAuction
                              )
                            }
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold transition"
                          >
                            Cancel Lelang
                          </button>
                        )}
                        {canStopAuction && (
                          <button
                            onClick={() =>
                              showConfirmModal(
                                "Hentikan Lelang",
                                "Apakah Anda yakin ingin menghentikan lelang ini? Pemenang akan ditentukan dari bid tertinggi saat ini.",
                                handleStopAuction
                              )
                            }
                            className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-900 font-semibold transition"
                          >
                            Hentikan Lelang
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-amber-700 mt-2">
                        * Cancel hanya bisa jika belum ada bid. Jika sudah ada bid, gunakan Hentikan Lelang.
                      </p>
                    </div>
                  )}
                </>
              )}

              {(auction as any).status === "ended" && (
                <div className="p-6 rounded-lg border-2 mb-6">
                  {hasWinner ? (
                    isWinner ? (
                      <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-yellow-400 rounded-lg p-5">
                        <p className="text-xl font-bold text-yellow-800">Selamat! Anda Memenangkan Lelang!</p>
                        <p className="text-sm text-yellow-700 mt-1">Anda adalah pemenang dari lelang ini</p>

                        <div className="bg-white rounded-lg p-4 mt-4">
                          <p className="text-gray-700 mb-2">
                            <span className="font-semibold">Harga Akhir:</span>{" "}
                            <span className="text-2xl font-bold text-green-600">
                              Rp {(((auction as any).current_price ?? 0) as number).toLocaleString("id-ID")}
                            </span>
                          </p>
                          <p className="text-gray-700">
                            <span className="font-semibold">Quantity:</span> {(auction as any).quantity ?? 1} item
                          </p>
                        </div>

                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-3">
                          <p className="text-sm text-blue-800 font-medium mb-2">Informasi Order</p>
                          <p className="text-sm text-blue-700">
                            Order akan otomatis dibuat (cek halaman <span className="font-semibold">Order</span>).
                          </p>
                        </div>

                        <button
                          onClick={() => (window.location.href = "/buyer/orders")}
                          className="mt-4 w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 font-semibold transition-all"
                        >
                          Lihat Order Saya →
                        </button>
                      </div>
                    ) : (
                      <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-5">
                        <p className="text-xl font-bold text-gray-800 mb-4">Lelang Telah Berakhir</p>
                        <div className="bg-white rounded-lg p-4">
                          <p className="text-gray-700 mb-2">
                            <span className="font-semibold">Pemenang:</span>{" "}
                            <span className="text-lg font-bold text-blue-600">{winnerName}</span>
                          </p>
                          <p className="text-gray-700">
                            <span className="font-semibold">Harga Akhir:</span>{" "}
                            <span className="text-xl font-bold text-green-600">
                              Rp {(((auction as any).current_price ?? 0) as number).toLocaleString("id-ID")}
                            </span>
                          </p>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="bg-gray-100 rounded-lg p-5">
                      <p className="text-lg font-semibold text-gray-700">Lelang Telah Berakhir</p>
                      <p className="text-gray-600 mt-2">Tidak ada pemenang (tidak ada bid yang masuk)</p>
                    </div>
                  )}
                </div>
              )}

              {(auction as any).status === "cancelled" && (
                <div className="p-5 bg-gray-50 border border-gray-200 rounded-lg mb-6">
                  <p className="text-lg font-bold text-gray-800">Lelang Dibatalkan</p>
                  <p className="text-sm text-gray-600 mt-2">Reason: {cancelReason}</p>
                </div>
              )}
            </div>

            {/* RIGHT: Bid History */}
            <div className="bg-white rounded-lg shadow p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-lg">Bid History</h3>
                <span className="text-sm text-gray-500">{bidderCount} bidders</span>
              </div>

              <div className="border rounded overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100 text-left">
                    <tr>
                      <th className="px-3 py-2">Bidder</th>
                      <th className="px-3 py-2">Amount</th>
                      <th className="px-3 py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bids.map((b: any, idx) => {
                      const isMe = user.id && b.bidder_id === user.id;
                      const displayName = isMe ? "Anda" : extractBidderName(b);
                      const amt = (b.bid_amount ?? b.amount ?? 0) as number;
                      const t = b.bid_time ? new Date(b.bid_time).toLocaleString("id-ID") : "-";

                      const rowClass = [
                        isMe ? "bg-blue-50" : "",
                        idx === 0 ? "bg-yellow-50 font-semibold" : "",
                      ]
                        .filter(Boolean)
                        .join(" ");

                      return (
                        <tr key={b.bid_id ?? `${idx}`} className={rowClass}>
                          <td className="px-3 py-2">
                            {displayName}
                            {idx === 0 && <span className="ml-1 text-xs text-yellow-600">#1</span>}
                          </td>
                          <td className="px-3 py-2 font-semibold">Rp {amt.toLocaleString("id-ID")}</td>
                          <td className="px-3 py-2 text-gray-500">{t}</td>
                        </tr>
                      );
                    })}

                    {bids.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-3 py-4 text-center text-gray-500">
                          Belum ada bid
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {bidsMeta.hasMore && (
                <button
                  onClick={loadMore}
                  disabled={bidsMeta.loading}
                  className="mt-3 w-full px-4 py-2 text-sm border rounded bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  {bidsMeta.loading ? "Loading..." : "Load More"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Confirm Modal (inline) */}
        {confirmModal.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
              <h3 className="text-lg font-bold text-gray-900">{confirmModal.title}</h3>
              <p className="text-sm text-gray-600 mt-2">{confirmModal.message}</p>
              <div className="mt-5 flex gap-3 justify-end">
                <button
                  onClick={closeConfirmModal}
                  className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 font-semibold"
                >
                  Batal
                </button>
                <button
                  onClick={confirmModal.onConfirm}
                  className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 font-semibold"
                >
                  Ya, lanjutkan
                </button>
              </div>
            </div>
          </div>
        )}

        <AlertModal open={alertModal.open} title={alertModal.title} message={alertModal.message} type={alertModal.type} onClose={closeModal} />
      </div>
    </>
  );
}

import { useEffect, useState } from "react";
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
  return (
    bid?.bidder_name || 
    bid?.username || 
    bid?.buyer_name || 
    bid?.name || 
    "Unknown Bidder"
  );
};

export default function AuctionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auctionId = Number(id);

  const [auction, setAuction] = useState<Auction | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [bidsMeta, setBidsMeta] = useState<{ offset: number; limit: number; hasMore: boolean; loading: boolean }>({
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
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [alertModal, setAlertModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "info" | "warning";
  }>({ open: false, title: "", message: "", type: "info" });
  const [accessDenied, setAccessDenied] = useState<{ message: string; reason?: string | null } | null>(null);

  const showModal = (title: string, message: string, type: "success" | "error" | "info" | "warning" = "info") =>
    setAlertModal({ open: true, title, message, type });
  const closeModal = () => setAlertModal((prev) => ({ ...prev, open: false }));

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
        if (auctionRes?.status === 401 || auctionRes?.status === 403 || bidsRes?.status === 401 || bidsRes?.status === 403) {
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

        const auctionData = auctionRes?.data?.auction;
        const bidsData = auctionRes?.data?.bids || bidsRes?.data || [];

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
        const latestBidTime = bidsData?.[0]?.bid_time ? new Date(bidsData[0].bid_time).getTime() : null;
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

  const { socket, isConnected } = useAuctionSocket(auctionId, async (data) => {
    if (data.type === "new_bid") {
      
      try {
        const freshBids = await auctionApi.getRecentBids(auctionId, { limit: 1, offset: 0 });
        
        if (freshBids?.success && Array.isArray(freshBids.data) && freshBids.data.length > 0) {
          const completeBid = freshBids.data[0];
          
          setBids((prev) => {
            const exists = prev.some(b => b.bid_id === completeBid.bid_id);
            if (exists) {
              return prev.map(b => b.bid_id === completeBid.bid_id ? completeBid : b);
            }
            return [completeBid, ...prev];
          });
          
          setAuction((prev) => (prev ? { ...prev, current_price: completeBid.bid_amount } : prev));
          const bidTime = completeBid.bid_time ? new Date(completeBid.bid_time).getTime() : Date.now();
          setLastBidAt(bidTime);
        } else {
          const normalizedBid = {
            ...data.bid,
            bid_amount: data.bid?.bid_amount ?? data.bid?.amount ?? 0,
            bidder_name: extractBidderName(data.bid),
          };
          
          console.log("Using WebSocket data (API fetch failed):", normalizedBid);
          
          setBids((prev) => [normalizedBid, ...prev]);
          setAuction((prev) => (prev ? { ...prev, current_price: normalizedBid.bid_amount } : prev));
          const bidTime = data.bid?.bid_time ? new Date(data.bid.bid_time).getTime() : Date.now();
          setLastBidAt(bidTime);
        }
      } catch (error) {
        console.error("Failed to fetch fresh bid data:", error);
        
        const normalizedBid = {
          ...data.bid,
          bid_amount: data.bid?.bid_amount ?? data.bid?.amount ?? 0,
          bidder_name: extractBidderName(data.bid),
        };
        
        setBids((prev) => [normalizedBid, ...prev]);
        setAuction((prev) => (prev ? { ...prev, current_price: normalizedBid.bid_amount } : prev));
        const bidTime = data.bid?.bid_time ? new Date(data.bid.bid_time).getTime() : Date.now();
        setLastBidAt(bidTime);
      }
    }

    if (data.type === "auction_ended") {
      setAuction((prev) => 
        prev ? { 
          ...prev, 
          status: "ended",
          winner_id: data.winner_id,
          winner_name: data.winner_name || data.bidder_name // FIXED: Add fallback
        } : prev
      );
      setRoundCountdown(0);
      
      if (user.id && data.winner_id === user.id) {
        showModal("Selamat!", "Anda memenangkan lelang ini! Order akan otomatis dibuat.", "success");
      }
    }

    if (data.type === "auction_activated") {
      setAuction((prev) => (prev ? { ...prev, status: "active" } : prev));
    }
  });

  const bidderCount = auction?.bidder_count ?? auction?.total_bids ?? bids.length;

  useEffect(() => {
    if (auction?.status !== "active") {
      setRoundCountdown(null);
      return;
    }
    if (bids.length === 0) {
      setLastBidAt(null);
      setRoundCountdown(null);
      return;
    }
    const latest = bids[0];
    if (latest?.bid_time) {
      setLastBidAt(new Date(latest.bid_time).getTime());
    }
  }, [bids, auction?.status]);

  useEffect(() => {
    if (!auction || auction.status !== "active" || !lastBidAt) {
      setRoundCountdown(null);
      return;
    }

    const updateCountdown = () => {
      const elapsed = Date.now() - lastBidAt;
      const remaining = Math.max(0, Math.ceil((15000 - elapsed) / 1000));
      setRoundCountdown(remaining);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 300);
    return () => clearInterval(timer);
  }, [auction?.status, lastBidAt]);

  useEffect(() => {
    if (!auction || auction.status !== "active") return;
    const poll = setInterval(async () => {
      try {
        const res = await auctionApi.getAuctionById(auctionId);
        const nextStatus = res?.data?.auction?.status;
        if (res?.success && nextStatus && nextStatus !== auction.status) {
          setAuction((prev) => (prev ? { ...prev, status: nextStatus } : prev));
        }
      } catch (err) {
        console.error("Failed to poll auction status:", err);
      }
    }, 5000);

    return () => clearInterval(poll);
  }, [auction?.status, auctionId]);

  const refreshProfileBalance = async () => {
    try {
      const res = await httpClient.get("/api/profile");
      const data = res.data;
      if (data?.success && data?.data) {
        const serverBalance = data.data.balance ?? 0;
        setUser((prev) => ({ ...prev, balance: serverBalance }));
        document.dispatchEvent(
          new CustomEvent("balanceUpdated", {
            detail: { balance: serverBalance },
          })
        );
      }
    } catch (err) {
      console.error("Failed to refresh profile balance:", err);
    }
  };

  const submit = async () => {
    if (!amount || !auction) return;
    if (!user.id) {
      showModal("Perlu login", "Silakan login sebagai buyer untuk melakukan bid.", "warning");
      return;
    }
    if (user.role === "SELLER") {
      showModal("Akses ditolak", "Seller tidak dapat melakukan bid.", "warning");
      return;
    }
    if (auction.status !== "active") {
      showModal("Lelang tidak aktif", "Bid hanya bisa saat lelang aktif.", "warning");
      return;
    }

    const isTopBidder = bids.length > 0 && user.id === bids[0]?.bidder_id;
    if (isTopBidder) {
      showModal("Anda sudah Top Bidder", "Anda saat ini adalah penawar tertinggi. Tunggu peserta lain untuk melakukan bid.", "warning");
      return;
    }

    const bidAmount = parseRupiahInput(amount);
    const minBid = (auction.current_price ?? 0) + (auction.min_increment ?? 0);

    if (bidAmount < minBid) {
      showModal("Bid terlalu kecil", `Minimum bid adalah Rp ${minBid.toLocaleString()}`, "error");
      return;
    }

    if (user.balance < bidAmount) {
      showModal("Saldo tidak cukup", `Saldo Anda Rp ${user.balance.toLocaleString()} lebih kecil dari bid Rp ${bidAmount.toLocaleString()}`, "error");
      return;
    }

    if (socket && isConnected) {
      return new Promise<void>((resolve) => {
        const handleSuccess = async () => {
          setUser((prev) => ({
            ...prev,
            balance: Math.max(0, (prev.balance ?? 0) - bidAmount),
          }));
          document.dispatchEvent(
            new CustomEvent("balanceUpdated", {
              detail: { balance: Math.max(0, (user.balance ?? 0) - bidAmount) },
            })
          );
          setAmount("");
          const fresh = await auctionApi.getRecentBids(auctionId, { limit: bidsMeta.limit, offset: 0 });
          if (fresh?.success && Array.isArray(fresh.data)) {
            setBids(fresh.data);
            setBidsMeta((prev) => ({
              ...prev,
              offset: fresh.data.length,
              hasMore: fresh.data.length >= prev.limit,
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
        setAuction((prev) => (prev ? { ...prev, current_price: bidAmount } : prev));
        setUser((prev) => ({
          ...prev,
          balance: Math.max(0, (prev.balance ?? 0) - bidAmount),
        }));
        document.dispatchEvent(
          new CustomEvent("balanceUpdated", {
            detail: { balance: Math.max(0, (user.balance ?? 0) - bidAmount) },
          })
        );

        const fresh = await auctionApi.getRecentBids(auctionId, { limit: bidsMeta.limit, offset: 0 });
        if (fresh?.success && Array.isArray(fresh.data)) {
          setBids(fresh.data);
          setBidsMeta((prev) => ({
            ...prev,
            offset: fresh.data.length,
            hasMore: fresh.data.length >= prev.limit,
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
                className="px-4 py-2 bg-gradient-to-r from-[#0055d4] to-[#0066ff] text-white rounded-lg hover:brightness-110 font-semibold transition">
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

  const isTopBidder = bids.length > 0 && user.id === bids[0]?.bidder_id;
  const isWinner = auction.status === "ended" && bids.length > 0 && user.id === bids[0]?.bidder_id;
  const winnerName = auction.winner_name || (bids.length > 0 ? extractBidderName(bids[0]) : null);
  const hasWinner = auction.status === "ended" && bids.length > 0;
  
  console.log("🏆 Winner check:", { 
    userId: user.id, 
    winnerId: auction.winner_id, 
    firstBidderId: bids[0]?.bidder_id,
    winnerName,
    isWinner,
    hasWinner,
    auctionStatus: auction.status
  });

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
              <img
                src={auction.product_image || "/placeholder.jpg"}
                alt={auction.product_name}
                className="w-full h-72 object-cover rounded-lg mb-4"
              />

              <h1 className="text-3xl font-bold mb-2">{auction.product_name}</h1>
              {auction.store_id && auction.store_name ? (
                <a
                  href={`/store/${auction.store_id}`}
                  className="text-blue-600 hover:text-blue-800 hover:underline mb-4 inline-block transition-colors">
                  {auction.store_name}
                </a>
              ) : (
                <p className="text-gray-600 mb-4">{auction.store_name || "Toko tidak tersedia"}</p>
              )}
              {auction.product_description && (
                <div className="prose max-w-none text-gray-700 mb-4">
                  <div dangerouslySetInnerHTML={{ __html: auction.product_description }} />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-500">{auction.status === "scheduled" ? "Starting Price" : "Current Price"}</p>
                  <p className="text-2xl font-bold text-blue-600">Rp {(auction.current_price ?? 0).toLocaleString()}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Minimum Increment</p>
                  <p className="text-lg font-semibold">Rp {(auction.min_increment ?? 0).toLocaleString()}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Total Bidders</p>
                  <p className="text-lg font-semibold">{bidderCount}</p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Status</p>
                  <p className="text-lg font-semibold capitalize">{auction.status}</p>
                </div>
              </div>

              {auction.status === "active" && bids.length > 0 && (
                <div className={`mb-4 p-3 border rounded-lg ${user.id === bids[0]?.bidder_id ? 'bg-green-50 border-green-300' : 'bg-blue-50 border-blue-200'}`}>
                  <p className="text-sm text-gray-600">Top Bidder Saat Ini:</p>
                  <p className={`text-lg font-bold ${user.id === bids[0]?.bidder_id ? 'text-green-700' : 'text-blue-700'}`}>
                    {user.id === bids[0]?.bidder_id ? "#1 Anda" : extractBidderName(bids[0])}
                  </p>
                  {user.id === bids[0]?.bidder_id && (
                    <p className="text-xs text-green-600 mt-1">Anda tidak dapat bid lagi sampai ada peserta lain yang bid</p>
                  )}
                </div>
              )}

              {auction.status === "active" && (
                <>
                  <div className="mb-6 p-4 bg-red-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Berakhir otomatis jika tidak ada bid baru dalam 15 detik</p>
                    <p className="text-2xl font-bold text-red-600">
                      {roundCountdown === null ? "Menunggu bid pertama" : `${roundCountdown}s`}
                    </p>
                    {lastBidAt && (
                      <p className="text-xs text-gray-500 mt-1">Bid terakhir: {new Date(lastBidAt).toLocaleTimeString()}</p>
                    )}
                  </div>

                  <div className="flex gap-4">
                    <input
                      type="text"
                      className="flex-1 border border-gray-300 p-3 rounded-lg"
                      placeholder={`Min: Rp ${((auction.current_price ?? 0) + (auction.min_increment ?? 0)).toLocaleString()}`}
                      value={amount}
                      onChange={(e) => {
                        const formatted = formatRupiahInput(e.target.value);
                        setAmount(formatted);
                      }}
                    />
                    <button
                      onClick={submit}
                      disabled={!amount || auction.status !== "active" || user.role === "SELLER" || isTopBidder}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold">
                      {isTopBidder ? "Anda Top Bidder" : "Place Bid"}
                    </button>
                  </div>

                  <p className="text-sm text-gray-500 mt-2">
                    Saldo: Rp {user.balance.toLocaleString()} — Min bid: Rp{" "}
                    {((auction.current_price ?? 0) + (auction.min_increment ?? 0)).toLocaleString()}
                  </p>
                </>
              )}

              {auction.status === "scheduled" && (
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-lg font-semibold text-gray-700">Lelang Belum Dimulai</p>
                  <p className="text-sm text-gray-600 mt-1">Mulai: {new Date(auction.start_time).toLocaleString()}</p>
                </div>
              )}

              {auction.status === "ended" && (
                <div className="p-6 rounded-lg border-2">
                  {hasWinner ? (
                    isWinner ? (
                      <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border-2 border-yellow-400 rounded-lg p-5">
                        <div className="flex items-center gap-3 mb-3">
                          <div>
                            <p className="text-xl font-bold text-yellow-800">Selamat! Anda Memenangkan Lelang!</p>
                            <p className="text-sm text-yellow-700">Anda adalah pemenang dari lelang ini</p>
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-4 mb-3">
                          <p className="text-gray-700 mb-2">
                            <span className="font-semibold">Harga Akhir:</span>{" "}
                            <span className="text-2xl font-bold text-green-600">Rp {(auction.current_price ?? 0).toLocaleString()}</span>
                          </p>
                          <p className="text-gray-700">
                            <span className="font-semibold">Quantity:</span> {auction.quantity ?? 1} item
                          </p>
                        </div>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <p className="text-sm text-blue-800 font-medium mb-2">Informasi Order</p>
                          <p className="text-sm text-blue-700">
                            Order telah otomatis dibuat dengan status <span className="font-semibold">"Approved"</span>.
                          </p>
                          <p className="text-sm text-blue-700 mt-1">
                            Silakan cek halaman <span className="font-semibold">Order</span> untuk melihat detail dan status pengiriman.
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            // Force full page reload to ensure fresh data
                            window.location.href = "/buyer/orders";
                          }}
                          className="mt-4 w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 font-semibold transition-all">
                          Lihat Order Saya →
                        </button>
                      </div>
                    ) : (
                      <div className="bg-gray-50 border-2 border-gray-300 rounded-lg p-5">
                        <p className="text-xl font-bold text-gray-800 mb-4">Lelang Telah Berakhir</p>
                        <div className="bg-white rounded-lg p-4">
                          <p className="text-gray-700 mb-2">
                            <span className="font-semibold">Pemenang:</span>{" "}
                            <span className="text-lg font-bold text-blue-600">
                              {winnerName}
                            </span>
                          </p>
                          <p className="text-gray-700">
                            <span className="font-semibold">Harga Akhir:</span>{" "}
                            <span className="text-xl font-bold text-green-600">Rp {(auction.current_price ?? 0).toLocaleString()}</span>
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
            </div>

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
                    {bids.map((b, idx) => {
                      const isMe = user.id && b.bidder_id === user.id;
                      const displayName = isMe ? "Anda" : extractBidderName(b);
                      return (
                        <tr key={b.bid_id} className={`${isMe ? "bg-blue-50" : ""} ${idx === 0 ? "bg-yellow-50 font-semibold" : ""}`}>
                          <td className="px-3 py-2">
                            {displayName}
                            {idx === 0 && <span className="ml-1 text-xs text-yellow-600">#1</span>}
                          </td>
                          <td className="px-3 py-2 font-semibold">Rp {(b.bid_amount ?? b.amount ?? 0).toLocaleString()}</td>
                          <td className="px-3 py-2 text-gray-500">{new Date(b.bid_time).toLocaleString()}</td>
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
                  onClick={async () => {
                    setBidsMeta((prev) => ({ ...prev, loading: true }));
                    const res = await auctionApi.getRecentBids(auctionId, {
                      limit: bidsMeta.limit,
                      offset: bidsMeta.offset,
                    });
                    if (res?.success && Array.isArray(res.data)) {
                      setBids((prev) => [...prev, ...res.data]);
                      setBidsMeta((prev) => ({
                        ...prev,
                        offset: prev.offset + res.data.length,
                        hasMore: res.data.length >= prev.limit,
                        loading: false,
                      }));
                    } else {
                      setBidsMeta((prev) => ({ ...prev, loading: false }));
                    }
                  }}
                  disabled={bidsMeta.loading}
                  className="mt-3 px-4 py-2 text-sm border rounded bg-white hover:bg-gray-50 disabled:opacity-50">
                  {bidsMeta.loading ? "Loading..." : "Load More"}
                </button>
              )}
            </div>
          </div>
        </div>

        <AlertModal
          open={alertModal.open}
          title={alertModal.title}
          message={alertModal.message}
          type={alertModal.type}
          onClose={closeModal}
        />
      </div>
    </>
  );
}
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { auctionApi } from "../api/auctionApi";
import type { Auction, Bid } from "../types/auction";
import { useAuctionSocket } from "../hooks/useAuctionSocket";
import BuyerNavbar from "../components/BuyerNavbar";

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
  const [modal, setModal] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({ open: false, title: "", message: "" });
  const [accessDenied, setAccessDenied] = useState<{ message: string; reason?: string | null } | null>(null);

  const showModal = (title: string, message: string) => setModal({ open: true, title, message });
  const closeModal = () => setModal((prev) => ({ ...prev, open: false }));

  useEffect(() => {
    setLoading(true);

    Promise.all([
      auctionApi.getAuctionById(auctionId),
      auctionApi.getRecentBids(auctionId, { limit: 10, offset: 0 }),
      fetch("/api/profile", { credentials: "include" })
        .then((r) => r.json())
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

        // FIXED: Backend returns { success, data: { auction, bids } }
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

  const { socket, isConnected } = useAuctionSocket(auctionId, (data) => {
    if (data.type === "new_bid") {
      const normalizedBid = {
        ...data.bid,
        bid_amount: data.bid?.bid_amount ?? data.bid?.amount ?? 0,
        bidder_name: data.bid?.bidder_name ?? data.bid?.bidder_name ?? "—",
      };
      setBids((prev) => [normalizedBid, ...prev]);
      setAuction((prev) => (prev ? { ...prev, current_price: normalizedBid.bid_amount } : prev));
      const bidTime = data.bid?.bid_time ? new Date(data.bid.bid_time).getTime() : Date.now();
      setLastBidAt(bidTime);
    }

    if (data.type === "auction_ended") {
      setAuction((prev) => (prev ? { ...prev, status: "ended" } : prev));
      setRoundCountdown(0);
    }
  });

  const bidderCount = auction?.bidder_count ?? auction?.total_bids ?? bids.length;

  // Keep last bid time in sync whenever bid list changes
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

  // Countdown for 15s no-new-bid condition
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

  // Poll auction status to reflect seller stop/other changes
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
      const res = await fetch("/api/profile", { credentials: "include" });
      const data = await res.json();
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
      showModal("Perlu login", "Silakan login sebagai buyer untuk melakukan bid.");
      return;
    }
    if (user.role === "SELLER") {
      showModal("Akses ditolak", "Seller tidak dapat melakukan bid.");
      return;
    }
    if (auction.status !== "active") {
      showModal("Lelang tidak aktif", "Bid hanya bisa saat lelang aktif.");
      return;
    }

    const bidAmount = Number(amount);
    const minBid = (auction.current_price ?? 0) + (auction.min_increment ?? 0);

    if (bidAmount < minBid) {
      showModal("Bid terlalu kecil", `Minimum bid adalah Rp ${minBid.toLocaleString()}`);
      return;
    }

    if (user.balance < bidAmount) {
      showModal(
        "Saldo tidak cukup",
        `Saldo Anda Rp ${user.balance.toLocaleString()} lebih kecil dari bid Rp ${bidAmount.toLocaleString()}`
      );
      return;
    }

    // Prefer real-time via socket if available
    if (socket && isConnected) {
      return new Promise<void>((resolve) => {
        const handleSuccess = async () => {
          // Kurangi saldo lokal supaya tampilan saldo sinkron segera
          setUser((prev) => ({
            ...prev,
            balance: Math.max(0, (prev.balance ?? 0) - bidAmount),
          }));
          // Beri tahu navbar untuk update saldo
          document.dispatchEvent(
            new CustomEvent("balanceUpdated", {
              detail: { balance: Math.max(0, (user.balance ?? 0) - bidAmount) },
            })
          );
          setAmount("");
          // Refresh recent bids to include bidder names/order
          const fresh = await auctionApi.getRecentBids(auctionId, { limit: bidsMeta.limit, offset: 0 });
          if (fresh?.success && Array.isArray(fresh.data)) {
            setBids(fresh.data);
            setBidsMeta((prev) => ({
              ...prev,
              offset: fresh.data.length,
              hasMore: fresh.data.length >= prev.limit,
            }));
          }
          // Sync with server balance to ensure persisted value
          await refreshProfileBalance();
          socket.off("bid_success", handleSuccess);
          socket.off("bid_error", handleError);
          resolve();
        };

        const handleError = (payload: any) => {
          showModal("Bid gagal", payload?.message || "Failed to place bid");
          socket.off("bid_success", handleSuccess);
          socket.off("bid_error", handleError);
          resolve();
        };

        socket.on("bid_success", handleSuccess);
        socket.on("bid_error", handleError);

        socket.emit("place_bid", { auction_id: auctionId, amount: bidAmount });
      });
    }

    // Fallback to REST if socket not connected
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

        // Refresh recent bids to include latest + bidder name
        const fresh = await auctionApi.getRecentBids(auctionId, { limit: bidsMeta.limit, offset: 0 });
        if (fresh?.success && Array.isArray(fresh.data)) {
          setBids(fresh.data);
          setBidsMeta((prev) => ({
            ...prev,
            offset: fresh.data.length,
            hasMore: fresh.data.length >= prev.limit,
          }));
        }

        // Sync with server balance to ensure persisted value
        await refreshProfileBalance();
      } else {
        showModal("Bid gagal", res.message || "Failed to place bid");
      }
    } catch (error) {
      console.error("Failed to place bid:", error);
      showModal("Bid gagal", "Failed to place bid. Please try again.");
    }
  };

  if (accessDenied) {
    return (
      <>
        <BuyerNavbar />
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-4 px-4">
          <p className="text-red-500 text-lg font-semibold">Tidak dapat mengakses auction ini</p>
          <p className="text-gray-600 text-center max-w-md">{accessDenied.message}</p>
          {accessDenied.reason && <p className="text-gray-500 text-center max-w-md text-sm">Alasan: {accessDenied.reason}</p>}
          <div className="flex gap-3 flex-wrap justify-center">
            <button
              onClick={() => (window.location.href = "/buyer/home")}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
              Kembali ke Home
            </button>
            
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

  return (
    <>
      <BuyerNavbar />
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-[1200px] mx-auto p-6">
          {/* Connection Status */}
          <div className="mb-4 flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
            <span className="text-sm text-gray-600">{isConnected ? "Connected" : "Disconnected"}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left: Auction Info */}
            <div className="col-span-2 bg-white rounded-lg shadow p-6">
              <img
                src={auction.product_image || "/placeholder.jpg"}
                alt={auction.product_name}
                className="w-full h-72 object-cover rounded-lg mb-4"
              />

              <h1 className="text-3xl font-bold mb-2">{auction.product_name}</h1>
              <p className="text-gray-600 mb-4">{auction.store_name}</p>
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

              {/* Active Auction */}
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
                      type="number"
                      className="flex-1 border border-gray-300 p-3 rounded-lg"
                      placeholder={`Min: Rp ${((auction.current_price ?? 0) + (auction.min_increment ?? 0)).toLocaleString()}`}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                    <button
                      onClick={submit}
                      disabled={!amount || auction.status !== "active" || user.role === "SELLER"}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold">
                      Place Bid
                    </button>
                  </div>

                  <p className="text-sm text-gray-500 mt-2">
                    Saldo: Rp {user.balance.toLocaleString()} — Min bid: Rp{" "}
                    {((auction.current_price ?? 0) + (auction.min_increment ?? 0)).toLocaleString()}
                  </p>
                </>
              )}

              {/* Ended Auction */}
              {auction.status === "ended" && (
                <div className="p-4 bg-gray-100 rounded-lg">
                  <p className="text-lg font-semibold text-gray-700">Auction Ended</p>
                </div>
              )}
            </div>

            {/* Right: Bid History */}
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
                    {bids.map((b) => {
                      const isMe = user.id && b.bidder_id === user.id;
                      return (
                        <tr key={b.bid_id} className={isMe ? "bg-blue-50" : ""}>
                          <td className="px-3 py-2">{isMe ? "Anda" : b.bidder_name ?? "Unknown"}</td>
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

        {modal.open && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
              <h3 className="text-lg font-semibold mb-2">{modal.title}</h3>
              <p className="text-gray-700 mb-6">{modal.message}</p>
              <div className="flex justify-end">
                <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700" onClick={closeModal}>
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

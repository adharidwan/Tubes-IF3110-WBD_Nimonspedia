import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { auctionApi } from "../api/auctionApi";
import type { Auction, Bid } from "../types/auction";
import { useAuctionSocket } from "../hooks/useAuctionSocket";
import { useCountdown } from "../hooks/useCountdown";
import BidList from "../components/BidList";
import BuyerNavbar from "../components/BuyerNavbar";

export default function AuctionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const auctionId = Number(id);

  const [auction, setAuction] = useState<Auction | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [amount, setAmount] = useState("");
  const [displayAmount, setDisplayAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);

    Promise.all([
      auctionApi.getAuctionById(auctionId),
      auctionApi.getRecentBids(auctionId),
    ])
      .then(([auctionRes, bidsRes]) => {
        const auctionData = auctionRes?.data?.auction;
        const bidsData = auctionRes?.data?.bids || bidsRes?.data || [];

        if (!auctionData) {
          setError("Auction not found");
          setLoading(false);
          return;
        }

        setAuction(auctionData);
        setBids(bidsData);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load auction:", err);
        setError("Failed to load auction");
        setLoading(false);
      });
  }, [auctionId]);

  const { isConnected } = useAuctionSocket(auctionId, (data) => {
    if (data.type === "new_bid") {
      setBids((prev) => [data.bid, ...prev]);
      setAuction((prev) =>
        prev ? { ...prev, current_price: data.bid.bid_amount } : prev
      );
    }

    if (data.type === "auction_ended") {
      setAuction((prev) =>
        prev ? { ...prev, status: "ended" } : prev
      );
    }
  });

  const timeLeft = useCountdown(auction?.end_time || "");

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
  
    if (value.startsWith("Rp ")) {
      value = value.substring(3);
    }
  
    value = value.replace(/\D/g, "");
    setAmount(value);
  
    if (value) {
      const formatted = "Rp " + Number(value).toLocaleString("id-ID");
      setDisplayAmount(formatted);
    } else {
      setDisplayAmount("");
    }
  };

  const submit = async () => {
    if (!amount || !auction) return;

    const bidAmount = Number(amount);
    const minBid =
      (auction.current_price ?? 0) + (auction.min_increment ?? 0);

    if (bidAmount < minBid) {
      alert(`Minimum bid is Rp ${minBid.toLocaleString()}`);
      return;
    }

    try {
      const res = await auctionApi.placeBid(auctionId, bidAmount);

      if (res.success) {
        setAmount("");
        setDisplayAmount("");
        console.log("Bid placed successfully");
      } else {
        alert(res.message || "Failed to place bid");
      }
    } catch (error) {
      console.error("Failed to place bid:", error);
      alert("Failed to place bid. Please try again.");
    }
  };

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
        <button
          onClick={() => navigate("/auction")}
          className="px-4 py-2 bg-blue-500 text-white rounded"
        >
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
          
          <div className="mb-4 flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-full ${
                isConnected ? "bg-green-500" : "bg-red-500"
              }`}
            />
            <span className="text-sm text-gray-600">
              {isConnected ? "Connected" : "Disconnected"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="col-span-2 bg-white rounded-lg shadow p-6">
              <img
                src={auction.product_image || "/placeholder.jpg"}
                alt={auction.product_name}
                className="w-full h-72 object-cover rounded-lg mb-4"
              />

              <h1 className="text-3xl font-bold mb-2">{auction.product_name}</h1>
              <p className="text-gray-600 mb-4">{auction.store_name}</p>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-500">Current Price</p>
                  <p className="text-2xl font-bold text-blue-600">
                    Rp {(auction.current_price ?? 0).toLocaleString("id-ID")}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Minimum Increment</p>
                  <p className="text-lg font-semibold">
                    Rp {(auction.min_increment ?? 0).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>

              {auction.status === "active" && (
                <>
                  <div className="mb-6 p-4 bg-red-50 rounded-lg">
                    <p className="text-sm text-gray-600 mb-1">Time Remaining</p>
                    <p className="text-2xl font-bold text-red-600">{timeLeft}</p>
                  </div>

                  <div className="flex gap-4">
                    <input
                      type="text"
                      className="flex-1 border border-gray-300 p-3 rounded-lg"
                      placeholder={`Min: Rp ${
                        ((auction.current_price ?? 0) +
                          (auction.min_increment ?? 0)).toLocaleString("id-ID")
                      }`}
                      value={displayAmount}
                      onChange={handleAmountChange}
                    />
                    <button
                      onClick={submit}
                      disabled={!amount || !isConnected}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                    >
                      Place Bid
                    </button>
                  </div>
                </>
              )}

              {auction.status === "ended" && (
                <div className="p-4 bg-gray-100 rounded-lg">
                  <p className="text-lg font-semibold text-gray-700">
                    Auction Ended
                  </p>
                </div>
              )}
            </div>

            <BidList bids={bids} />
          </div>
        </div>
      </div>
    </>
  );
}

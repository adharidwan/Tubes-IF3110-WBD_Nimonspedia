import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { auctionApi } from "../api/auctionApi";
import type { Auction, Bid } from "../types/auction";
import { useAuctionSocket } from "../hooks/useAuctionSocket";
import { useCountdown } from "../hooks/useCountdown";
import BidList from "../components/BidList";

export default function AuctionDetail() {
  const { id } = useParams();
  const auctionId = Number(id);

  const [auction, setAuction] = useState<Auction | null>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [amount, setAmount] = useState("");

  useEffect(() => {
    auctionApi.getAuctionById(auctionId).then((res) => setAuction(res.data));
    auctionApi.getRecentBids(auctionId).then((res) => setBids(res.data));
  }, [auctionId]);

  useAuctionSocket(auctionId, (data) => {
    if (data.type === "new_bid") {
      setBids((prev) => [data.bid, ...prev]);
      setAuction((prev) =>
        prev ? { ...prev, current_price: data.bid.amount } : prev
      );
    }
  });

  const timeLeft = useCountdown(auction?.end_time || "");

  const submit = () => {
    if (!amount) return;
    auctionApi.placeBid(auctionId, Number(amount));
    setAmount("");
  };

  if (!auction) return <p>Loading...</p>;

  return (
    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="col-span-2">
        <img
          src={auction.product_image}
          className="w-full h-72 object-cover rounded"
        />
        <h1 className="text-3xl font-bold mt-4">{auction.product_name}</h1>
        <p className="text-lg text-gray-600">Current Price: Rp {auction.current_price}</p>
        <p className="text-red-500 mt-2">Ends in: {timeLeft}</p>

        <div className="mt-6 flex gap-4">
          <input
            type="number"
            className="border p-2 rounded w-40"
            placeholder="Bid amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <button
            onClick={submit}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Place Bid
          </button>
        </div>
      </div>

      <BidList bids={bids} />
    </div>
  );
}

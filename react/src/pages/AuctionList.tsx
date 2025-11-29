import { useEffect, useState } from "react";
import { auctionApi } from "../api/auctionApi";
import AuctionCard from "../components/AuctionCard";
import type { Auction } from "../types/auction";

export default function AuctionList() {
  const [auctions, setAuctions] = useState<Auction[]>([]);

  useEffect(() => {
    auctionApi.getAuctions().then((res) => setAuctions(res.data));
  }, []);

  return (
    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
      {auctions.map((a) => (
        <AuctionCard key={a.auction_id} auction={a} />
      ))}
      <h1> Tess </h1>
    </div>
  );
}

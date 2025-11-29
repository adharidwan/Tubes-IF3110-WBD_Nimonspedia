import type { Auction } from "../types/auction";
import { useCountdown } from "../hooks/useCountdown";
import { Link } from "react-router-dom";

export default function AuctionCard({ auction }: { auction: Auction }) {
  const timer = useCountdown(auction.end_time);

  return (
    <Link
      to={`/auction/${auction.auction_id}`}
      className="border p-4 rounded-lg shadow hover:shadow-lg transition block"
    >
      <img
        src={auction.product_image}
        alt={auction.product_name}
        className="h-40 w-full object-cover rounded"
      />
      <h2 className="text-xl font-bold mt-3">{auction.product_name}</h2>
      <p className="text-gray-600">Current Price: Rp {auction.current_price}</p>
      <p className="text-sm text-red-500">Ends in: {timer}</p>
    </Link>
  );
}

import { Link } from "react-router-dom";
import { useCountdown } from "../hooks/useCountdown";
import type { Auction } from "../types/auction";

export default function AuctionCard({ auction }: { auction: Auction }) {
  const isScheduled = auction.status === "scheduled";
  const isActive = auction.status === "active";
  const target = isScheduled ? auction.start_time : auction.end_time;
  const countdown = useCountdown(target);
  const label = isScheduled ? "Akan dimulai" : isActive ? "Berakhir dalam" : "Berakhir";

  return (
    <Link to={`/auction/${auction.auction_id}`} className="block">
      <div className="bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-md transition-all cursor-pointer">
        
        <div className="relative">
          <img
            src={auction.product_image}
            alt={auction.product_name}
            className="w-full h-[180px] object-cover bg-gray-100"
          />

          <div className={`absolute top-2 right-2 px-3 py-1 rounded-full text-[11px] font-semibold text-white shadow-md flex flex-col items-end leading-tight ${
            isActive ? "bg-gradient-to-r from-red-500 to-orange-400" : ""
          }${isScheduled ? "bg-blue-600" : ""}${
            auction.status === "ended" ? "bg-gray-400" : ""
          }`}>
            <span className="opacity-90">{label}</span>
            <span className="text-[12px]">{countdown}</span>
          </div>
        </div>

        <div className="p-3">
          <h4 className="font-semibold text-sm text-gray-800 line-clamp-2">
            {auction.product_name}
          </h4>

          <div className="flex items-center justify-between mt-2">
            <span className="text-blue-600 font-bold text-base">
              Rp {auction.current_price.toLocaleString("id-ID")}
            </span>
            <span className="text-[11px] text-gray-500">
              {isScheduled ? "Starting price" : "Current bid"}
            </span>
          </div>

          {auction.store_name && (
            <p className="text-xs mt-1 text-gray-500">{auction.store_name}</p>
          )}

          <div className="flex justify-between items-center mt-2 text-xs">
            <span className="text-gray-600">
              {(auction.bidder_count ?? auction.total_bids ?? 0)} bidders
            </span>

            <span className={`px-2 py-[2px] rounded-full font-semibold border text-[11px] ${
              isActive ? "text-green-600 border-green-600 bg-green-50" : ""
            }${isScheduled ? "text-blue-600 border-blue-600 bg-blue-50" : ""}${
              auction.status === "ended" ? "text-gray-600 border-gray-400 bg-gray-100" : ""
            }`}>
              {isActive ? "Aktif" : isScheduled ? "Akan Datang" : "Berakhir"}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

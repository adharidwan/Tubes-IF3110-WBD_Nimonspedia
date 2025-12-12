import type { Bid } from "../types/auction";

export default function BidList({ bids }: { bids: Bid[] }) {
  return (
    <div className="border rounded p-4 h-60 overflow-y-scroll">
      <h3 className="font-bold mb-2">Recent Bids</h3>
      {bids.map((b) => (
        <div key={b.bid_id} className="border-b py-1">
          <p className="text-sm">
            <span className="font-bold">{b.bidder_name ?? "Unknown"}</span> bid Rp{" "}
            {(b.bid_amount ?? b.amount ?? 0).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}

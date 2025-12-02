import { useEffect, useMemo, useState } from "react";
import AuctionCard from "../components/AuctionCard";
import type { Auction } from "../types/auction";
import { auctionApi } from "../api/auctionApi";

export default function AuctionList() {
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"active" | "scheduled">("active");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  useEffect(() => {
    setLoading(true);
    auctionApi
      .getAuctions({
        status: tab,
        search: debouncedSearch,
        page,
        pageSize,
      })
      .then((res) => {
        setAuctions(res.data);
        setLoading(false);
      });
  }, [tab, debouncedSearch, page, pageSize]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.toLowerCase());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const filtered = useMemo(() => {
    return auctions.filter((a) => {
      if (!debouncedSearch) return true;
      return (
        a.product_name.toLowerCase().includes(debouncedSearch) ||
        (a.store_name ?? "").toLowerCase().includes(debouncedSearch)
      );
    });
  }, [auctions, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const items = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-[1200px] mx-auto px-4 py-6">
        <div className="flex flex-wrap gap-4 items-center mb-6">
          <div className="flex-1 max-w-[600px] flex border border-gray-300 rounded-lg overflow-hidden shadow-sm bg-white">
            <input
              type="text"
              placeholder="Cari lelang berdasarkan produk atau toko..."
              className="flex-1 px-4 py-2 outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="bg-blue-600 text-white px-4 hover:bg-blue-700 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
              </svg>
            </button>
          </div>

          <div className="flex gap-2">
            <button
              className={`px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                tab === "active"
                  ? "bg-blue-600 text-white border-blue-600 shadow"
                  : "bg-white border-gray-300 text-gray-600 hover:border-blue-600"
              }`}
              onClick={() => {
                setTab("active");
                setPage(1);
              }}
            >
              Lelang Aktif
            </button>

            <button
              className={`px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                tab === "scheduled"
                  ? "bg-blue-600 text-white border-blue-600 shadow"
                  : "bg-white border-gray-300 text-gray-600 hover:border-blue-600"
              }`}
              onClick={() => {
                setTab("scheduled");
                setPage(1);
              }}
            >
              Lelang Akan Datang
            </button>
          </div>

          <select
            className="border rounded-lg px-3 py-2 text-sm bg-white"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={8}>8 item</option>
            <option value={12}>12 item</option>
            <option value={16}>16 item</option>
          </select>
        </div>

        {loading ? (
          <p className="text-center text-gray-500 py-10">Memuat...</p>
        ) : items.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-lg shadow-sm">
            <h2 className="text-xl font-semibold">Tidak ada lelang</h2>
            <p className="text-gray-500 mt-1">Coba tab atau pencarian lain.</p>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
            {items.map((a) => (
              <AuctionCard key={a.auction_id} auction={a} />
            ))}
          </div>
        )}

        {filtered.length > 0 && (
          <div className="flex justify-center mt-10 gap-2 flex-wrap">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 text-sm border rounded-md bg-white hover:bg-blue-50"
              disabled={page === 1}
            >
              &lt; Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
              <button
                key={num}
                onClick={() => setPage(num)}
                className={`px-3 py-1 text-sm border rounded-md ${
                  page === num
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-white hover:bg-blue-50"
                }`}
              >
                {num}
              </button>
            ))}

            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1 text-sm border rounded-md bg-white hover:bg-blue-50"
              disabled={page === totalPages}
            >
              Next &gt;
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


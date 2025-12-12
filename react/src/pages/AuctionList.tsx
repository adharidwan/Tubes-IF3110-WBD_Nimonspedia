import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import BuyerNavbar from "../components/BuyerNavbar";
import AuctionCard from "../components/AuctionCard";
import type { Auction } from "../types/auction";
import { auctionApi } from "../api/auctionApi";
import io, { Socket } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  `${window.location.protocol}//${window.location.hostname}:3000`;

export default function AuctionList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [accessDenied, setAccessDenied] = useState<{ message: string; reason?: string | null } | null>(null);
  const [_socket, setSocket] = useState<Socket | null>(null);

  // Initialize URL params
  useEffect(() => {
    const page = searchParams.get('page');
    const limit = searchParams.get('limit');
    const status = searchParams.get('status');
    
    if (!page || !limit || !status) {
      setSearchParams(
        { 
          page: page || '1', 
          limit: limit || '8', 
          status: status || 'active' 
        }, 
        { replace: true }
      );
    }
  }, []);

  const tab = (searchParams.get('status') as "active" | "scheduled") || "active";
  const page = parseInt(searchParams.get('page') || '1');
  const pageSize = parseInt(searchParams.get('limit') || '8');

  // WebSocket connection
  useEffect(() => {
    const newSocket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      autoConnect: true,
      path: "/socket.io",
    });

    newSocket.on("connect", () => {
      console.log("AuctionList WebSocket connected");
    });

    newSocket.on("auction_status_changed", (data) => {
      console.log("Auction status changed:", data);
      setAuctions((prev) =>
        prev.map((a) =>
          a.auction_id === data.auction_id ? { ...a, status: data.status } : a
        )
      );
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Fetch auctions
  useEffect(() => {
    if (accessDenied) return;

    setLoading(true);
    auctionApi
      .getAuctions({
        status: tab,
        search: debouncedSearch,
        page,
        pageSize,
      })
      .then((res) => {
        if (res.status === 401 || res.status === 403 || res.success === false) {
          setAccessDenied({
            message: res.message || "Fitur auction sedang dinonaktifkan untuk akun Anda.",
            reason: res.reason ?? null,
          });
          setAuctions([]);
          setLoading(false);
          return;
        }
        setAuctions(res.data ?? []);
        setTotal(res.total || 0);
        setTotalPages(res.totalPages || 1);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [tab, debouncedSearch, page, pageSize, accessDenied]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.toLowerCase());
      setSearchParams({ page: '1', limit: String(pageSize), status: tab });
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const handleTabChange = (newTab: "active" | "scheduled") => {
    setSearchParams({ page: '1', limit: String(pageSize), status: newTab });
  };

  const handlePageChange = (newPage: number) => {
    setSearchParams({ page: String(newPage), limit: String(pageSize), status: tab });
  };

  const handlePageSizeChange = (newSize: number) => {
    setSearchParams({ page: '1', limit: String(newSize), status: tab });
  };

  if (accessDenied) {
    return (
      <>
        <BuyerNavbar />
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-10">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-6 space-y-3 text-center">
            <h2 className="text-xl font-semibold text-gray-800">Fitur Lelang Dinonaktifkan</h2>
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

  return (
    <>
      <BuyerNavbar />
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
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                onClick={() => handleTabChange("active")}
              >
                Lelang Aktif
              </button>

              <button
                className={`px-4 py-2 rounded-full border text-sm font-medium transition-all ${
                  tab === "scheduled"
                    ? "bg-blue-600 text-white border-blue-600 shadow"
                    : "bg-white border-gray-300 text-gray-600 hover:border-blue-600"
                }`}
                onClick={() => handleTabChange("scheduled")}
              >
                Lelang Akan Datang
              </button>
            </div>

            <select
              className="border rounded-lg px-3 py-2 text-sm bg-white"
              value={pageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
            >
              <option value={8}>8 item</option>
              <option value={12}>12 item</option>
              <option value={16}>16 item</option>
            </select>
          </div>

          {loading ? (
            <p className="text-center text-gray-500 py-10">Memuat...</p>
          ) : auctions.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-lg shadow-sm">
              <h2 className="text-xl font-semibold">Tidak ada lelang</h2>
              <p className="text-gray-500 mt-1">Coba tab atau pencarian lain.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-5">
                {auctions.map((a) => (
                  <AuctionCard key={a.auction_id} auction={a} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex justify-center mt-10 gap-2 flex-wrap">
                  <button
                    onClick={() => handlePageChange(Math.max(1, page - 1))}
                    className="px-3 py-1 text-sm border rounded-md bg-white hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={page === 1}
                  >
                    &lt; Prev
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                    <button
                      key={num}
                      onClick={() => handlePageChange(num)}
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
                    onClick={() => handlePageChange(Math.min(totalPages, page + 1))}
                    className="px-3 py-1 text-sm border rounded-md bg-white hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={page === totalPages}
                  >
                    Next &gt;
                  </button>
                </div>
              )}

              <p className="text-center text-gray-500 text-sm mt-4">
                Showing {((page - 1) * pageSize) + 1}-{Math.min(page * pageSize, total)} of {total} auctions
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}

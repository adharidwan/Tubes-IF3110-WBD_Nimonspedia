import { useEffect, useState } from "react";
import { reviewApi } from "../../api/reviewApi";
import type { Review } from "../../types/review";
import SellerNavbar from "../../components/SellerNavbar";

export default function SellerReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState("");
  const [replyingId, setReplyingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchReviews();
  }, [page, search]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await reviewApi.getReviews(page, 10, search);
      if (res.success) {
        setReviews(res.data);
        setTotalPages(res.pagination.totalPages);
      }
    } catch (error) {
      console.error("Failed to load reviews", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (id: number) => {
    if (!replyText.trim()) return;
    try {
      await reviewApi.replyReview(id, replyText);
      setReplyingId(null);
      setReplyText("");
      fetchReviews();
    } catch (error) {
      console.error("Failed to reply", error);
    }
  };

  const NavLink = ({ href, label }: { href: string; label: string }) => (
    <a href={href} className="text-sm font-semibold text-gray-700 hover:text-blue-600 px-3 py-2 rounded-lg hover:bg-blue-50">
      {label}
    </a>
  );

  const renderCard = (r: Review) => {
    return (
      <div
        key={r.review_id}
        className="border border-gray-200 p-5 rounded-xl bg-white shadow-sm hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start gap-4 mb-2">
          <div>
            <p className="text-xs text-gray-500">Produk</p>
            <h3 className="font-semibold text-gray-900 leading-snug">{r.product_name}</h3>
            <p className="text-[13px] text-gray-500 mt-1">
              Oleh {r.buyer_name || "Pembeli"} • {new Date(r.created_at).toLocaleDateString("id-ID")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-sm font-semibold">{r.rating} ★</span>
          </div>
        </div>

        <p className="text-gray-700 leading-relaxed mb-3">{r.content}</p>

        {r.photos && Array.isArray(r.photos) && r.photos.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {r.photos.map((p, idx) => (
              <img key={idx} src={p} alt="Review" className="w-16 h-16 object-cover rounded border" />
            ))}
          </div>
        )}

        {r.seller_reply ? (
          <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-sm">
            <strong className="text-blue-700 block mb-1">Balasan Anda:</strong>
            <p className="text-gray-700">{r.seller_reply}</p>
          </div>
        ) : (
          <div className="mt-2">
            {replyingId === r.review_id ? (
              <div className="mt-2 space-y-2">
                <textarea
                  className="w-full border border-gray-300 p-2 rounded-md"
                  rows={2}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Tulis balasan..."
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleReply(r.review_id)}
                    className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
                    Kirim
                  </button>
                  <button onClick={() => setReplyingId(null)} className="px-3 py-1 border rounded text-sm hover:bg-gray-50">
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setReplyingId(r.review_id)} className="text-blue-600 text-sm font-medium hover:underline">
                Balas
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <SellerNavbar />
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-gray-500">Seller Center</p>
            <h1 className="text-xl font-semibold text-gray-800">Ulasan Pembeli</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <NavLink href="/seller/dashboard" label="Dashboard" />
            <NavLink href="/seller/products" label="Produk" />
            <NavLink href="/seller/orders" label="Orders" />
            <NavLink href="/seller/auctions" label="Lelang" />
            <NavLink href="/seller/reviews" label="Ulasan" />
            <NavLink href="/chat" label="Chat" />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-4">
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <p className="text-sm text-gray-500">Kelola ulasan pelanggan dan balas jika perlu.</p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Cari produk / isi ulasan..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-gray-500">Memuat ulasan...</div>
        ) : (
          <div className="space-y-4">
            {reviews.map(renderCard)}
            {reviews.length === 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-gray-500">Belum ada ulasan.</div>
            )}

            {totalPages > 1 && (
              <div className="flex gap-2 mt-2 justify-center items-center">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 border rounded disabled:opacity-50 bg-white hover:bg-gray-50">
                  Prev
                </button>
                <span className="px-2 py-1 text-sm text-gray-700">
                  Halaman {page} dari {totalPages}
                </span>
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 border rounded disabled:opacity-50 bg-white hover:bg-gray-50">
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

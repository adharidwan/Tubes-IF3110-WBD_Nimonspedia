import { useEffect, useState } from "react";
import { reviewApi } from "../../api/reviewApi";
import type { Review } from "../../types/review";

export default function AdminReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyingId, setReplyingId] = useState<number | null>(null);

  useEffect(() => {
    loadReviews();
  }, [page, search]);

  const loadReviews = async () => {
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
    await reviewApi.replyReview(id, replyText);
    setReplyingId(null);
    setReplyText("");
    loadReviews();
  };

  const toggleHide = async (id: number, currentStatus: boolean) => {
    const reasonInput = !currentStatus ? prompt("Alasan menyembunyikan review:") : undefined;
    const reason = reasonInput || undefined;
    if (!currentStatus && !reason) return;
    
    await reviewApi.toggleHide(id, !currentStatus, reason);
    loadReviews();
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Moderasi Ulasan</h1>
      
      <div className="mb-4">
        <input 
          type="text" 
          placeholder="Cari review..." 
          className="border p-2 rounded w-full max-w-md"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-gray-500">Memuat ulasan...</div>
      ) : (
        <div className="space-y-4">
          {reviews.map((r) => (
            <div
              key={r.review_id}
              className={`border border-gray-200 rounded-xl bg-white shadow-sm hover:shadow-md transition-shadow p-5 ${
                r.is_hidden ? "bg-red-50 border-red-200" : ""
              }`}>
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-2">
                <div>
                  <p className="text-xs text-gray-500">Produk</p>
                  <h3 className="font-semibold text-gray-900 leading-snug">{r.product_name}</h3>
                  <p className="text-[12px] text-gray-500">{r.store_name}</p>
                  <p className="text-[13px] text-gray-500 mt-1">Oleh {r.buyer_name || "Pembeli"} • {new Date(r.created_at).toLocaleDateString("id-ID")}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-sm font-semibold">{r.rating} ★</span>
                  {r.is_hidden && <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">Hidden</span>}
                </div>
              </div>

              <p className="text-gray-700 leading-relaxed mb-3">{r.content}</p>

              {r.photos && r.photos.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {r.photos.map((p, idx) => (
                    <img key={idx} src={p} alt="Review" className="w-16 h-16 object-cover rounded border" />
                  ))}
                </div>
              )}

              {r.admin_reply && (
                <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-sm mb-3">
                  <strong className="text-blue-700 block mb-1">Balasan Admin:</strong>
                  <p className="text-gray-700">{r.admin_reply}</p>
                </div>
              )}

              {replyingId === r.review_id && (
                <div className="mt-2 space-y-2">
                  <textarea
                    className="w-full border border-gray-300 p-2 rounded-md text-sm"
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Tulis balasan admin..."
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReply(r.review_id)}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
                      Kirim
                    </button>
                    <button
                      onClick={() => setReplyingId(null)}
                      className="px-3 py-1 border rounded text-sm hover:bg-gray-50">
                      Batal
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 mt-3">
                <button
                  onClick={() => toggleHide(r.review_id, r.is_hidden)}
                  className="text-xs border px-3 py-1 rounded hover:bg-gray-50">
                  {r.is_hidden ? "Unhide" : "Hide"}
                </button>
                {!r.admin_reply && (
                  <button
                    onClick={() => setReplyingId(r.review_id)}
                    className="text-xs bg-blue-50 text-blue-600 px-3 py-1 rounded hover:bg-blue-100">
                    Reply
                  </button>
                )}
              </div>
            </div>
          ))}

          {reviews.length === 0 && (
            <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-gray-500">Tidak ada data.</div>
          )}
        </div>
      )}
      
      <div className="mt-4 flex justify-center gap-2 items-center">
        <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1 border rounded disabled:opacity-50 bg-white hover:bg-gray-50">Prev</button>
        <span className="px-2 py-1 text-sm text-gray-700">Page {page} of {totalPages}</span>
        <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1 border rounded disabled:opacity-50 bg-white hover:bg-gray-50">Next</button>
      </div>
    </div>
  );
}


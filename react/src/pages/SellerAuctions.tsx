import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { sellerAuctionApi, type SellerProduct } from "../api/sellerAuctionApi";
import { auctionApi } from "../api/auctionApi";
import type { Auction, Bid } from "../types/auction";
import { useCountdown } from "../hooks/useCountdown";
import { useAuctionSocket } from "../hooks/useAuctionSocket";
import SellerNavbar from "../components/SellerNavbar";
import AlertModal from "../components/modals/AlertModal";
import ConfirmModal from "../components/modals/ConfirmModal";

type FormState = {
  product_id: number | "";
  quantity: number | "";
  starting_price: number | "";
  min_increment: number | "";
  start_time: string;
};

export default function SellerAuctions() {
  const navigate = useNavigate();

  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [bids, setBids] = useState<Bid[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [alertModal, setAlertModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "info" | "warning";
  }>({ open: false, title: "", message: "", type: "info" });
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ open: false, title: "", message: "", onConfirm: () => {} });
  const [form, setForm] = useState<FormState>(() => ({
    product_id: "",
    quantity: "",
    starting_price: "",
    min_increment: "",
    start_time: defaultStartTime(),
  }));

  const selectedAuction = useMemo(
    () => auctions.find((a) => a.auction_id === selectedId) || null,
    [auctions, selectedId]
  );

  const detailCountdown = useCountdown(selectedAuction?.start_time || "");

  useEffect(() => {
    refreshAll();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get("product");
    if (productParam) {
      setForm((prev) => ({ ...prev, product_id: Number(productParam) }));
    }
  }, []);

  async function refreshAll() {
    setLoading(true);
    setError(null);
    try {
      const [aucRes, prodRes] = await Promise.all([
        sellerAuctionApi.listAuctions(),
        sellerAuctionApi.listProducts(),
      ]);

      if (!aucRes?.success) {
        setError(aucRes?.message || "Gagal memuat lelang");
        setLoading(false);
        return;
      }

      setAuctions(aucRes.data || []);

      if (prodRes.success && prodRes.data) {
        setProducts(prodRes.data);
      }

      const first =
        aucRes.data?.find((a: Auction) => a.status === "active")?.auction_id ??
        (aucRes.data?.[0]?.auction_id ?? null);
      setSelectedId(first);
    } catch (err) {
      console.error(err);
      setError("Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }

  async function loadBids(auctionId: number) {
    const res = await auctionApi.getRecentBids(auctionId, { limit: 20, offset: 0 });
    if (res?.success && Array.isArray(res.data)) {
      setBids(res.data);
    } else {
      setBids([]);
    }
  }

  useEffect(() => {
    if (selectedId) {
      loadBids(selectedId);
    } else {
      setBids([]);
    }
  }, [selectedId]);

  function defaultStartTime() {
    const dt = new Date();
    dt.setHours(dt.getHours() + 1);
    const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  const serializeStartTime = useCallback((value: string) => {
    // value is in local time (datetime-local). Keep the wall clock but send offset separately.
    return value;
  }, []);

  function handleFormChange<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const activeCount = auctions.filter((a) => a.status === "active").length;
  const creationLocked = activeCount > 0;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.product_id || !form.start_time || !form.quantity || !form.starting_price || !form.min_increment) {
      setAlertModal({ open: true, title: "Form Tidak Lengkap", message: "Lengkapi semua field", type: "warning" });
      return;
    }

    if (activeCount > 0) {
      setAlertModal({
        open: true,
        title: "Lelang Aktif Terdeteksi",
        message: "Anda hanya dapat memiliki 1 lelang aktif. Selesaikan atau hentikan lelang berjalan terlebih dahulu.",
        type: "warning",
      });
      return;
    }

    const payload = {
      product_id: Number(form.product_id),
      quantity: Number(form.quantity),
      starting_price: Number(form.starting_price),
      min_increment: Number(form.min_increment),
      start_time: serializeStartTime(form.start_time),
      timezone_offset_minutes: new Date().getTimezoneOffset(),
    };

    const res = await sellerAuctionApi.createAuction(payload);
    if (res.success) {
      setAlertModal({ open: true, title: "Berhasil", message: res.message || "Berhasil membuat lelang", type: "success" });
      setForm({
        product_id: "",
        quantity: "",
        starting_price: "",
        min_increment: "",
        start_time: defaultStartTime(),
      });
      await refreshAll();
    } else {
      setAlertModal({ open: true, title: "Gagal", message: res.message || "Gagal membuat lelang", type: "error" });
    }
  }

  async function handleAction(auction: Auction) {
    if (auction.status !== "active") return;
    const hasBid = (auction.bidder_count ?? 0) > 0;

    const confirmMsg = hasBid
      ? "Hentikan lelang sekarang? Pemenang terakhir akan dibuatkan order."
      : "Batalkan lelang? Hanya bisa jika belum ada bid.";
    const confirmTitle = hasBid ? "Hentikan Lelang" : "Batalkan Lelang";

    setConfirmModal({
      open: true,
      title: confirmTitle,
      message: confirmMsg,
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, open: false }));
        const res = hasBid
          ? await sellerAuctionApi.stopAuction(auction.auction_id)
          : await sellerAuctionApi.cancelAuction(auction.auction_id);

        if (res.success) {
          setAlertModal({ open: true, title: "Berhasil", message: res.message || "Berhasil", type: "success" });
          await refreshAll();
        } else {
          setAlertModal({ open: true, title: "Gagal", message: res.message || "Gagal memproses", type: "error" });
        }
      },
    });
  }

  const handleSocketEvent = useCallback(
    (evt: any) => {
      if (!evt) return;

      if (evt.type === "new_bid") {
        loadBids(evt.bid.auction_id);

        setAuctions((prev) =>
          prev.map((a) =>
            a.auction_id === evt.bid.auction_id
              ? {
                  ...a,
                  current_price: evt.bid.bid_amount ?? a.current_price,
                  bidder_count: (a.bidder_count ?? 0) + 1,
                  winner_id: evt.bid.bidder_id ?? a.winner_id,
                }
              : a
          )
        );
      }

      if (evt.type === "auction_ended") {
        setAuctions((prev) =>
          prev.map((a) =>
            a.auction_id === evt.auction_id
              ? { ...a, status: "ended", end_time: evt.end_time || new Date().toISOString() }
              : a
          )
        );

        if (selectedId === evt.auction_id) {
          loadBids(evt.auction_id);
        }

        refreshAll();
      }
    },
    [selectedId]
  );

  useAuctionSocket(selectedAuction?.auction_id ?? 0, handleSocketEvent, selectedAuction?.status === "active");

  return (
    <div className="min-h-screen bg-gray-50">
      <SellerNavbar />

      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Lelang Seller</h1>
            <p className="text-gray-600">Kelola lelang. Maksimum 1 lelang aktif per seller.</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-sm">
            Aktif: {activeCount}
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* LEFT: Create */}
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="text-lg font-semibold mb-3">Buat Lelang</h2>
            {creationLocked && (
              <p className="mb-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2">
                Anda sudah memiliki lelang aktif. Hentikan/selesaikan terlebih dulu untuk membuat lelang baru.
              </p>
            )}

            <form className="space-y-3" onSubmit={handleCreate}>
              <div>
                <label className="text-sm text-gray-700">Produk</label>
                <select
                  className="w-full border rounded px-3 py-2"
                  value={form.product_id}
                  onChange={(e) => handleFormChange("product_id", Number(e.target.value) || "")}
                  required
                  disabled={creationLocked}
                >
                  <option value="">Pilih produk...</option>
                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_name} (stok: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-700">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    className="w-full border rounded px-3 py-2"
                    value={form.quantity}
                    onChange={(e) => handleFormChange("quantity", Number(e.target.value) || "")}
                    required
                    disabled={creationLocked}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-700">Min Increment</label>
                  <input
                    type="number"
                    min={1}
                    className="w-full border rounded px-3 py-2"
                    value={form.min_increment}
                    onChange={(e) => handleFormChange("min_increment", Number(e.target.value) || "")}
                    required
                    disabled={creationLocked}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-gray-700">Starting Price</label>
                  <input
                    type="number"
                    min={1}
                    className="w-full border rounded px-3 py-2"
                    value={form.starting_price}
                    onChange={(e) => handleFormChange("starting_price", Number(e.target.value) || "")}
                    required
                    disabled={creationLocked}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-700">Start Time</label>
                  <input
                    type="datetime-local"
                    className="w-full border rounded px-3 py-2"
                    value={form.start_time}
                    onChange={(e) => handleFormChange("start_time", e.target.value)}
                    required
                    disabled={creationLocked}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition disabled:opacity-50"
                disabled={creationLocked}
              >
                Buat Lelang
              </button>
            </form>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-semibold">Detail Lelang</h2>
              <span className="text-sm text-gray-600">{selectedAuction ? detailCountdown : "-"}</span>
            </div>

            {!selectedAuction ? (
              <p className="text-gray-500 text-sm">Pilih lelang untuk melihat detail</p>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-gray-800">{selectedAuction.product_name}</p>
                  <button
                    onClick={() => navigate(`/auction/${selectedAuction.auction_id}`)}
                    className="px-3 py-1 text-xs border rounded bg-white hover:bg-gray-50"
                  >
                    Buka Halaman
                  </button>
                </div>

                <p className="text-gray-600">
                  Harga saat ini: Rp{" "}
                  {(selectedAuction.current_price ?? selectedAuction.starting_price ?? 0).toLocaleString("id-ID")}
                </p>
                <p className="text-gray-600">
                  Min increment: Rp {(selectedAuction.min_increment ?? 0).toLocaleString("id-ID")}
                </p>
                <p className="text-gray-600">Qty: {selectedAuction.quantity ?? "-"}</p>
                <p className="text-gray-600 capitalize">Status: {selectedAuction.status}</p>

                {selectedAuction.end_time && selectedAuction.status === "ended" && (
                  <p className="text-gray-600">
                    Berakhir: {new Date(selectedAuction.end_time).toLocaleString("id-ID")}
                  </p>
                )}

                {selectedAuction.status === "active" && (
                  <button
                    onClick={() => handleAction(selectedAuction)}
                    className={`px-4 py-2 rounded text-white ${
                      (selectedAuction.bidder_count ?? 0) > 0 ? "bg-red-600 hover:bg-red-700" : "bg-gray-600 hover:bg-gray-700"
                    }`}
                  >
                    {(selectedAuction.bidder_count ?? 0) > 0 ? "Hentikan Lelang" : "Cancel Lelang"}
                  </button>
                )}
              </div>
            )}

            <div className="mt-4 border-t pt-3">
              <h3 className="font-semibold text-sm mb-2">Bid History</h3>
              <div className="max-h-48 overflow-y-auto space-y-2 text-sm">
                {bids.length === 0 && <p className="text-gray-500 text-sm">Belum ada bid</p>}
                {bids.map((b) => (
                  <div key={b.bid_id} className="flex justify-between border-b pb-1">
                    <span className="font-medium">{b.bidder_name ?? "Unknown"}</span>
                    <span>Rp {(b.bid_amount ?? b.amount ?? 0).toLocaleString("id-ID")}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* TABLE */}
        <div className="bg-white rounded-lg shadow p-4 mt-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Daftar Lelang</h2>
            <button
              onClick={refreshAll}
              className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-50"
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-gray-500 text-sm">Memuat...</p>
          ) : error ? (
            <p className="text-red-500 text-sm">{error}</p>
          ) : auctions.length === 0 ? (
            <p className="text-gray-500 text-sm">Belum ada lelang.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left border-b">
                    <th className="py-2 pr-3">Produk</th>
                    <th className="py-2 pr-3">Harga</th>
                    <th className="py-2 pr-3">Bidder</th>
                    <th className="py-2 pr-3">Dimulai</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Aksi</th>
                  </tr>
                </thead>

                <tbody>
                  {auctions.map((a) => {
                    const hasBid = (a.bidder_count ?? 0) > 0;

                    return (
                      <tr
                        key={a.auction_id}
                        className={`border-b hover:bg-gray-50 cursor-pointer ${
                          selectedId === a.auction_id ? "bg-blue-50" : ""
                        }`}
                        onClick={() => setSelectedId(a.auction_id)}
                      >
                        <td className="py-2 pr-3">{a.product_name}</td>

                        <td className="py-2 pr-3">
                          Rp {(a.current_price ?? a.starting_price ?? 0).toLocaleString("id-ID")}
                        </td>

                        <td className="py-2 pr-3">{a.bidder_count ?? 0}</td>

                        <td className="py-2 pr-3">
                          {a.start_time ? new Date(a.start_time).toLocaleString("id-ID") : "—"}
                        </td>

                        <td className="py-2 pr-3 capitalize">{a.status}</td>

                        <td className="py-2 pr-3">
                          <div className="flex items-center gap-2">
                            {/* ✅ NEW: go to /auction/:id */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/auction/${a.auction_id}`);
                              }}
                              className="px-3 py-1 rounded text-xs border bg-white hover:bg-gray-50"
                            >
                              Detail
                            </button>

                            {a.status === "active" ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAction(a);
                                }}
                                className={`px-3 py-1 rounded text-white text-xs ${
                                  hasBid ? "bg-red-600 hover:bg-red-700" : "bg-gray-700 hover:bg-gray-800"
                                }`}
                              >
                                {hasBid ? "Hentikan" : "Cancel"}
                              </button>
                            ) : (
                              <span className="text-gray-400 text-xs">-</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <AlertModal
        open={alertModal.open}
        title={alertModal.title}
        message={alertModal.message}
        type={alertModal.type}
        onClose={() => setAlertModal((prev) => ({ ...prev, open: false }))}
      />

      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText="Ya, Lanjutkan"
        cancelText="Batal"
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}

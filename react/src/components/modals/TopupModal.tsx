import { useEffect, useMemo, useState } from "react";
import ConfirmModal from "./ConfirmModal";
import AlertModal from "./AlertModal";

type TopupModalProps = {
  open: boolean;
  onClose: () => void;
};

const QUICK_AMOUNTS = [50000, 100000, 500000, 1000000];
const MIN_TOPUP = 10000;
const MAX_TOPUP = 10000000;
const PAYMENT_API_BASE = (window as any)?.PAYMENT_API_BASE || "/api/payment";

export default function TopupModal({ open, onClose }: TopupModalProps) {
  const [amount, setAmount] = useState<string>("");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmingAmount, setConfirmingAmount] = useState<number | null>(null);
  const [alertState, setAlertState] = useState<{
    open: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "info" | "warning";
  }>({
    open: false,
    title: "",
    message: "",
    type: "info",
  });

  useEffect(() => {
    if (open) {
      setAmount("");
      setSelectedAmount(null);
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
    return () => document.body.classList.remove("overflow-hidden");
  }, [open]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open && !submitting) {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, submitting, onClose]);

  const numericAmount = useMemo(() => {
    const parsed = parseInt(amount || "0", 10);
    return Number.isNaN(parsed) ? 0 : parsed;
  }, [amount]);

  const handleQuickAmount = (value: number) => {
    setAmount(String(value));
    setSelectedAmount(value);
  };

  const handleInputChange = (value: string) => {
    setAmount(value);
    setSelectedAmount(null);
  };

  const showAlert = (title: string, message: string, type: "success" | "error" | "info" | "warning" = "info") => {
    setAlertState({ open: true, title, message, type });
  };

  const handleSubmit = () => {
    if (!numericAmount || Number.isNaN(numericAmount)) {
      showAlert("Input Tidak Valid", "Masukkan jumlah top-up yang valid", "error");
      return;
    }

    if (numericAmount < MIN_TOPUP) {
      showAlert("Jumlah Terlalu Kecil", "Minimal top-up adalah Rp 10.000", "warning");
      return;
    }

    if (numericAmount > MAX_TOPUP) {
      showAlert("Jumlah Terlalu Besar", "Maksimal top-up adalah Rp 10.000.000", "warning");
      return;
    }

    setConfirmingAmount(numericAmount);
  };

  const processTopup = async () => {
    if (!confirmingAmount) return;
    setSubmitting(true);
    try {
      const response = await fetch(`${PAYMENT_API_BASE}/topup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ amount: confirmingAmount }),
      });

      const payload = await response.json().catch(() => ({ success: false }));

      if (!response.ok || !payload?.success) {
        showAlert("Top-up Gagal", payload?.message || "Gagal membuat invoice pembayaran", "error");
        return;
      }

      const invoiceData = payload.data || {};

      if (!invoiceData.invoiceUrl) {
        showAlert("Invoice Tidak Valid", "Tidak menerima tautan pembayaran dari server", "error");
        return;
      }

      window.localStorage.setItem("lastTopupInvoiceId", invoiceData.invoiceId || "");

      showAlert(
        "Invoice Dibuat",
        "Kami akan membuka halaman pembayaran Xendit pada tab baru. Selesaikan pembayaran lalu kembali ke halaman ini.",
        "success"
      );

      const paymentWindow = window.open(invoiceData.invoiceUrl, "_blank");
      if (!paymentWindow) {
        showAlert(
          "Popup Diblokir",
          "Izinkan popup untuk membuka halaman pembayaran atau klik link berikut:\n" + invoiceData.invoiceUrl,
          "warning"
        );
      }

      document.dispatchEvent(
        new CustomEvent("paymentInvoiceCreated", {
          detail: invoiceData,
        })
      );

      onClose();
    } catch (err) {
      console.error("Top-up error:", err);
      showAlert("Terjadi Kesalahan", "Terjadi kesalahan saat membuat invoice top-up. Silakan coba lagi.", "error");
    } finally {
      setSubmitting(false);
      setConfirmingAmount(null);
    }
  };

  if (!open) return null;

  return (
    <>
      <div
        className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 px-4 py-6"
        onClick={() => {
          if (!submitting) onClose();
        }}>
        <div
          className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-[0_25px_80px_rgba(0,0,0,0.4)]"
          onClick={(e) => e.stopPropagation()}>
          <header className="flex items-center justify-between bg-gradient-to-r from-[#0055d4] to-[#0066ff] px-6 py-5 text-white">
            <h3 className="text-xl font-semibold">Top-up Saldo</h3>
            <button
              className="flex h-9 w-9 items-center justify-center rounded-full text-3xl leading-none text-white/90 hover:bg-white/20"
              onClick={onClose}
              aria-label="Tutup modal">
              &times;
            </button>
          </header>
          <div className="space-y-5 px-6 py-6">
            <p className="text-sm text-gray-500">Masukkan jumlah saldo yang ingin ditambahkan</p>
            <div>
              <label htmlFor="topup-amount" className="mb-2 block text-sm font-medium text-gray-700">
                Jumlah Top-up
              </label>
              <input
                id="topup-amount"
                type="number"
                min={MIN_TOPUP}
                max={MAX_TOPUP}
                step={1000}
                value={amount}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder="Minimal Rp 10.000"
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-base text-gray-800 transition focus:border-[#0066ff] focus:outline-none focus:ring-4 focus:ring-[#0066ff1a]"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
              />
            </div>
            <div>
              <p className="mb-3 text-sm font-medium text-gray-700">Pilih cepat</p>
              <div className="grid grid-cols-2 gap-3">
                {QUICK_AMOUNTS.map((value) => {
                  const isSelected = selectedAmount === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      className={`rounded-lg border-2 px-4 py-3 text-sm font-semibold transition ${
                        isSelected
                          ? "border-[#0055d4] bg-gradient-to-r from-[#0055d4] to-[#0066ff] text-white"
                          : "border-[#e0e0e0] bg-[#f8f9fa] text-gray-700 hover:border-[#0066ff] hover:text-[#0066ff]"
                      }`}
                      onClick={() => handleQuickAmount(value)}>
                      Rp {value.toLocaleString("id-ID")}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs italic text-gray-500">*Maksimal top-up: Rp 10.000.000</p>
            </div>
          </div>
          <footer className="flex flex-col gap-3 border-t border-gray-100 bg-[#f8f9fa] px-6 py-4 sm:flex-row">
            <button
              type="button"
              className="w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
              onClick={onClose}
              disabled={submitting}>
              Batal
            </button>
            <button
              type="button"
              className="w-full rounded-xl bg-gradient-to-r from-[#0055d4] to-[#0066ff] px-4 py-3 text-sm font-semibold text-white shadow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={handleSubmit}
              disabled={submitting}>
              {submitting ? "Memproses..." : "Top-up Sekarang"}
            </button>
          </footer>
        </div>
      </div>
      <ConfirmModal
        open={confirmingAmount !== null}
        title="Konfirmasi Top-up"
        message={`Anda akan menambahkan saldo sebesar Rp ${confirmingAmount?.toLocaleString("id-ID")}`}
        details={<p>Pastikan jumlah yang dimasukkan sudah benar.</p>}
        confirmText="Ya, Top-up Sekarang"
        cancelText="Batal"
        confirming={submitting}
        onConfirm={processTopup}
        onClose={() => {
          if (submitting) return;
          setConfirmingAmount(null);
        }}
      />
      <AlertModal
        open={alertState.open}
        title={alertState.title || "Notifikasi"}
        message={alertState.message}
        type={alertState.type}
        onClose={() => setAlertState((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
}

import type { ReactNode } from "react";

type ConfirmModalProps = {
  open: boolean;
  title?: string;
  message: string;
  details?: ReactNode;
  confirmText?: string;
  cancelText?: string;
  confirming?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export default function ConfirmModal({
  open,
  title = "Konfirmasi",
  message,
  details,
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  confirming = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[10002] flex items-center justify-center bg-black/50 px-4 py-8">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-[0_20px_60px_rgba(0,0,0,0.3)]">
        <header className="flex items-center justify-between bg-gradient-to-r from-[#0055d4] to-[#0066ff] px-6 py-5 text-white">
          <h3 className="text-xl font-semibold">{title}</h3>
          <button
            className="flex h-8 w-8 items-center justify-center rounded-full text-3xl leading-none text-white/90 hover:bg-white/20"
            onClick={onClose}
            aria-label="Tutup modal">
            &times;
          </button>
        </header>
        <div className="space-y-4 px-6 py-5 text-[15px] text-gray-700">
          <p className="leading-relaxed">{message}</p>
          {details && (
            <div className="rounded-lg border-l-4 border-[#0055d4] bg-gradient-to-r from-[#f8f9fa] to-[#e9ecef] px-4 py-3 text-sm text-gray-600">
              {details}
            </div>
          )}
        </div>
        <footer className="flex flex-col gap-3 border-t border-gray-100 bg-[#fafafa] px-6 py-4 sm:flex-row sm:justify-end">
          <button
            className="rounded-lg bg-[#e9ecef] px-4 py-2 text-sm font-semibold text-[#495057] transition hover:bg-[#dee2e6] hover:shadow"
            onClick={onClose}
            disabled={confirming}>
            {cancelText}
          </button>
          <button
            className="rounded-lg bg-gradient-to-r from-[#0055d4] to-[#0066ff] px-4 py-2 text-sm font-semibold text-white shadow transition hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed"
            onClick={onConfirm}
            disabled={confirming}>
            {confirming ? "Memproses..." : confirmText}
          </button>
        </footer>
      </div>
    </div>
  );
}

type AlertType = "success" | "error" | "info" | "warning";

type AlertModalProps = {
  open: boolean;
  title?: string;
  message: string;
  type?: AlertType;
  onClose: () => void;
};

const typeConfig: Record<AlertType, { icon: string; iconClass: string; buttonClass: string }> = {
  success: {
    icon: "✓",
    iconClass: "text-[#28a745]",
    buttonClass: "text-white bg-gradient-to-r from-[#28a745] to-[#218838] hover:from-[#218838] hover:to-[#1e7e34]",
  },
  error: {
    icon: "!",
    iconClass: "text-[#dc3545]",
    buttonClass: "text-white bg-gradient-to-r from-[#dc3545] to-[#c82333] hover:from-[#c82333] hover:to-[#bd2130]",
  },
  info: {
    icon: "i",
    iconClass: "text-[#17a2b8]",
    buttonClass: "text-white bg-gradient-to-r from-[#0055d4] to-[#0066ff] hover:from-[#0044aa] hover:to-[#0055dd]",
  },
  warning: {
    icon: "!",
    iconClass: "text-[#ffc107]",
    buttonClass: "text-[#222] bg-gradient-to-r from-[#ffc107] to-[#e0a800] hover:from-[#e0a800] hover:to-[#d39e00]",
  },
};

export default function AlertModal({ open, title = "Notifikasi", message, type = "info", onClose }: AlertModalProps) {
  if (!open) return null;
  const cfg = typeConfig[type];

  return (
    <div className="fixed inset-0 z-[10001] flex items-center justify-center bg-black/60 px-4 py-8">
      <div className="w-full max-w-md overflow-hidden rounded-[16px] bg-white text-center shadow-[0_20px_60px_rgba(0,0,0,0.3)]">
        <div className="px-6 pt-10 pb-4">
          <div className={`text-6xl font-bold ${cfg.iconClass}`}>{cfg.icon}</div>
          <div className="mt-4 space-y-2 px-3">
            <h3 className="text-[22px] font-semibold text-gray-900">{title}</h3>
            <p className="text-base leading-relaxed text-gray-600">{message}</p>
          </div>
        </div>
        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className={`w-full rounded-lg px-6 py-3 text-base font-semibold shadow transition ${cfg.buttonClass}`}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Modal Confirmation Component
 * Reusable confirmation modal to replace browser confirm()
 *
 * Usage:
 * await showConfirm({
 *   title: "Konfirmasi Hapus",
 *   message: "Apakah Anda yakin ingin menghapus item ini?",
 *   details: "Item ini akan dihapus secara permanen",
 *   confirmText: "Ya, Hapus",
 *   cancelText: "Batal",
 *   type: "danger" // or "primary" (default)
 * });
 *
 * Returns: Promise<boolean> - true if confirmed, false if cancelled
 */

let modalConfirmResolve = null;

function initModalConfirm() {
  const modal = document.getElementById("confirmModal");
  const closeBtn = document.getElementById("confirmModalClose");
  const cancelBtn = document.getElementById("confirmModalCancel");
  const confirmBtn = document.getElementById("confirmModalConfirm");

  if (!modal) {
    console.error("Modal confirm component not found. Make sure to include modal_confirm.php");
    return;
  }

  // Close on X button
  closeBtn?.addEventListener("click", () => {
    hideConfirmModal(false);
  });

  // Close on Cancel button
  cancelBtn?.addEventListener("click", () => {
    hideConfirmModal(false);
  });

  // Confirm action
  confirmBtn?.addEventListener("click", () => {
    hideConfirmModal(true);
  });

  // Close on overlay click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      hideConfirmModal(false);
    }
  });

  // Close on ESC key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("active")) {
      hideConfirmModal(false);
    }
  });
}

function showConfirm({
  title = "Konfirmasi",
  message = "Apakah Anda yakin?",
  details = null,
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  type = "primary", // "primary" or "danger"
} = {}) {
  const modal = document.getElementById("confirmModal");
  const titleEl = document.getElementById("confirmModalTitle");
  const messageEl = document.getElementById("confirmModalMessage");
  const detailsEl = document.getElementById("confirmModalDetails");
  const confirmBtn = document.getElementById("confirmModalConfirm");
  const cancelBtn = document.getElementById("confirmModalCancel");

  if (!modal) {
    console.error("Modal confirm component not found");
    return Promise.resolve(false);
  }

  // Set content
  titleEl.textContent = title;
  messageEl.textContent = message;
  confirmBtn.textContent = confirmText;
  cancelBtn.textContent = cancelText;

  // Set details if provided
  if (details) {
    detailsEl.innerHTML = details;
    detailsEl.style.display = "block";
  } else {
    detailsEl.style.display = "none";
  }

  // Set button type
  confirmBtn.className = type === "danger" ? "btn-primary btn-danger" : "btn-primary";

  // Show modal
  modal.style.display = "flex";
  setTimeout(() => modal.classList.add("active"), 10);

  // Return promise
  return new Promise((resolve) => {
    modalConfirmResolve = resolve;
  });
}

function hideConfirmModal(confirmed) {
  const modal = document.getElementById("confirmModal");

  if (!modal) return;

  modal.classList.remove("active");
  setTimeout(() => {
    modal.style.display = "none";
  }, 300);

  if (modalConfirmResolve) {
    modalConfirmResolve(confirmed);
    modalConfirmResolve = null;
  }
}

// Initialize on DOM ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initModalConfirm);
} else {
  initModalConfirm();
}

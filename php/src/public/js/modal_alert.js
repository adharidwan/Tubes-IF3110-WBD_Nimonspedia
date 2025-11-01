/**
 * Modal Alert Component
 * Reusable alert modal to replace browser alert()
 *
 * Usage:
 * await showAlert({
 *   title: "Berhasil",
 *   message: "Data berhasil disimpan",
 *   type: "success" // "success", "error", "warning", "info"
 * });
 *
 * Or simply:
 * await showAlert("Pesan berhasil dikirim");
 *
 * Returns: Promise<void>
 */

let alertModalResolve = null;

function initModalAlert() {
  const modal = document.getElementById("alertModal");
  const okBtn = document.getElementById("alertModalOk");

  if (!modal) {
    console.error("Modal alert component not found. Make sure to include modal_alert.php");
    return;
  }

  // OK button click
  okBtn?.addEventListener("click", () => {
    hideAlertModal();
  });

  // Close on overlay click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      hideAlertModal();
    }
  });

  // Close on ESC key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("active")) {
      hideAlertModal();
    }
  });
}

function showAlert(options) {
  // Support both object and string parameter
  if (typeof options === "string") {
    options = { message: options };
  }

  const {
    title = "Notifikasi",
    message = "",
    type = "info", // "success", "error", "warning", "info"
  } = options;

  const modal = document.getElementById("alertModal");
  const titleEl = document.getElementById("alertModalTitle");
  const messageEl = document.getElementById("alertModalMessage");
  const iconEl = document.getElementById("alertModalIcon");
  const okBtn = document.getElementById("alertModalOk");

  if (!modal) {
    console.error("Modal alert component not found");
    // Fallback to browser alert
    alert(message);
    return Promise.resolve();
  }

  // Set icon based on type
  const icons = {
    success: "✓",
    error: "✕",
    warning: "⚠",
    info: "ℹ",
  };

  iconEl.textContent = icons[type] || icons.info;
  iconEl.className = `alert-modal-icon ${type}`;

  // Set title based on type if not provided
  const titles = {
    success: "Berhasil",
    error: "Gagal",
    warning: "Peringatan",
    info: "Informasi",
  };

  titleEl.textContent = title === "Notifikasi" ? titles[type] : title;

  // Support HTML in message
  if (message.includes("<") && message.includes(">")) {
    messageEl.innerHTML = message;
  } else {
    messageEl.textContent = message;
  }

  // Set button style
  okBtn.className = `alert-modal-btn ${type}`;

  // Show modal
  modal.style.display = "flex";
  setTimeout(() => modal.classList.add("active"), 10);

  // Return promise
  return new Promise((resolve) => {
    alertModalResolve = resolve;
  });
}

function hideAlertModal() {
  const modal = document.getElementById("alertModal");

  if (!modal) return;

  modal.classList.remove("active");
  setTimeout(() => {
    modal.style.display = "none";
  }, 300);

  if (alertModalResolve) {
    alertModalResolve();
    alertModalResolve = null;
  }
}

// Initialize on DOM ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initModalAlert);
} else {
  initModalAlert();
}

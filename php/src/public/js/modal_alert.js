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
    success: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
    error: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
    warning: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
    info: `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
  };

  iconEl.innerHTML = icons[type] || icons.info;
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

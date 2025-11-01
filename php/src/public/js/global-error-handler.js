/**
 * Global Error Handler & Network Status Indicator
 * Handles unhandled errors and network status changes
 */

(function () {
  "use strict";

  // Track network status
  let isOnline = navigator.onLine;

  /**
   * Handle unhandled promise rejections
   */
  window.addEventListener("unhandledrejection", function (event) {
    console.error("Unhandled promise rejection:", event.reason);

    // Prevent default browser behavior
    event.preventDefault();

    // Show user-friendly error message
    const errorMessage = event.reason?.message || "Terjadi kesalahan tak terduga";

    // Use toast if available, otherwise alert
    if (typeof showToast === "function") {
      showToast(errorMessage, "error");
    } else if (typeof showAlert === "function") {
      showAlert({
        message: errorMessage,
        type: "error",
      });
    } else {
      console.error("Error notification system not available:", errorMessage);
    }
  });

  /**
   * Handle global JavaScript errors
   */
  window.addEventListener("error", function (event) {
    // Ignore script loading errors (handled separately)
    if (event.target !== window) {
      return;
    }

    console.error("Global error:", event.error);
  });

  /**
   * Network status: Online
   */
  window.addEventListener("online", function () {
    if (!isOnline) {
      isOnline = true;
      console.log("Network: Online");

      if (typeof showToast === "function") {
        showToast("Koneksi internet tersambung kembali", "success");
      }

      // Trigger custom event for other parts of app to react
      window.dispatchEvent(new CustomEvent("network:online"));
    }
  });

  /**
   * Network status: Offline
   */
  window.addEventListener("offline", function () {
    if (isOnline) {
      isOnline = false;
      console.warn("Network: Offline");

      if (typeof showToast === "function") {
        showToast("Tidak ada koneksi internet", "error", 5000);
      }

      // Trigger custom event for other parts of app to react
      window.dispatchEvent(new CustomEvent("network:offline"));
    }
  });

  /**
   * Check initial network status on page load
   */
  if (!navigator.onLine) {
    console.warn("Page loaded while offline");
    if (typeof showToast === "function") {
      setTimeout(function () {
        showToast("Tidak ada koneksi internet", "error", 5000);
      }, 1000);
    }
  }

  /**
   * Export network status checker
   */
  window.isNetworkOnline = function () {
    return isOnline;
  };

  console.log("Global error handler initialized");
})();

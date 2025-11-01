document.addEventListener("DOMContentLoaded", function () {
  // Handle logout button
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      const confirmed = await showConfirm({
        title: "Konfirmasi Logout",
        message: "Apakah Anda yakin ingin keluar dari Seller Center?",
        confirmText: "Ya, Keluar",
        cancelText: "Batal",
      });

      if (!confirmed) return;

      try {
        const res = await ajaxGet("/api/auth/logout");
        if (res.ok && res.data.success) {
          window.location.href = "/login";
        }
      } catch (error) {
        console.error("Logout failed:", error);
        await showAlert({
          title: "Logout Gagal",
          message: "Logout gagal. Silakan coba lagi.",
          type: "error",
        });
      }
    });
  }

  // Load navbar balance
  loadNavbarBalance();

  // Listen for balance update events
  document.addEventListener("balanceUpdated", function (e) {
    updateNavbarBalance(e.detail.balance);
  });
});

async function loadNavbarBalance() {
  try {
    const res = await ajaxGet("/api/profile");
    const data = res.data;
    if (data.success && data.data) {
      // Untuk seller, balance ada di data.data.store.balance
      if (data.data.store && data.data.store.balance !== undefined) {
        const balance = data.data.store.balance || 0;
        updateNavbarBalance(balance);
      }
    }
  } catch (err) {
    console.error("Error loading balance:", err);
  }
}

function updateNavbarBalance(balance) {
  const navBalanceElement = document.getElementById("navbar-store-balance");
  if (navBalanceElement) {
    navBalanceElement.textContent = "Rp " + balance.toLocaleString("id-ID");
  }
}

// Global functions untuk update balance dari halaman lain
window.updateNavbarBalance = updateNavbarBalance;
window.refreshNavbarBalance = loadNavbarBalance;

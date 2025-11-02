document.addEventListener("DOMContentLoaded", function () {
  checkAuthStatus();

  // Profile dropdown toggle
  const profileDropdown = document.getElementById("profileDropdown");
  const profileBtn = document.getElementById("profileBtn");
  profileBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    profileDropdown.classList.toggle("active");
  });

  const profileMenu = profileDropdown?.querySelector(".profile-menu");
  profileMenu?.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  document.addEventListener("click", () => {
    profileDropdown?.classList.remove("active");
  });

  const navCart = document.getElementById("navCart");
  navCart?.addEventListener("click", async (e) => {
    e.preventDefault();

    try {
      const res = await ajaxGet("/api/auth/check");
      const data = res.data;

      if (data.success && data.authenticated) {
        window.location.href = "/buyer/cart";
      } else {
        window.location.href = "/login";
      }
    } catch (err) {
      window.location.href = "/login";
    }
  });

  // Logout button
  const logoutBtn = document.getElementById("logoutBtn");
  logoutBtn?.addEventListener("click", async () => {
    const confirmed = await showConfirm({
      title: "Konfirmasi Logout",
      message: "Apakah Anda yakin ingin keluar?",
      confirmText: "Ya, Keluar",
      cancelText: "Batal",
    });

    if (!confirmed) return;

    try {
      const res = await ajaxGet("/api/auth/logout");
      const data = res.data;
      if (data.success) {
        window.location.href = "/login";
      }
    } catch (err) {
      await showAlert({
        title: "Logout Gagal",
        message: "Gagal logout. Silakan coba lagi.",
        type: "error",
      });
    }
  });

  loadCartCount();
  loadNavbarBalance();

  // Listen for balance update events
  document.addEventListener("balanceUpdated", function (e) {
    updateNavbarBalance(e.detail.balance);
  });
});

async function checkAuthStatus() {
  try {
    const res = await ajaxGet("/api/auth/check");
    const data = res.data;
    if (data.success && data.user) {
      document.getElementById("authButtons").style.display = "none";
      document.getElementById("profileDropdown").style.display = "block";
      document.getElementById("profileName").textContent = data.user.name;
      document.getElementById("profileAvatar").textContent = data.user.name.charAt(0).toUpperCase();
      // Update logo link for logged in user
      document.getElementById("logoLink").href = "/buyer/home";
    } else {
      document.getElementById("authButtons").style.display = "flex";
      document.getElementById("profileDropdown").style.display = "none";
      // Keep logo link to home for guest
      document.getElementById("logoLink").href = "/";
    }
  } catch (err) {
    console.error("Error checking auth status:", err);
  }
}

async function loadCartCount() {
  try {
    const res = await ajaxGet("/api/cart/count");
    const data = res.data;
    if (data.success && data.count > 0) {
      const badge = document.getElementById("cartBadge");
      badge.textContent = data.count;
      badge.style.display = "block";
    }
  } catch (err) {
    console.error("Error loading cart count:", err);
  }
}

async function loadNavbarBalance() {
  try {
    const res = await ajaxGet("/api/profile");
    const data = res.data;
    if (data.success && data.data) {
      const balance = data.data.balance || 0;
      updateNavbarBalance(balance);
    }
  } catch (err) {
    if (err.status !== 401) {
      console.error("Error loading balance:", err);
    }
  }
}

function updateNavbarBalance(balance) {
  const navBalanceElement = document.getElementById("navBalance");
  if (navBalanceElement) {
    navBalanceElement.textContent = "Rp " + balance.toLocaleString("id-ID");
  }
}

// Global functions untuk update dari halaman lain
window.updateNavbarBalance = updateNavbarBalance;
window.refreshNavbarBalance = loadNavbarBalance;

// Store auth state globally
let isAuthenticated = false;
let checkoutEnabled = false; // Default to false, will be updated by checkFeatureFlags()

// Run immediately if DOM already loaded, otherwise wait for DOMContentLoaded
function initNavbar() {
  // Initialize auth status first
  checkAuthStatus();
  checkFeatureFlags();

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

  // Cart link - check auth state and feature flag before allowing navigation
  const navCart = document.getElementById("navCart");
  if (navCart) {
    navCart.addEventListener("click", function (e) {
      // Check global auth state
      if (!isAuthenticated) {
        // User not authenticated, prevent and redirect to login
        e.preventDefault();
        window.location.href = "/login";
        return;
      }
      // Check checkout feature flag
      if (!checkoutEnabled) {
        e.preventDefault();
        showAlert({
          title: "Checkout Dinonaktifkan",
          message: "Fitur checkout sedang dinonaktifkan. Silakan hubungi admin untuk informasi lebih lanjut.",
          type: "error",
        });
        return;
      }
      // If authenticated and enabled, allow default navigation to /buyer/cart
    });
  }
  
  // Hide cart icon if checkout is disabled
  updateCartVisibility();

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

  // Don't load cart count here - it will be loaded after feature flag check
  // loadCartCount(); // Moved to checkFeatureFlags()
  loadNavbarBalance();

  // Listen for balance update events
  document.addEventListener("balanceUpdated", function (e) {
    updateNavbarBalance(e.detail.balance);
  });
}

// Initialize immediately if DOM is ready, otherwise wait
if (document.readyState === 'loading') {
  document.addEventListener("DOMContentLoaded", initNavbar);
} else {
  // DOM already loaded, run immediately
  initNavbar();
}

async function checkAuthStatus() {
  try {
    const res = await ajaxGet("/api/auth/check");
    const data = res.data;
    if (data.success && data.user) {
      isAuthenticated = true;
      document.getElementById("authButtons").style.display = "none";
      document.getElementById("profileDropdown").style.display = "block";
      document.getElementById("profileName").textContent = data.user.name;
      document.getElementById("profileAvatar").textContent = data.user.name.charAt(0).toUpperCase();
      // Update logo link for logged in user
      document.getElementById("logoLink").href = "/buyer/home";
    } else {
      isAuthenticated = false;
      document.getElementById("authButtons").style.display = "flex";
      document.getElementById("profileDropdown").style.display = "none";
      // Keep logo link to home for guest
      document.getElementById("logoLink").href = "/";
    }
  } catch (err) {
    isAuthenticated = false;
    console.error("Error checking auth status:", err);
  }
}

async function checkFeatureFlags() {
  try {
    const res = await ajaxGet("/api/feature-flags/me");
    const data = res.data;
    if (data.success && data.data && data.data.checkout_enabled) {
      // Explicitly check if is_enabled is false (not just undefined/null)
      // If is_enabled is explicitly false, use false; otherwise default to true
      const flagData = data.data.checkout_enabled;
      checkoutEnabled = flagData.hasOwnProperty('is_enabled') ? flagData.is_enabled : true;
      
      console.log("[FeatureFlags] Checkout enabled:", checkoutEnabled, "Source:", flagData.source || 'unknown');
      
      updateCartVisibility();
      // Load cart count after feature flag check is done
      if (checkoutEnabled) {
        await loadCartCount();
        // Dispatch event to notify other scripts that checkout is enabled
        window.dispatchEvent(new CustomEvent('checkoutEnabled', { detail: { enabled: true } }));
      } else {
        // Hide cart badge when disabled
        const badge = document.getElementById("cartBadge");
        if (badge) {
          badge.style.display = "none";
        }
        // Dispatch event to notify that checkout is disabled
        window.dispatchEvent(new CustomEvent('checkoutEnabled', { detail: { enabled: false, reason: flagData.reason, source: flagData.source } }));
      }
    } else {
      // If API call fails or returns unexpected data, default to enabled
      console.warn("[FeatureFlags] Invalid response, defaulting to enabled");
      checkoutEnabled = true;
      updateCartVisibility();
      await loadCartCount();
      window.dispatchEvent(new CustomEvent('checkoutEnabled', { detail: { enabled: true } }));
    }
  } catch (err) {
    console.error("[FeatureFlags] Error loading feature flags:", err);
    checkoutEnabled = true; // Default to enabled if error
    updateCartVisibility();
    await loadCartCount();
    window.dispatchEvent(new CustomEvent('checkoutEnabled', { detail: { enabled: true } }));
  }
}

function updateCartVisibility() {
  const navCart = document.getElementById("navCart");
  if (navCart) {
    if (!checkoutEnabled) {
      navCart.style.display = "none";
      navCart.style.visibility = "hidden";
      navCart.style.opacity = "0";
      navCart.setAttribute("aria-hidden", "true");
      // Hide badge when cart is disabled
      const badge = document.getElementById("cartBadge");
      if (badge) {
        badge.style.display = "none";
      }
    } else {
      // Show cart if enabled - remove inline style to use CSS
      navCart.style.display = "";
      navCart.style.visibility = "";
      navCart.style.opacity = "";
      navCart.removeAttribute("aria-hidden");
      // Cart count will be loaded by loadCartCount() after feature flag check
    }
  }
}

// Also update on window load as fallback
window.addEventListener("load", function() {
  if (typeof checkoutEnabled !== 'undefined') {
    updateCartVisibility();
  }
});

async function loadCartCount() {
  const badge = document.getElementById("cartBadge");
  if (!badge) {
    console.warn("Cart badge element not found");
    return;
  }
  
  if (!checkoutEnabled) {
    // Hide badge if checkout is disabled
    badge.style.display = "none";
    return;
  }
  
  try {
    const res = await ajaxGet("/api/cart/count");
    const data = res.data;
    if (data.success && typeof data.count === 'number') {
      const count = data.count || 0;
      if (count > 0) {
        badge.textContent = count;
        badge.style.display = "block";
        console.log("[Navbar] Cart badge updated:", count);
      } else {
        // Hide badge if count is 0
        badge.style.display = "none";
        console.log("[Navbar] Cart badge hidden (count is 0)");
      }
    } else {
      // Hide badge if response is invalid
      console.warn("[Navbar] Invalid cart count response:", data);
      badge.style.display = "none";
    }
  } catch (err) {
    console.error("Error loading cart count:", err);
    // Hide badge on error
    badge.style.display = "none";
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
window.updateCartBadge = loadCartCount; // Allow other pages to update cart badge
window.refreshCartCount = loadCartCount; // Alias for consistency
window.getCheckoutEnabled = () => checkoutEnabled; // Expose checkoutEnabled state

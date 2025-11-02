// Top-up Modal Functionality
document.addEventListener("DOMContentLoaded", function () {
  const topupModal = document.getElementById("topupModal");
  const navBalance = document.getElementById("navBalance");
  const balanceDisplay = document.getElementById("balanceDisplay");
  const topupModalClose = document.getElementById("topupModalClose");
  const topupModalCancel = document.getElementById("topupModalCancel");
  const topupModalSubmit = document.getElementById("topupModalSubmit");
  const topupAmount = document.getElementById("topupAmount");
  const quickAmountBtns = document.querySelectorAll(".quick-amount");

  // Open modal when balance is clicked
  function openTopupModal() {
    // Check if user is authenticated
    // Use global isAuthenticated variable if available (set by buyer_navbar.js)
    let authenticated = false;

    if (typeof isAuthenticated !== "undefined") {
      authenticated = isAuthenticated;
    } else {
      // Fallback: check if profile dropdown is visible
      const profileDropdown = document.getElementById("profileDropdown");
      authenticated = profileDropdown && profileDropdown.style.display === "block";
    }

    if (!authenticated) {
      // User not authenticated, redirect to login
      window.location.href = "/login";
      return;
    }

    // User is authenticated, open the modal
    if (topupModal) {
      topupModal.style.display = "flex";
      setTimeout(() => topupModal.classList.add("active"), 10);
    }
    if (topupAmount) {
      topupAmount.value = "";
    }
    quickAmountBtns.forEach((btn) => btn.classList.remove("selected"));
  }

  if (navBalance) {
    navBalance.addEventListener("click", openTopupModal);
  }
  if (balanceDisplay) {
    balanceDisplay.addEventListener("click", openTopupModal);
  }

  // Close modal
  function closeTopupModal() {
    topupModal.classList.remove("active");
    setTimeout(() => (topupModal.style.display = "none"), 300);
  }

  topupModalClose?.addEventListener("click", closeTopupModal);
  topupModalCancel?.addEventListener("click", closeTopupModal);

  // Close on backdrop click
  topupModal?.addEventListener("click", function (e) {
    if (e.target === topupModal) {
      closeTopupModal();
    }
  });

  // Close on Escape key
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && topupModal.classList.contains("active")) {
      closeTopupModal();
    }
  });

  // Quick amount selection
  quickAmountBtns.forEach((btn) => {
    btn.addEventListener("click", function () {
      quickAmountBtns.forEach((b) => b.classList.remove("selected"));
      this.classList.add("selected");
      topupAmount.value = this.dataset.amount;
    });
  });

  // Clear selection when typing manually
  topupAmount?.addEventListener("input", function () {
    quickAmountBtns.forEach((btn) => btn.classList.remove("selected"));
  });

  // Submit top-up
  topupModalSubmit?.addEventListener("click", async function () {
    const amount = parseInt(topupAmount.value);

    // Validation
    if (!amount || isNaN(amount)) {
      await showAlert({
        title: "Input Tidak Valid",
        message: "Masukkan jumlah top-up yang valid",
        type: "error",
      });
      return;
    }

    if (amount < 10000) {
      await showAlert({
        title: "Jumlah Terlalu Kecil",
        message: "Minimal top-up adalah Rp 10.000",
        type: "warning",
      });
      return;
    }

    if (amount > 10000000) {
      await showAlert({
        title: "Jumlah Terlalu Besar",
        message: "Maksimal top-up adalah Rp 10.000.000",
        type: "warning",
      });
      return;
    }

    // Confirmation before top-up
    const confirmed = await showConfirm({
      title: "Konfirmasi Top-up",
      message: `Anda akan menambahkan saldo sebesar Rp ${amount.toLocaleString("id-ID")}`,
      details: "Pastikan jumlah yang dimasukkan sudah benar",
      confirmText: "Ya, Top-up Sekarang",
      cancelText: "Batal",
    });

    if (!confirmed) {
      return;
    }

    try {
      // Disable button and show loading
      topupModalSubmit.disabled = true;
      topupModalSubmit.textContent = "Memproses...";

      const res = await ajaxPost("/api/buyer/topup", { amount });
      const data = res.data;

      if (data.success) {
        // Update navbar balance
        if (typeof updateNavbarBalance === "function") {
          updateNavbarBalance(data.balance);
        }

        // Dispatch balance update event for other components
        document.dispatchEvent(
          new CustomEvent("balanceUpdated", {
            detail: { balance: data.balance },
          })
        );

        // Show success message
        await showAlert({
          title: "Top-up Berhasil",
          message: "Saldo Anda telah berhasil ditambahkan",
          type: "success",
        });

        // Close modal
        closeTopupModal();
      } else {
        await showAlert({
          title: "Top-up Gagal",
          message: data.message || "Gagal melakukan top-up",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Top-up error:", err);
      await showAlert({
        title: "Terjadi Kesalahan",
        message: "Terjadi kesalahan saat melakukan top-up. Silakan coba lagi.",
        type: "error",
      });
    } finally {
      // Re-enable button
      topupModalSubmit.disabled = false;
      topupModalSubmit.textContent = "Top-up Sekarang";
    }
  });

  // Allow Enter key to submit
  topupAmount?.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      topupModalSubmit.click();
    }
  });
});

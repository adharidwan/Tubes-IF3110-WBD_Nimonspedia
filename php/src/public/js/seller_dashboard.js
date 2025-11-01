let storeData = null;

document.addEventListener("DOMContentLoaded", () => {
  loadDashboardData();
  initializeEventListeners();
});

function initializeEventListeners() {
  // Store info edit/cancel buttons
  document.getElementById("btnEditStoreInfo")?.addEventListener("click", enableStoreEdit);
  document.getElementById("btnCancelStoreEdit")?.addEventListener("click", cancelStoreEdit);
  document.getElementById("editStoreForm")?.addEventListener("submit", handleStoreSubmit);

  // Export data button
  document.getElementById("btnExportData")?.addEventListener("click", handleExportData);
}

async function loadDashboardData() {
  try {
    const res = await ajaxGet("/api/seller/dashboard");

    if (res.status === 403 || res.status === 401) {
      window.location.href = "/login";
      return;
    }

    if (res.ok && res.data.success) {
      storeData = res.data.data;
      updateDashboardUI(res.data.data);
    } else {
      throw new Error(res.data.message);
    }
  } catch (error) {
    console.error("Gagal memuat data dashboard:", error);
    if (typeof showErrorMessage === "function") {
      showErrorMessage("Gagal memuat data dashboard");
    }
  }
}

function updateDashboardUI(data) {
  // Helper format Rupiah
  const formatRupiah = (number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(number);
  };

  // Update Navbar Balance
  const navBalance = document.getElementById("navbar-store-balance");
  if (navBalance) {
    navBalance.textContent = `Balance: ${formatRupiah(data.store_info.balance)}`;
  }

  // Update Header Dashboard
  const storeName = document.getElementById("dashboard-store-name");
  if (storeName) {
    storeName.textContent = `Selamat datang, ${data.store_info.store_name}!`;
  }

  // Update Store Info Display
  const displayStoreName = document.getElementById("display-store-name");
  if (displayStoreName) {
    displayStoreName.textContent = data.store_info.store_name || "-";
  }

  const displayBalance = document.getElementById("display-store-balance");
  if (displayBalance) {
    displayBalance.textContent = formatRupiah(data.store_info.balance || 0);
  }

  const descElement = document.getElementById("display-store-description");
  if (descElement) {
    descElement.innerHTML = data.store_info.store_description || "<em>Belum ada deskripsi</em>";
  }

  // Update Stat Cards
  const statTotalProducts = document.getElementById("stat-total-products");
  if (statTotalProducts) {
    statTotalProducts.textContent = data.stats.total_products;
  }

  const statPendingOrders = document.getElementById("stat-pending-orders");
  if (statPendingOrders) {
    statPendingOrders.textContent = data.stats.pending_orders;
  }

  const statLowStock = document.getElementById("stat-low-stock");
  if (statLowStock) {
    statLowStock.textContent = data.stats.low_stock;
  }

  const statTotalRevenue = document.getElementById("stat-total-revenue");
  if (statTotalRevenue) {
    statTotalRevenue.textContent = formatRupiah(data.stats.total_revenue);
  }
}

function enableStoreEdit() {
  if (!storeData) return;

  // Populate edit form
  document.getElementById("edit_store_name").value = storeData.store_info.store_name || "";
  document.getElementById("edit_store_description").value = storeData.store_info.store_description || "";

  // Toggle display/edit mode
  document.getElementById("storeInfoDisplay").style.display = "none";
  document.getElementById("storeInfoEdit").style.display = "block";
  document.getElementById("btnEditStoreInfo").style.display = "none";
}

function cancelStoreEdit() {
  // Clear any errors
  clearStoreErrors();

  // Toggle display/edit mode
  document.getElementById("storeInfoDisplay").style.display = "block";
  document.getElementById("storeInfoEdit").style.display = "none";
  document.getElementById("btnEditStoreInfo").style.display = "inline-block";
}

async function handleStoreSubmit(e) {
  e.preventDefault();
  clearStoreErrors();

  const storeName = document.getElementById("edit_store_name").value.trim();
  const storeDescription = document.getElementById("edit_store_description").value.trim();

  // Client-side validation
  let hasError = false;

  if (!storeName) {
    showStoreFieldError("edit_store_name", "Nama toko tidak boleh kosong");
    hasError = true;
  } else if (storeName.length > 100) {
    showStoreFieldError("edit_store_name", "Nama toko maksimal 100 karakter");
    hasError = true;
  }

  if (!storeDescription) {
    showStoreFieldError("edit_store_description", "Deskripsi toko tidak boleh kosong");
    hasError = true;
  }

  if (hasError) return;

  const btn = document.getElementById("btnSaveStoreInfo");
  const btnText = btn.querySelector(".btn-text");
  const originalText = btnText.textContent;
  btn.disabled = true;
  btnText.textContent = "Menyimpan...";

  try {
    const res = await ajaxPost("/api/profile/store", {
      store_name: storeName,
      store_description: storeDescription,
    });

    const result = res.data;

    if (result.success) {
      if (typeof showSuccessMessage === "function") {
        showSuccessMessage("Informasi toko berhasil diperbarui");
      }

      // Reload dashboard data
      await loadDashboardData();

      // Exit edit mode
      cancelStoreEdit();
    } else {
      if (result.errors) {
        Object.keys(result.errors).forEach((field) => {
          showStoreFieldError(field, result.errors[field]);
        });
      } else {
        const errorMsg = result.message || "Gagal memperbarui informasi toko";
        if (typeof showErrorMessage === "function") {
          showErrorMessage(errorMsg);
        }
      }
    }
  } catch (err) {
    console.error("Error updating store:", err);
    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : err.message.includes("timeout")
      ? "Permintaan timeout"
      : "Terjadi kesalahan saat memperbarui toko";

    if (typeof showErrorMessage === "function") {
      showErrorMessage(errorMessage);
    }
  } finally {
    btn.disabled = false;
    btnText.textContent = originalText;
  }
}

function showStoreFieldError(field, message) {
  const errorElement = document.getElementById(`${field}-error`);
  if (errorElement) {
    errorElement.textContent = message;
  }
}

function clearStoreErrors() {
  document.querySelectorAll("#storeInfoEdit .form-error").forEach((el) => {
    el.textContent = "";
  });
}

async function handleExportData() {
  const btn = document.getElementById("btnExportData");
  const originalText = btn.innerHTML;

  try {
    btn.disabled = true;
    btn.innerHTML = "<span>Mengunduh...</span>";

    // Create a temporary link to trigger download
    const link = document.createElement("a");
    link.href = "/api/seller/export";
    link.download = "store_performance_" + new Date().toISOString().split("T")[0] + ".csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Show success message
    setTimeout(() => {
      if (typeof showSuccessMessage === "function") {
        showSuccessMessage("Data berhasil diexport!");
      }
      btn.disabled = false;
      btn.innerHTML = originalText;
    }, 1000);
  } catch (error) {
    console.error("Error exporting data:", error);
    if (typeof showErrorMessage === "function") {
      showErrorMessage("Gagal mengexport data");
    }
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

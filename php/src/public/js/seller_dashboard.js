document.addEventListener("DOMContentLoaded", () => {
  loadDashboardData();
});

async function loadDashboardData() {
  try {
    const res = await ajaxGet("/api/seller/dashboard");

    if (res.status === 403 || res.status === 401) {
      window.location.href = "/login";
      return;
    }

    if (res.ok && res.data.success) {
      updateDashboardUI(res.data.data);
    } else {
      throw new Error(res.data.message);
    }
  } catch (error) {
    console.error("Gagal memuat data dashboard:", error);
    // Tampilkan error di UI jika perlu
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

  // Update Stat Cards
  document.getElementById("stat-total-products").textContent = data.stats.total_products;
  document.getElementById("stat-pending-orders").textContent = data.stats.pending_orders;
  document.getElementById("stat-low-stock").textContent = data.stats.low_stock;
  document.getElementById("stat-total-revenue").textContent = formatRupiah(data.stats.total_revenue);
}

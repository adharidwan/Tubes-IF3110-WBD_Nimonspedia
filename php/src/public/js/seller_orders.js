document.addEventListener("DOMContentLoaded", () => {
  // Tandai link navbar aktif
  document.querySelector('.seller-nav-links a[href="/seller/orders"]').classList.add("active");

  // Elemen Global
  const orderList = document.getElementById("orderList");
  const searchInput = document.getElementById("searchInput");
  const filterTabs = document.getElementById("filterTabs");
  const notification = document.getElementById("notification");
  const paginationContainer = document.getElementById("pagination");
  const itemsPerPageSelect = document.getElementById("itemsPerPage");

  // Elemen Modal Detail
  const detailModal = document.getElementById("detailModal");
  const detailModalBody = document.getElementById("detailModalBody");
  const closeDetailModalBtn = document.getElementById("closeDetailModalBtn");
  const closeDetailModalBtnFooter = document.getElementById("closeDetailModalBtnFooter");

  // Elemen Modal Reject
  const rejectModal = document.getElementById("rejectModal");
  const rejectForm = document.getElementById("rejectForm");
  const closeRejectModalBtn = document.getElementById("closeRejectModalBtn");
  const cancelRejectBtn = document.getElementById("cancelRejectBtn");
  const confirmRejectBtn = document.getElementById("confirmRejectBtn");

  // Elemen Modal Ship
  const shipModal = document.getElementById("shipModal");
  const shipForm = document.getElementById("shipForm");
  const closeShipModalBtn = document.getElementById("closeShipModalBtn");
  const cancelShipBtn = document.getElementById("cancelShipBtn");
  const confirmShipBtn = document.getElementById("confirmShipBtn");
  const deliveryTimeInput = document.getElementById("delivery_time");

  let currentFilterStatus = "";
  let currentSearchTerm = "";
  let currentOrderId = null;
  let debounceTimer;
  let currentPage = 1;
  let itemsPerPage = 12;

  // --- Helper Functions ---
  const formatRupiah = (number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(number);
  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  function showNotification(message, isError = false) {
    notification.textContent = message;
    notification.className = isError ? "alert-error" : "alert-success";
    notification.classList.add("show");
    setTimeout(() => {
      notification.classList.remove("show");
    }, 3000);
  }

  // Set minimal tanggal untuk input date (hari ini)
  function setMinDeliveryDate() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    deliveryTimeInput.min = `${yyyy}-${mm}-${dd}`;
  }

  // Fetch Orders
  async function fetchOrders() {
    let apiUrl = `/api/seller/orders?status=${currentFilterStatus}&search=${encodeURIComponent(
      currentSearchTerm
    )}&page=${currentPage}&limit=${itemsPerPage}`;

    try {
      orderList.innerHTML = '<div class="empty-state">Memuat pesanan...</div>';
      paginationContainer.innerHTML = "";

      const res = await ajaxGet(apiUrl);
      if (res.status === 403 || res.status === 401) window.location.href = "/login";

      if (res.ok && res.data.success) {
        renderOrderList(res.data.data);
        if (res.data.pagination) {
          renderPagination(res.data.pagination);
        }
      } else {
        throw new Error(res.data.message);
      }
    } catch (error) {
      console.error("Gagal fetch orders:", error);

      const errorMessage = error.message.includes("Network")
        ? "Tidak ada koneksi internet"
        : error.message.includes("timeout")
        ? "Permintaan timeout"
        : "Gagal memuat pesanan";

      orderList.innerHTML = `<div class="empty-state">${errorMessage}</div>`;
      paginationContainer.innerHTML = "";
    }
  }

  // Render Order List
  function renderOrderList(orders) {
    if (orders.length === 0) {
      // Empty state dengan pesan yang lebih spesifik berdasarkan filter
      let emptyMessage = "Tidak ada pesanan ditemukan.";
      if (currentFilterStatus === "waiting_approval") {
        emptyMessage = "Tidak ada pesanan yang menunggu persetujuan.";
      } else if (currentFilterStatus === "approved") {
        emptyMessage = "Tidak ada pesanan yang sedang disetujui.";
      } else if (currentFilterStatus === "on_delivery") {
        emptyMessage = "Tidak ada pesanan yang sedang dikirim.";
      } else if (currentFilterStatus === "received") {
        emptyMessage = "Tidak ada pesanan yang sudah selesai.";
      } else if (currentFilterStatus === "rejected") {
        emptyMessage = "Tidak ada pesanan yang ditolak.";
      }

      if (currentSearchTerm) {
        emptyMessage = `Tidak ada pesanan yang cocok dengan pencarian "${currentSearchTerm}".`;
      }

      orderList.innerHTML = `<div class="empty-state">${emptyMessage}</div>`;
      return;
    }

    orderList.innerHTML = "";
    orders.forEach((order) => {
      // Format daftar produk secara singkat
      let productSummary = "";
      if (order.products && order.products.length > 0) {
        const productTexts = order.products.map((p) => `${p.product_name} (${p.quantity}x)`);
        if (productTexts.length <= 2) {
          productSummary = productTexts.join(", ");
        } else {
          productSummary = `${productTexts.slice(0, 2).join(", ")}, +${productTexts.length - 2} lainnya`;
        }
      }

      const card = document.createElement("div");
      card.className = "order-card";
      card.innerHTML = `
                <div class="order-card-header">
                    <div class="order-card-header-info">
                        <span>Order ID: <strong>#${order.order_id}</strong></span>
                        <span>${formatDate(order.created_at)}</span>
                    </div>
                    <span class="status-badge ${order.status}">${order.status.replace("_", " ")}</span>
                </div>
                <div class="order-card-body">
                    <div class="order-card-left">
                        <div class="order-card-buyer">
                            <span>Pembeli:</span>
                            <strong>${order.buyer_name}</strong>
                        </div>
                        ${
                          productSummary
                            ? `<div class="order-card-products">
                            <span>Produk:</span>
                            <span>${productSummary}</span>
                        </div>`
                            : ""
                        }
                    </div>
                    <div class="order-card-total">
                        <span>Total Harga:</span>
                        <strong>${formatRupiah(order.total_price)}</strong>
                    </div>
                </div>
                <div class="order-card-actions">
                    <button class="btn btn-secondary btn-detail" data-id="${order.order_id}">Lihat Detail</button>
                    ${renderActionButtons(order)}
                </div>
            `;
      orderList.appendChild(card);
    });
  }

  // Render Tombol Aksi berdasarkan status
  function renderActionButtons(order) {
    let buttons = "";
    if (order.status === "waiting_approval") {
      buttons = `
                <button class="btn btn-danger btn-reject" data-id="${order.order_id}">Tolak</button>
                <button class="btn btn-primary btn-approve" data-id="${order.order_id}">Setujui</button>
            `;
    } else if (order.status === "approved") {
      buttons = `
                <button class="btn btn-primary btn-ship" data-id="${order.order_id}">Kirim Barang</button>
            `;
    }
    return buttons;
  }

  // --- Modal Handlers ---

  // Buka Modal Detail
  async function openDetailModal(orderId) {
    currentOrderId = orderId;
    detailModalBody.innerHTML = "Memuat detail...";
    detailModal.classList.add("show");

    try {
      const res = await ajaxGet(`/api/seller/orders/${orderId}`);
      if (res.status === 403 || res.status === 401) window.location.href = "/login";

      if (res.ok && res.data.success) {
        renderOrderDetail(res.data.data);
      } else {
        throw new Error(res.data.message);
      }
    } catch (error) {
      detailModalBody.innerHTML = "Gagal memuat detail.";
    }
  }

  // Render isi Modal Detail
  function renderOrderDetail(order) {
    let itemsHtml = order.items
      .map(
        (item) => `
            <div class="order-item">
                <img src="${item.main_image_path || "https://placehold.co/60x60/e2e8f0/adb5bd?text=N/A"}" alt="${
          item.product_name
        }">
                <div class="order-item-info">
                    <strong>${item.product_name}</strong>
                    <span>${item.quantity} x ${formatRupiah(item.price_at_order)}</span>
                </div>
                <div class="order-item-price">
                    <strong>${formatRupiah(item.subtotal)}</strong>
                </div>
            </div>
        `
      )
      .join("");

    // Status History
    let statusHistory = [];

    if (order.created_at) {
      statusHistory.push({
        label: "Pesanan Dibuat",
        date: formatDate(order.created_at),
        status: "waiting_approval",
      });
    }

    if (order.status === "rejected" && order.confirmed_at) {
      statusHistory.push({
        label: "Ditolak",
        date: formatDate(order.confirmed_at),
        status: "rejected",
      });
    } else if (order.confirmed_at) {
      statusHistory.push({
        label: "Disetujui",
        date: formatDate(order.confirmed_at),
        status: "approved",
      });
    }

    if (order.delivery_time && order.status !== "rejected") {
      statusHistory.push({
        label: "Sedang Dikirim",
        date: `Estimasi tiba: ${new Date(order.delivery_time).toLocaleDateString("id-ID", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        })}`,
        status: "on_delivery",
      });
    }

    if (order.received_at) {
      statusHistory.push({
        label: "Diterima Pembeli",
        date: formatDate(order.received_at),
        status: "received",
      });
    }

    let statusHistoryHtml = statusHistory
      .map(
        (history) => `
      <div class="status-history-item">
        <div class="status-history-dot"></div>
        <div class="status-history-content">
          <strong>${history.label}</strong>
          <span>${history.date}</span>
        </div>
      </div>
    `
      )
      .join("");

    detailModalBody.innerHTML = `
            <div class="order-detail-grid">
                <div><strong>Pembeli:</strong> <span>${order.buyer_name} (${order.buyer_email})</span></div>
                <div><strong>Status:</strong> <span class="status-badge ${order.status}">${order.status.replace(
      "_",
      " "
    )}</span></div>
                <div class="full-width"><strong>Alamat Pengiriman:</strong> <p>${order.shipping_address}</p></div>
                <div><strong>Total Harga:</strong> <span>${formatRupiah(order.total_price)}</span></div>
                ${
                  order.reject_reason
                    ? `<div class="full-width"><strong>Alasan Ditolak:</strong> <p style="color: #dc2626;">${order.reject_reason}</p></div>`
                    : ""
                }
            </div>
            
            <div class="status-history-section">
                <h3>Riwayat Status</h3>
                <div class="status-history-timeline">
                    ${statusHistoryHtml}
                </div>
            </div>
            
            <div class="order-items-list">
                <h3>Produk Dipesan</h3>
                ${itemsHtml}
            </div>
        `;
  }

  // Render Pagination
  function renderPagination(pagination) {
    if (!pagination || pagination.total_pages <= 1) {
      paginationContainer.innerHTML = "";
      return;
    }

    paginationContainer.innerHTML = "";

    // Previous Button
    const prevBtn = document.createElement("button");
    prevBtn.textContent = "Previous";
    prevBtn.className = "pagination-arrow";
    prevBtn.disabled = !pagination.has_prev;
    prevBtn.onclick = () => {
      if (pagination.has_prev) {
        currentPage--;
        fetchOrders();
      }
    };
    paginationContainer.appendChild(prevBtn);

    // Page Numbers
    const currentPageNum = parseInt(pagination.current_page);
    const totalPages = parseInt(pagination.total_pages);

    // Always show first page
    if (currentPageNum > 3) {
      paginationContainer.appendChild(createPageButton(1, pagination));
      if (currentPageNum > 4) {
        const dots = document.createElement("span");
        dots.className = "pagination-dots";
        dots.textContent = "...";
        paginationContainer.appendChild(dots);
      }
    }

    // Show pages around current page
    for (let i = Math.max(1, currentPageNum - 2); i <= Math.min(totalPages, currentPageNum + 2); i++) {
      paginationContainer.appendChild(createPageButton(i, pagination));
    }

    // Always show last page
    if (currentPageNum < totalPages - 2) {
      if (currentPageNum < totalPages - 3) {
        const dots = document.createElement("span");
        dots.className = "pagination-dots";
        dots.textContent = "...";
        paginationContainer.appendChild(dots);
      }
      paginationContainer.appendChild(createPageButton(totalPages, pagination));
    }

    // Next Button
    const nextBtn = document.createElement("button");
    nextBtn.textContent = "Next";
    nextBtn.className = "pagination-arrow";
    nextBtn.disabled = !pagination.has_next;
    nextBtn.onclick = () => {
      if (pagination.has_next) {
        currentPage++;
        fetchOrders();
      }
    };
    paginationContainer.appendChild(nextBtn);
  }

  // Create Page Button
  function createPageButton(pageNum, pagination) {
    const btn = document.createElement("button");
    btn.textContent = pageNum;
    btn.className = parseInt(pagination.current_page) === pageNum ? "active" : "";
    btn.onclick = () => {
      currentPage = pageNum;
      fetchOrders();
    };
    return btn;
  }

  // Buka Modal Reject
  function openRejectModal(orderId) {
    currentOrderId = orderId;
    rejectForm.reset();
    rejectModal.classList.add("show");
  }

  // Buka Modal Ship
  function openShipModal(orderId) {
    currentOrderId = orderId;
    shipForm.reset();
    setMinDeliveryDate();
    shipModal.classList.add("show");
  }

  // Tutup Semua Modal
  function closeModals() {
    detailModal.classList.remove("show");
    rejectModal.classList.remove("show");
    shipModal.classList.remove("show");
    currentOrderId = null;
  }

  // --- API Call Functions (Actions) ---

  async function handleApprove(orderId) {
    const confirmed = await showConfirm({
      title: "Setujui Pesanan",
      message: "Apakah Anda yakin ingin menyetujui pesanan ini?",
      details: "Setelah disetujui, pesanan akan diproses dan siap untuk dikirim.",
      confirmText: "Ya, Setujui",
      cancelText: "Batal",
      type: "primary",
    });

    if (!confirmed) return;

    try {
      const res = await ajaxPost(`/api/seller/orders/${orderId}/approve`);

      showNotification(res.data.message, !res.ok || !res.data.success);
      if (res.ok && res.data.success) fetchOrders();
    } catch (error) {
      showNotification("Error: " + error.message, true);
    }
  }

  async function handleReject(e) {
    e.preventDefault();
    const reason = document.getElementById("reject_reason").value;
    if (!reason) {
      showNotification("Alasan penolakan wajib diisi", true);
      return;
    }

    confirmRejectBtn.disabled = true;
    confirmRejectBtn.textContent = "Memproses...";

    try {
      const res = await ajaxPost(`/api/seller/orders/${currentOrderId}/reject`, { reason: reason });

      showNotification(res.data.message, !res.ok || !res.data.success);
      if (res.ok && res.data.success) {
        closeModals();
        fetchOrders();
      }
    } catch (error) {
      showNotification("Error: " + error.message, true);
    } finally {
      confirmRejectBtn.disabled = false;
      confirmRejectBtn.textContent = "Tolak Pesanan";
    }
  }

  async function handleShip(e) {
    e.preventDefault();
    const delivery_time = deliveryTimeInput.value;
    if (!delivery_time) {
      showNotification("Estimasi waktu tiba wajib diisi", true);
      return;
    }

    confirmShipBtn.disabled = true;
    confirmShipBtn.textContent = "Mengirim...";

    try {
      const res = await ajaxPost(`/api/seller/orders/${currentOrderId}/ship`, { delivery_time: delivery_time });

      showNotification(res.data.message, !res.ok || !res.data.success);
      if (res.ok && res.data.success) {
        closeModals();
        fetchOrders();
      }
    } catch (error) {
      showNotification("Error: " + error.message, true);
    } finally {
      confirmShipBtn.disabled = false;
      confirmShipBtn.textContent = "Kirim";
    }
  }

  // --- Event Listeners ---

  // Items Per Page Change
  itemsPerPageSelect.addEventListener("change", () => {
    itemsPerPage = parseInt(itemsPerPageSelect.value);
    currentPage = 1;
    fetchOrders();
  });

  // Filter Tabs
  filterTabs.addEventListener("click", (e) => {
    if (e.target.classList.contains("filter-tab")) {
      filterTabs.querySelector(".active").classList.remove("active");
      e.target.classList.add("active");
      currentFilterStatus = e.target.dataset.status;
      currentPage = 1;
      fetchOrders();
    }
  });

  // Search (Debounce)
  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      currentSearchTerm = searchInput.value;
      currentPage = 1;
      fetchOrders();
    }, 500);
  });

  // Tombol Aksi (Event Delegation)
  orderList.addEventListener("click", (e) => {
    const target = e.target;
    const orderId = target.dataset.id;

    if (target.classList.contains("btn-detail")) {
      openDetailModal(orderId);
    } else if (target.classList.contains("btn-approve")) {
      handleApprove(orderId);
    } else if (target.classList.contains("btn-reject")) {
      openRejectModal(orderId);
    } else if (target.classList.contains("btn-ship")) {
      openShipModal(orderId);
    }
  });

  // Penutup Modal
  closeDetailModalBtn.onclick = closeModals;
  closeDetailModalBtnFooter.onclick = closeModals;
  closeRejectModalBtn.onclick = closeModals;
  cancelRejectBtn.onclick = closeModals;
  closeShipModalBtn.onclick = closeModals;
  cancelShipBtn.onclick = closeModals;

  window.onclick = (e) => {
    if (e.target == detailModal || e.target == rejectModal || e.target == shipModal) {
      closeModals();
    }
  };

  // Form Submit Modal
  rejectForm.addEventListener("submit", handleReject);
  shipForm.addEventListener("submit", handleShip);

  // Inisialisasi
  fetchOrders();
});

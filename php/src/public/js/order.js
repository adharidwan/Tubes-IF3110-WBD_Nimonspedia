let allOrders = [];
let currentFilter = "";
const reviewModal = document.getElementById("reviewModal");
const reviewFormModal = document.getElementById("reviewFormModal");
const reviewOrderIdInput = document.getElementById("reviewOrderIdModal");
const reviewProductIdInput = document.getElementById("reviewProductId");
const reviewRatingInput = document.getElementById("reviewRatingInput");
const reviewContentInput = document.getElementById("reviewContentInput");
const reviewProductName = document.getElementById("reviewProductName");
const reviewSubmitBtn = document.getElementById("reviewSubmitBtn");

const reviewPhotosInput = document.getElementById("reviewPhotosInput");
const reviewPhotosPreview = document.getElementById("reviewPhotosPreview");

async function loadOrders() {
  try {
    const res = await ajaxGet("/api/buyer/orders");

    if (res.ok && res.data.success) {
      allOrders = res.data.data;
      filterOrders(currentFilter);
    } else {
      showEmpty();
    }
  } catch (err) {
    console.error("Error loading orders:", err);

    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : err.message.includes("timeout")
      ? "Permintaan timeout"
      : "Gagal memuat pesanan";

    document.getElementById("ordersList").innerHTML = `<p class="loading-text">${errorMessage}</p>`;
  }
}

function filterOrders(status) {
  currentFilter = status;

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.remove("active");
    if (btn.dataset.status === status) {
      btn.classList.add("active");
    }
  });

  const filtered = status ? allOrders.filter((o) => o.status === status) : allOrders;

  if (filtered.length === 0) {
    showEmpty();
  } else {
    renderOrders(filtered);
  }
}

function renderOrders(orders) {
  const container = document.getElementById("ordersList");
  container.innerHTML = "";

  orders.forEach((order) => {
    const card = document.createElement("div");
    card.className = "order-card";
    card.onclick = () => showOrderDetail(order.order_id);

    const statusClass = `status-${order.status.replace("_", "-")}`;
    const statusText = getStatusText(order.status);
    const orderDate = new Date(order.created_at).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    let itemsHtml = "";
    const displayItems = order.items.slice(0, 2);

    displayItems.forEach((item) => {
      itemsHtml += `
                <div class="order-item">
                    <img src="${item.main_image_path || "/image/logo.png"}" alt="${
        item.product_name
      }" class="item-image" onerror="this.src='/image/logo.png'">
                    <div class="item-details">
                        <div class="item-name">${item.product_name}</div>
                        <div class="item-qty-price">${item.quantity}x Rp ${parseInt(item.price_at_order).toLocaleString(
        "id-ID"
      )}</div>
                    </div>
                </div>
            `;
    });

    if (order.items.length > 2) {
      itemsHtml += `<div class="more-items-text">+${order.items.length - 2} produk lainnya</div>`;
    }

    card.innerHTML = `
            <div class="order-header">
                <div class="order-info">
                    <div class="order-id">${order.order_id}</div>
                    <div class="order-store">${order.store_name}</div>
                    <div class="order-date">${orderDate}</div>
                </div>
                <div class="order-status ${statusClass}">${statusText}</div>
            </div>
            <div class="order-items">
                ${itemsHtml}
            </div>
            <div class="order-footer">
                <div class="order-total">Rp ${parseInt(order.total_price).toLocaleString("id-ID")}</div>
                <button class="btn-detail" onclick="event.stopPropagation(); showOrderDetail(${
                  order.order_id
                })">Lihat Detail</button>
            </div>
        `;

    container.appendChild(card);
  });
}

async function showOrderDetail(orderId) {
  const modal = document.getElementById("orderDetailModal");
  const content = document.getElementById("orderDetailContent");

  modal.classList.add("active");
  content.innerHTML = '<p class="loading-text">Memuat detail...</p>';

  try {
    const res = await ajaxGet(`/api/buyer/orders/${orderId}`);

    if (res.ok && res.data.success) {
      renderOrderDetail(res.data.data);
    } else {
      content.innerHTML = '<p class="loading-text">Gagal memuat detail</p>';
    }
  } catch (err) {
    console.error("Error loading order detail:", err);
    content.innerHTML = '<p class="loading-text">Gagal memuat detail</p>';
  }
}

function renderOrderDetail(order) {
  const content = document.getElementById("orderDetailContent");
  const statusText = getStatusText(order.status);
  const orderDate = new Date(order.created_at).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  let itemsHtml = "";
  let totalItems = 0;

  const allowReview = order.status === "received";

  order.items.forEach((item) => {
    totalItems += parseInt(item.quantity);
    const productNameEsc = (item.product_name || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, '\\"');
    const hasReview = item.has_review === true;

    let reviewButton = "";
    if (allowReview) {
      if (hasReview) {
        reviewButton = `<span class="review-status-badge">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:4px;">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          Sudah Direview
        </span>`;
      } else {
        reviewButton = `<button class="btn-detail btn-review" onclick="event.stopPropagation(); openReviewModal(${order.order_id}, ${item.product_id}, '${productNameEsc}')">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-right:4px;">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
          Tulis Review
        </button>`;
      }
    }

    itemsHtml += `
            <div class="order-item">
                <img src="${item.main_image_path || "/image/logo.png"}" alt="${
      item.product_name
    }" class="item-image" onerror="this.src='/image/logo.png'">
                <div class="item-details">
                    <div class="item-name">${item.product_name}</div>
                    <div class="item-qty-price">${item.quantity}x Rp ${parseInt(item.price_at_order).toLocaleString(
      "id-ID"
    )} = Rp ${parseInt(item.subtotal).toLocaleString("id-ID")}</div>
                    ${reviewButton}
                </div>
            </div>
        `;
  });

  let rejectReasonHtml = "";
  if (order.status === "rejected" && order.reject_reason) {
    rejectReasonHtml = `
            <div class="detail-section reject-info-section">
                <h4>Informasi Penolakan</h4>
                <div class="reject-info-box">
                    <div class="reject-reason-label">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle>
                            <line x1="15" y1="9" x2="9" y2="15"></line>
                            <line x1="9" y1="9" x2="15" y2="15"></line>
                        </svg>
                        <strong>Alasan Penolakan</strong>
                    </div>
                    <div class="reject-reason-text">${order.reject_reason}</div>
                    
                    <div class="refund-info">
                        <div class="refund-icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
                            </svg>
                        </div>
                        <div class="refund-details">
                            <div class="refund-label">Dana Dikembalikan</div>
                            <div class="refund-amount">Rp ${parseInt(order.total_price).toLocaleString("id-ID")}</div>
                            <div class="refund-note">Dana telah dikembalikan ke saldo Anda</div>
                        </div>
                    </div>
                </div>
            </div>
        `;
  }

  let deliveryTimeHtml = "";
  if (order.delivery_time) {
    const deliveryDate = new Date(order.delivery_time).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    deliveryTimeHtml = `
            <div class="detail-row">
                <span class="detail-label">Estimasi Pengiriman</span>
                <span class="detail-value">${deliveryDate}</span>
            </div>
        `;
  }

  let actionButtonHtml = "";
  if (order.status === "on_delivery") {
    actionButtonHtml = `
            <div class="detail-section">
                <button class="btn-confirm-receipt" onclick="confirmReceipt(${order.order_id})">
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    Terima Pesanan
                </button>
            </div>
        `;
  }

  content.innerHTML = `
        <div class="detail-section">
            <h4>Informasi Pesanan</h4>
            <div class="detail-row">
                <span class="detail-label">Order ID</span>
                <span class="detail-value">#${order.order_id}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Tanggal Pesanan</span>
                <span class="detail-value">${orderDate}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Status</span>
                <span class="detail-value">${statusText}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Toko</span>
                <span class="detail-value">${order.store_name}</span>
            </div>
            ${deliveryTimeHtml}
        </div>

        <div class="detail-section">
            <h4>Alamat Pengiriman</h4>
            <div class="address-box">${order.shipping_address}</div>
        </div>

        ${rejectReasonHtml}

        <div class="detail-section">
            <h4>Produk yang Dibeli (${totalItems} item)</h4>
            <div class="order-items">
                ${itemsHtml}
            </div>
        </div>

        <div class="detail-section">
            <h4>Rincian Pembayaran</h4>
            <div class="detail-row">
                <span class="detail-label">Subtotal Produk</span>
                <span class="detail-value">Rp ${parseInt(order.total_price).toLocaleString("id-ID")}</span>
            </div>
            <div class="detail-row" style="border-top: 2px solid #f0f0f0; padding-top: 15px; margin-top: 10px;">
                <span class="detail-label" style="font-size: 18px; font-weight: 700; color: #222;">Total Pembayaran</span>
                <span class="detail-value" style="font-size: 20px; color: #0055D4;">Rp ${parseInt(
                  order.total_price
                ).toLocaleString("id-ID")}</span>
            </div>
        </div>

        ${actionButtonHtml}
    `;
}

function getStatusText(status) {
  const statusMap = {
    waiting_approval: "Menunggu Persetujuan",
    approved: "Disetujui",
    on_delivery: "Sedang Dikirim",
    received: "Selesai",
    rejected: "Ditolak",
  };
  return statusMap[status] || status;
}

function showEmpty() {
  const container = document.getElementById("ordersList");
  container.innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line>
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                    <line x1="12" y1="22.08" x2="12" y2="12"></line>
                </svg>
            </div>
            <div class="empty-text">Belum ada pesanan</div>
            <button class="btn-shop" onclick="window.location.href='/buyer/home'">Mulai Belanja</button>
        </div>
    `;
}

async function confirmReceipt(orderId) {
  const confirmed = await showConfirm({
    title: "Konfirmasi Penerimaan Barang",
    message: "Apakah Anda yakin telah menerima pesanan ini?",
    details: "Setelah dikonfirmasi, pesanan akan selesai dan tidak dapat diubah lagi.",
    confirmText: "Ya, Sudah Terima",
    cancelText: "Belum",
    type: "primary",
  });

  if (!confirmed) return;

  try {
    const res = await ajaxPost(`/api/buyer/orders/${orderId}/confirm-receipt`, {});

    if (res.ok && res.data.success) {
      await showAlert({
        message: res.data.message || "Pesanan berhasil dikonfirmasi!",
        type: "success",
      });

      await loadOrders();
      document.getElementById("orderDetailModal").classList.remove("active");
    } else {
      await showAlert({
        message: res.data.message || "Gagal mengkonfirmasi pesanan",
        type: "error",
      });
    }
  } catch (err) {
    console.error("Error confirming receipt:", err);
    await showAlert({
      message: "Terjadi kesalahan saat mengkonfirmasi pesanan",
      type: "error",
    });
  }
}

function openReviewModal(orderId, productId, productName = "") {
  if (!reviewModal) return;
  reviewOrderIdInput.value = orderId;
  reviewProductIdInput.value = productId;
  reviewRatingInput.value = "";
  reviewContentInput.value = "";
  reviewProductName.textContent = productName || "Produk";
  if (reviewPhotosInput) reviewPhotosInput.value = "";
  if (reviewPhotosPreview) reviewPhotosPreview.innerHTML = "";
  reviewModal.classList.add("active");
}

function closeReviewModal() {
  if (!reviewModal) return;
  reviewModal.classList.remove("active");
}

async function submitReview(e) {
  e.preventDefault();
  const rating = parseInt(reviewRatingInput.value, 10);
  const content = reviewContentInput.value.trim();
  const orderId = parseInt(reviewOrderIdInput.value, 10);
  const productId = parseInt(reviewProductIdInput.value, 10);

  if (!rating) {
    await showAlert({ message: "Pilih rating terlebih dahulu", type: "warning" });
    return;
  }

  reviewSubmitBtn.disabled = true;
  const originalText = reviewSubmitBtn.textContent;
  reviewSubmitBtn.textContent = "Mengirim...";

  const formData = new FormData();
  formData.append("order_id", orderId);
  formData.append("product_id", productId);
  formData.append("rating", rating);
  formData.append("content", content);

  if (reviewPhotosInput && reviewPhotosInput.files.length > 0) {
    if (reviewPhotosInput.files.length > 3) {
      await showAlert({ message: "Maksimal 3 foto", type: "warning" });
      reviewSubmitBtn.disabled = false;
      reviewSubmitBtn.textContent = originalText;
      return;
    }
    for (let i = 0; i < reviewPhotosInput.files.length; i++) {
      const file = reviewPhotosInput.files[i];
      if (file.size > 1.5 * 1024 * 1024) {
        await showAlert({ message: "Ukuran foto maksimal 1.5MB", type: "warning" });
        reviewSubmitBtn.disabled = false;
        reviewSubmitBtn.textContent = originalText;
        return;
      }
      formData.append("photos[]", file);
    }
  }

  try {
    const res = await ajaxPost("/api/reviews", formData, {
      isFormData: true,
    });

    if (res.ok && res.data.success) {
      await showAlert({ message: "Review berhasil dikirim", type: "success" });
      closeReviewModal();
      await loadOrders();
    } else {
      await showAlert({
        message: (res.data && res.data.message) || "Gagal mengirim review",
        type: "error",
      });
    }
  } catch (err) {
    console.error("Error submitting review:", err);
    await showAlert({
      message: "Terjadi kesalahan saat mengirim review",
      type: "error",
    });
  } finally {
    reviewSubmitBtn.disabled = false;
    reviewSubmitBtn.textContent = originalText;
  }
}

document.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    filterOrders(btn.dataset.status);
  });
});

document.getElementById("closeDetailModal")?.addEventListener("click", () => {
  document.getElementById("orderDetailModal").classList.remove("active");
});

document.getElementById("orderDetailModal")?.addEventListener("click", (e) => {
  if (e.target.id === "orderDetailModal") {
    document.getElementById("orderDetailModal").classList.remove("active");
  }
});

document.getElementById("closeReviewModal")?.addEventListener("click", closeReviewModal);
document.getElementById("cancelReviewBtn")?.addEventListener("click", closeReviewModal);
reviewModal?.addEventListener("click", (e) => {
  if (e.target.id === "reviewModal") closeReviewModal();
});
reviewFormModal?.addEventListener("submit", submitReview);

if (reviewPhotosInput) {
  reviewPhotosInput.addEventListener("change", function () {
    if (!reviewPhotosPreview) return;
    reviewPhotosPreview.innerHTML = "";
    if (this.files) {
      if (this.files.length > 3) {
        showAlert({ message: "Maksimal 3 foto", type: "warning" });
        this.value = "";
        return;
      }
      for (let i = 0; i < this.files.length; i++) {
        const file = this.files[i];
        if (file.size > 1.5 * 1024 * 1024) {
          showAlert({ message: "Ukuran foto maksimal 1.5MB", type: "warning" });
          this.value = "";
          reviewPhotosPreview.innerHTML = "";
          return;
        }
        if (file.type.startsWith("image/")) {
          const reader = new FileReader();
          reader.onload = function (e) {
            const img = document.createElement("img");
            img.src = e.target.result;
            img.className = "preview-thumb";
            reviewPhotosPreview.appendChild(img);
          };
          reader.readAsDataURL(file);
        }
      }
    }
  });
}

loadOrders();

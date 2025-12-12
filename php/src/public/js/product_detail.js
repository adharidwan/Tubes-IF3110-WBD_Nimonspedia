let product = null;
let maxStock = 0;
let isLoggedIn = false;
let userRole = null;
let userId = null;
let userStoreId = null;
let reviewPage = 1;
let reviewHasMore = true;

document.addEventListener("DOMContentLoaded", async function () {
  await checkProductAuth();
  await checkFeatureFlags();
  loadProduct();
  document.getElementById("btnDecrease")?.addEventListener("click", decreaseQuantity);
  document.getElementById("btnIncrease")?.addEventListener("click", increaseQuantity);
  document.getElementById("btnAddToCart")?.addEventListener("click", addToCart);
  
  // Listen for checkout enabled event from navbar
  window.addEventListener('checkoutEnabled', async (e) => {
    if (e.detail.enabled) {
      await updateCartBadge();
    }
  });
});

async function checkProductAuth() {
  try {
    const res = await ajaxGet("/api/auth/check");
    isLoggedIn = res.ok && res.data.success && res.data.user;
    if (isLoggedIn) {
      userRole = res.data.user.role;
      userId = res.data.user.id;
      if (userRole === "SELLER") {
        try {
          const verify = await ajaxGet("/api/auth/verify-session");
          if (verify.ok && verify.data.success && verify.data.user) {
            userStoreId = verify.data.user.store_id || null;
          }
        } catch {}
      }
    }
  } catch {
    isLoggedIn = false;
  }
}

async function loadProduct() {
  const loadingState = document.getElementById("loadingState");
  const errorState = document.getElementById("errorState");
  const productContent = document.getElementById("productContent");

  try {
    const res = await ajaxGet(`/api/products/${PRODUCT_ID}`);

    if (!res.ok || !res.data.success || !res.data.data) {
      loadingState.style.display = "none";
      errorState.style.display = "block";
      return;
    }

    product = res.data.data;
    maxStock = product.stock;

    loadingState.style.display = "none";
    productContent.style.display = "block";
    renderProduct();
    updateAddToCartButton();
    // Load cart badge after product is loaded - wait for navbar to be ready
    loadCartBadgeWhenReady();
    loadReviewSummary();
    loadReviews(1);
  } catch {
    loadingState.style.display = "none";
    errorState.style.display = "block";
  }
}

function renderProduct() {
  const imageSrc =
    product.main_image_path && product.main_image_path.trim() !== "" ? product.main_image_path : "/images/no-image.png";
  const mainImage = document.getElementById("mainImage");
  mainImage.src = imageSrc;
  mainImage.onerror = function () {
    if (!this.dataset.fallback) {
      this.dataset.fallback = true;
      this.src = "/images/no-image.png";
    }
  };

  document.getElementById("productName").textContent = product.product_name;
  document.getElementById("productPrice").textContent = `Rp ${product.price.toLocaleString("id-ID")}`;

  const storeLink = document.getElementById("storeLink");
  storeLink.textContent = product.store_name;
  storeLink.href = `/store/${product.store_id}`;

  const chatBtn = document.getElementById("chatSellerButton");
  if (chatBtn) {
    const params = new URLSearchParams({
      store: product.store_id,
      storeName: product.store_name,
    });
    chatBtn.href = `/chat?${params.toString()}`;
  }

  const goAuctionBtn = document.getElementById("goAuctionButton");
  if (goAuctionBtn) {
    if (product.active_auction_id) {
      goAuctionBtn.href = `/auction/${product.active_auction_id}`;
      goAuctionBtn.style.display = "inline-flex";
    } else {
      goAuctionBtn.style.display = "none";
    }
  }

  document.getElementById("storeDescription").textContent = product.store_description || "Tidak ada deskripsi toko";
  document.getElementById("productCategory").textContent = product.category_names || "Uncategorized";

  const stockElement = document.getElementById("productStock");
  stockElement.textContent = product.stock;
  if (product.stock === 0) {
    stockElement.classList.add("out-of-stock");
    stockElement.textContent = "Habis";
  } else if (product.stock < 5) {
    stockElement.classList.add("low-stock");
  }

  const descriptionElement = document.getElementById("productDescription");
  descriptionElement.innerHTML = product.description || "<p>Tidak ada deskripsi</p>";

  updateQuantityButtons();

  const addToCartBtn = document.getElementById("btnAddToCart");
  const guestMessage = document.getElementById("guestMessage");

  console.log("Rendering product - isLoggedIn:", isLoggedIn, "checkoutEnabled:", checkoutEnabled);

  if (isLoggedIn && checkoutEnabled) {
    addToCartBtn.style.display = "flex";
    guestMessage.style.display = "none";

    if (product.stock === 0) {
      addToCartBtn.disabled = true;
      addToCartBtn.textContent = "Stok Habis";
    }
  } else {
    addToCartBtn.style.display = "none";
    if (!checkoutEnabled && isLoggedIn) {
      guestMessage.innerHTML = "<p>Fitur checkout sedang dinonaktifkan. Silakan hubungi admin untuk informasi lebih lanjut.</p>";
    }
    guestMessage.style.display = "block";
  }
}

function decreaseQuantity() {
  const quantityInput = document.getElementById("quantity");
  let currentValue = parseInt(quantityInput.value);
  if (currentValue > 1) {
    quantityInput.value = currentValue - 1;
    updateQuantityButtons();
  }
}

function increaseQuantity() {
  const quantityInput = document.getElementById("quantity");
  let currentValue = parseInt(quantityInput.value);
  if (currentValue < maxStock) {
    quantityInput.value = currentValue + 1;
    updateQuantityButtons();
  }
}

function updateQuantityButtons() {
  const quantityInput = document.getElementById("quantity");
  const currentValue = parseInt(quantityInput.value);
  document.getElementById("btnDecrease").disabled = currentValue <= 1;
  document.getElementById("btnIncrease").disabled = currentValue >= maxStock || maxStock === 0;
}

async function checkFeatureFlags() {
  try {
    const res = await ajaxGet("/api/feature-flags/me");
    const data = res.data;
    if (data.success && data.data && data.data.checkout_enabled) {
      // Explicitly check if is_enabled is false (not just undefined/null)
      const flagData = data.data.checkout_enabled;
      checkoutEnabled = flagData.hasOwnProperty('is_enabled') ? flagData.is_enabled : true;
      console.log("[ProductDetail] Checkout enabled:", checkoutEnabled, "Source:", flagData.source || 'unknown');
      updateAddToCartButton();
    } else {
      console.warn("[ProductDetail] Invalid feature flag response, defaulting to enabled");
      checkoutEnabled = true;
      updateAddToCartButton();
    }
  } catch (err) {
    console.error("[ProductDetail] Error loading feature flags:", err);
    checkoutEnabled = true; // Default to enabled if error
    updateAddToCartButton();
  }
}

function updateAddToCartButton() {
  const addToCartBtn = document.getElementById("btnAddToCart");
  if (!addToCartBtn) return;
  
  if (!checkoutEnabled) {
    addToCartBtn.style.display = "none";
  } else if (isLoggedIn && userRole === "BUYER") {
    addToCartBtn.style.display = "block";
  }
}

async function addToCart() {
  if (!checkoutEnabled) {
    showErrorMessage("Fitur checkout sedang dinonaktifkan. Silakan hubungi admin untuk informasi lebih lanjut.");
    return;
  }
  
  const quantity = parseInt(document.getElementById("quantity").value);
  const addToCartBtn = document.getElementById("btnAddToCart");
  const originalText = addToCartBtn.innerHTML;
  addToCartBtn.disabled = true;
  addToCartBtn.textContent = "Menambahkan...";

  try {
    const res = await ajaxPost("/api/cart", { product_id: PRODUCT_ID, quantity });

    if (res.ok && res.data.success) {
      showSuccessMessage("Produk berhasil ditambahkan ke keranjang!");
      // Update badge immediately after adding to cart
      await updateCartBadge();
    } else {
      const errorMsg = handleApiError(res, "Gagal menambahkan ke keranjang");
      showErrorMessage(errorMsg);
    }
  } catch (error) {
    console.error("Add to cart error:", error);

    const errorMessage = error.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : error.message.includes("timeout")
      ? "Permintaan timeout"
      : "Terjadi kesalahan saat menambahkan ke keranjang";

    showErrorMessage(errorMessage);
  } finally {
    addToCartBtn.disabled = false;
    addToCartBtn.innerHTML = originalText;
  }
}

function showToast(message, type = "info") {
  const existingToast = document.querySelector(".toast-notification");
  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement("div");
  toast.className = `toast-notification toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add("show"), 10);

  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

async function loadCartBadgeWhenReady() {
  // Wait for navbar script to be loaded and initialized
  let retries = 0;
  const maxRetries = 30; // 3 seconds max wait
  
  const checkInterval = setInterval(async () => {
    retries++;
    
    // Check if global function is available (from navbar)
    const globalFn = window.updateCartBadge;
    if (typeof globalFn === 'function' && globalFn !== updateCartBadge) {
      clearInterval(checkInterval);
      try {
        await globalFn();
      } catch (err) {
        console.error("Error calling global updateCartBadge:", err);
        await updateCartBadgeFallback();
      }
      return;
    }
    
    // If max retries reached, use fallback
    if (retries >= maxRetries) {
      clearInterval(checkInterval);
      await updateCartBadgeFallback();
    }
  }, 100);
}

async function updateCartBadge() {
  // Use global function from buyer_navbar.js if available (preferred)
  // IMPORTANT: Check if it's NOT the local function to avoid infinite recursion
  const globalFn = window.updateCartBadge;
  if (typeof globalFn === 'function' && globalFn !== updateCartBadge) {
    try {
      await globalFn();
      return;
    } catch (err) {
      console.error("Error calling global updateCartBadge:", err);
      // Fall through to fallback
    }
  }
  
  // Fallback if global function not available or error
  await updateCartBadgeFallback();
}

async function updateCartBadgeFallback() {
  if (!checkoutEnabled) {
    const badge = document.getElementById("cartBadge");
    if (badge) {
      badge.style.display = "none";
    }
    return;
  }
  
  try {
    const res = await ajaxGet("/api/cart/count");

    if (res.ok && res.data.success) {
      const badge = document.getElementById("cartBadge");
      if (badge) {
        const count = res.data.count || 0;
        if (count > 0) {
          badge.textContent = count;
          badge.style.display = "block";
          console.log("Cart badge updated (fallback):", count);
        } else {
          badge.style.display = "none";
        }
      } else {
        console.warn("Cart badge element not found in fallback");
      }
    }
  } catch (err) {
    console.error("Failed to update cart badge:", err);
  }
}

function formatStars(rating) {
  const star = (filled) => `
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 17.3l-6.16 3.24 1.18-6.88L1 8.96l6.92-1 3.08-6.24 3.08 6.24 6.92 1-5.02 4.7 1.18 6.88z"
        fill="${filled ? "#f59e0b" : "none"}"
        stroke="${filled ? "#f59e0b" : "#d1d5db"}"
        stroke-width="1.4"
      />
    </svg>
  `;
  return `<span class="stars-row">${Array.from({ length: 5 }, (_, i) => star(i < rating)).join("")}</span>`;
}

function escapeHtml(value) {
  if (typeof value !== "string") return value;
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function loadReviewSummary() {
  try {
    const res = await ajaxGet(`/api/products/${PRODUCT_ID}/reviews/summary`);
    if (!res.ok || !res.data.success) return;

    const { summary, eligibility } = res.data.data;
    const section = document.getElementById("reviewSection");
    if (section) section.style.display = "block";

    const summaryEl = document.getElementById("ratingSummary");
    // reviewCountText removed from layout, will be part of new structure
    
    if (summaryEl) {
      // Calculate breakdown percentages
      const total = summary.total || 1; // avoid division by zero
      const bars = [5, 4, 3, 2, 1].map(stars => {
        const count = summary.breakdown[stars] || 0;
        const percent = (count / total) * 100;
        return `
          <div class="rating-bar-row">
            <span>${stars} <span style="color:#f59e0b">★</span></span>
            <div class="rating-bar-bg">
              <div class="rating-bar-fill" style="width: ${percent}%"></div>
            </div>
            <span class="rating-bar-count">${count}</span>
          </div>
        `;
      }).join('');

      summaryEl.className = "rating-overview"; // apply new class
      summaryEl.innerHTML = `
        <div class="rating-left">
          <div class="rating-big-score">${summary.average.toFixed(1)}</div>
          <div class="rating-stars-total">${formatStars(Math.round(summary.average || 0))}</div>
          <div class="rating-count-total">${summary.total} Ulasan</div>
        </div>
        <div class="rating-bars">
          ${bars}
        </div>
      `;
    }

    setupReviewForm(eligibility);
  } catch (error) {
    console.error("Failed to load review summary", error);
  }
}

function setupReviewForm(eligibility) {
  const formCard = document.getElementById("reviewFormCard");
  const orderInput = document.getElementById("reviewOrderId");
  const helper = document.getElementById("reviewHelper");

  if (!formCard) return;

  if (!isLoggedIn || userRole !== "BUYER") {
    formCard.style.display = "none";
    return;
  }

  if (!eligibility || !eligibility.can_review) {
    formCard.style.display = "none";
    return;
  }

  formCard.style.display = "block";
  if (orderInput) orderInput.value = eligibility.order_id || "";
  if (helper) helper.textContent = "Review tersedia setelah pesanan diterima. Foto opsional (maks 3).";

  const form = document.getElementById("reviewForm");
  if (form) {
    form.addEventListener("submit", submitReviewForm);
  }
}

async function submitReviewForm(event) {
  event.preventDefault();
  const form = document.getElementById("reviewForm");
  if (!form) return;

  if (!isLoggedIn || userRole !== "BUYER") {
    showErrorMessage("Login sebagai buyer untuk membuat review");
    return;
  }

  const photosInput = document.getElementById("reviewPhotos");
  if (photosInput && photosInput.files && photosInput.files.length > 3) {
    showErrorMessage("Maksimal 3 foto");
    return;
  }

  const formData = new FormData(form);
  formData.append("product_id", PRODUCT_ID);

  try {
    const res = await ajax("/api/reviews", { method: "POST", body: formData, isFormData: true });
    if (res.ok && res.data.success) {
      showSuccessMessage("Review terkirim!");
      form.reset();
      reviewPage = 1;
      await loadReviewSummary();
      await loadReviews(1);
    } else {
      const msg = handleApiError(res, "Gagal mengirim review");
      showErrorMessage(msg);
    }
  } catch (error) {
    console.error("Submit review error", error);
    showErrorMessage("Gagal mengirim review");
  }
}

async function loadReviews(page = 1) {
  try {
    const limit = 5;
    const res = await ajaxGet(`/api/products/${PRODUCT_ID}/reviews?page=${page}&limit=${limit}`);
    if (!res.ok || !res.data.success) return;
    const reviews = res.data.data || [];

    reviewPage = page;
    reviewHasMore = reviews.length === limit;

    renderReviews(reviews, page > 1);

    const loadMoreBtn = document.getElementById("loadMoreReviews");
    if (loadMoreBtn) {
      loadMoreBtn.style.display = reviewHasMore ? "inline-block" : "none";
      loadMoreBtn.onclick = () => loadReviews(reviewPage + 1);
    }
  } catch (error) {
    console.error("Failed to load reviews", error);
  }
}

function renderReviews(reviews, append = false) {
  const container = document.getElementById("reviewList");
  if (!container) return;

  if (!append) container.innerHTML = "";

  if (reviews.length === 0 && !append) {
    container.innerHTML = '<p class="text-muted">Belum ada review.</p>';
    return;
  }

  reviews.forEach((rev) => {
    container.appendChild(renderReviewCard(rev));
  });
}

function renderReviewCard(review) {
  const card = document.createElement("div");
  card.className = "review-card" + (review.is_hidden ? " hidden" : "");

  const created = new Date(review.created_at).toLocaleDateString("id-ID");
  const hiddenBadge = review.is_hidden ? '<span class="badge" style="background:#fee2e2;color:#b91c1c;">Disembunyikan</span>' : "";

  const photos = Array.isArray(review.photos) ? review.photos : [];
  const photoHtml = photos
    .map((p) => `<img src="${p}" alt="Review photo" loading="lazy" />`)
    .join("");

  const safeContent = escapeHtml(review.content || "");
  const storeName = review.store_name || (product ? product.store_name : "");

  const sellerReply = review.seller_reply
    ? `<div class="reply-box"><strong>${storeName ? escapeHtml(storeName) : "Balasan Toko"}:</strong> ${review.seller_reply}</div>`
    : "";
  const adminReply = review.admin_reply
    ? `<div class="reply-box"><strong>Admin:</strong> ${review.admin_reply}</div>`
    : "";

  card.innerHTML = `
    <div class="meta">
      <div class="buyer-name">${review.buyer_name || "Pembeli"}</div>
      <div class="date">${created}</div>
      ${hiddenBadge}
    </div>
    <div style="margin-bottom:8px;">${formatStars(review.rating)}</div>
    <div class="content">${safeContent || "<em>Tidak ada teks</em>"}</div>
    ${photoHtml ? `<div class="photo-row">${photoHtml}</div>` : ""}
    ${sellerReply}
    ${adminReply}
  `;

  const actionBox = document.createElement("div");
  actionBox.style.marginTop = "8px";
  actionBox.style.display = "flex";
  actionBox.style.gap = "8px";
  actionBox.style.flexWrap = "wrap";

  if (canSellerReply(review) || canAdminReply(review)) {
    const textarea = document.createElement("textarea");
    textarea.rows = 2;
    textarea.placeholder = "Tulis balasan...";
    textarea.style.width = "100%";
    textarea.style.borderRadius = "8px";
    textarea.style.border = "1px solid #d1d5db";
    textarea.style.padding = "8px";

    const replyBtn = document.createElement("button");
    replyBtn.className = "btn-secondary";
    replyBtn.textContent = "Kirim balasan";
    replyBtn.onclick = () => handleReply(review.review_id, textarea.value);

    actionBox.appendChild(textarea);
    actionBox.appendChild(replyBtn);
  }

  if (userRole === "ADMIN") {
    const hideBtn = document.createElement("button");
    hideBtn.className = "btn-secondary";
    hideBtn.textContent = review.is_hidden ? "Tampilkan" : "Sembunyikan";
    hideBtn.onclick = () => handleHide(review.review_id, !review.is_hidden);
    actionBox.appendChild(hideBtn);
  }

  if (actionBox.children.length > 0) {
    card.appendChild(actionBox);
  }

  return card;
}

function canSellerReply(review) {
  return userRole === "SELLER" && userStoreId && parseInt(userStoreId) === parseInt(review.store_id) && !review.seller_reply;
}

function canAdminReply(review) {
  return userRole === "ADMIN" && !review.admin_reply;
}

async function handleReply(reviewId, reply) {
  if (!reply || reply.trim().length === 0) {
    showErrorMessage("Balasan tidak boleh kosong");
    return;
  }
  try {
    const res = await ajax(`/api/reviews/${reviewId}/reply`, {
      method: "POST",
      body: { reply },
    });
    if (res.ok && res.data.success) {
      showSuccessMessage(res.data.message || "Balasan terkirim");
      await loadReviews(1);
    } else {
      const msg = handleApiError(res, "Gagal mengirim balasan");
      showErrorMessage(msg);
    }
  } catch (error) {
    console.error("Reply error", error);
    showErrorMessage("Gagal mengirim balasan");
  }
}

async function handleHide(reviewId, hide) {
  try {
    const url = hide ? `/api/reviews/${reviewId}/hide` : `/api/reviews/${reviewId}/unhide`;
    const res = await ajax(url, { method: "POST", body: hide ? {} : {} });
    if (res.ok && res.data.success) {
      showSuccessMessage(res.data.message || "Berhasil memperbarui review");
      await loadReviewSummary();
      await loadReviews(1);
    } else {
      const msg = handleApiError(res, "Gagal memperbarui review");
      showErrorMessage(msg);
    }
  } catch (error) {
    console.error("Hide review error", error);
    showErrorMessage("Gagal memperbarui review");
  }
}

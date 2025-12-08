let product = null;
let maxStock = 0;
let isLoggedIn = false;

document.addEventListener("DOMContentLoaded", async function () {
  await checkProductAuth();
  loadProduct();
  document.getElementById("btnDecrease")?.addEventListener("click", decreaseQuantity);
  document.getElementById("btnIncrease")?.addEventListener("click", increaseQuantity);
  document.getElementById("btnAddToCart")?.addEventListener("click", addToCart);
});

async function checkProductAuth() {
  try {
    const res = await ajaxGet("/api/auth/check");
    isLoggedIn = res.ok && res.data.success && res.data.user;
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

  console.log("Rendering product - isLoggedIn:", isLoggedIn);

  if (isLoggedIn) {
    addToCartBtn.style.display = "flex";
    guestMessage.style.display = "none";

    if (product.stock === 0) {
      addToCartBtn.disabled = true;
      addToCartBtn.textContent = "Stok Habis";
    }
  } else {
    addToCartBtn.style.display = "none";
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

async function addToCart() {
  const quantity = parseInt(document.getElementById("quantity").value);
  const addToCartBtn = document.getElementById("btnAddToCart");
  const originalText = addToCartBtn.innerHTML;
  addToCartBtn.disabled = true;
  addToCartBtn.textContent = "Menambahkan...";

  try {
    const res = await ajaxPost("/api/cart", { product_id: PRODUCT_ID, quantity });

    if (res.ok && res.data.success) {
      showSuccessMessage("Produk berhasil ditambahkan ke keranjang!");
      updateCartBadge();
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

async function updateCartBadge() {
  try {
    const res = await ajaxGet("/api/cart/count");

    if (res.ok && res.data.success) {
      const badge = document.getElementById("cartBadge");
      if (badge) {
        if (res.data.count > 0) {
          badge.textContent = res.data.count;
          badge.style.display = "block";
        } else {
          badge.style.display = "none";
        }
      }
    }
  } catch {
    console.error("Failed to update cart badge");
  }
}

let cartItems = [];
let selectedItems = new Set();
let updateTimeouts = {};

document.addEventListener("DOMContentLoaded", function () {
  loadCart();

  document.getElementById("btnCheckout")?.addEventListener("click", handleCheckout);
});

async function loadCart() {
  const loadingState = document.getElementById("loadingState");
  const emptyState = document.getElementById("emptyState");
  const cartContent = document.getElementById("cartContent");
  const cartSidebar = document.getElementById("cartSidebar");

  try {
    const res = await ajaxGet("/api/cart");

    if (!res.ok) {
      loadingState.innerHTML = `<p style="color: #ff4d4d;">Server error.</p>`;
      return;
    }

    loadingState.style.display = "none";

    if (!res.data.success || !res.data.data || res.data.data.length === 0) {
      emptyState.style.display = "block";
      cartContent.style.display = "none";
      cartSidebar.style.display = "none";
      updateCartBadge(0);
      return;
    }

    cartItems = res.data.data;
    selectedItems = new Set(cartItems.filter((item) => item.is_selected).map((item) => item.product_id));

    emptyState.style.display = "none";
    cartContent.style.display = "block";
    cartSidebar.style.display = "block";

    renderCartItems();
    updateSummary();
    updateCartBadge(getTotalItems());
  } catch (err) {
    loadingState.innerHTML = '<p style="color: #ff4d4d;">Gagal memuat keranjang. Silakan refresh halaman.</p>';
  }
}

function groupByStore(items) {
  const grouped = {};
  items.forEach((item) => {
    if (!grouped[item.store_id]) {
      grouped[item.store_id] = {
        store_id: item.store_id,
        store_name: item.store_name,
        items: [],
      };
    }
    grouped[item.store_id].items.push(item);
  });
  return Object.values(grouped);
}

function renderCartItems() {
  const container = document.getElementById("cartItems");
  container.innerHTML = "";

  const groupedStores = groupByStore(cartItems);

  groupedStores.forEach((store) => {
    const storeSection = document.createElement("div");
    storeSection.className = "store-section";

    const storeHeader = document.createElement("div");
    storeHeader.className = "store-header";

    const storeCheckbox = document.createElement("input");
    storeCheckbox.type = "checkbox";
    storeCheckbox.className = "store-checkbox";
    storeCheckbox.checked = store.items.every((item) => selectedItems.has(item.product_id));
    storeCheckbox.onchange = () => toggleStoreSelect(store.store_id, store.items);

    const storeName = document.createElement("h2");
    storeName.className = "store-name";
    storeName.textContent = store.store_name;

    storeHeader.appendChild(storeCheckbox);
    storeHeader.appendChild(storeName);
    storeSection.appendChild(storeHeader);

    const storeItems = document.createElement("div");
    storeItems.className = "store-items";

    store.items.forEach((item) => {
      const cartItem = document.createElement("div");
      cartItem.className = "cart-item";
      cartItem.dataset.productId = item.product_id;

      const isSelected = selectedItems.has(item.product_id);

      const stockWarning =
        item.stock < 5 && item.stock > 0
          ? `<span class="cart-item-stock low-stock">Stok tinggal ${item.stock}</span>`
          : item.stock === 0
          ? `<span class="cart-item-stock low-stock">Stok habis</span>`
          : `<span class="cart-item-stock">Stok: ${item.stock}</span>`;

      cartItem.innerHTML = `
                <div class="cart-item-checkbox">
                    <input type="checkbox" ${isSelected ? "checked" : ""} onchange="toggleSelect(${item.product_id})">
                </div>
                <img src="/image/logo.png" alt="${item.name}" class="cart-item-image" onerror="this.src='/image/logo.png'">
                <div class="cart-item-details">
                    <h3 class="cart-item-name">${item.name}</h3>
                    <p class="cart-item-price">Rp ${item.price.toLocaleString("id-ID")}</p>
                    ${stockWarning}
                    <div class="cart-item-actions">
                        <div class="quantity-control">
                            <button class="quantity-btn" onclick="updateQuantity(${item.product_id}, ${item.quantity - 1})" ${
        item.quantity <= 1 ? "disabled" : ""
      }>−</button>
                            <input type="number" class="quantity-input" value="${item.quantity}" readonly>
                            <button class="quantity-btn" onclick="updateQuantity(${item.product_id}, ${item.quantity + 1})" ${
        item.quantity >= item.stock ? "disabled" : ""
      }>+</button>
                        </div>
                        <button class="btn-remove" onclick="removeItem(${item.product_id})">Hapus</button>
                    </div>
                </div>
                <div class="cart-item-total">
                    <span class="item-total-label">Total</span>
                    <span class="item-total-price">Rp ${(item.price * item.quantity).toLocaleString("id-ID")}</span>
                </div>
            `;

      storeItems.appendChild(cartItem);
    });

    storeSection.appendChild(storeItems);

    const selectedStoreItems = store.items.filter((item) => selectedItems.has(item.product_id));
    const storeSubtotal = selectedStoreItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const storeFooter = document.createElement("div");
    storeFooter.className = "store-footer";
    storeFooter.innerHTML = `
            <span class="store-subtotal-label">Subtotal (${selectedStoreItems.length} produk):</span>
            <span class="store-subtotal-price">Rp ${storeSubtotal.toLocaleString("id-ID")}</span>
        `;

    storeSection.appendChild(storeFooter);
    container.appendChild(storeSection);
  });
}

function toggleStoreSelect(storeId, storeItems) {
  const allSelected = storeItems.every((item) => selectedItems.has(item.product_id));

  storeItems.forEach(async (item) => {
    if (allSelected) {
      selectedItems.delete(item.product_id);
      await updateSelectionInDB(item.product_id, false);
    } else {
      selectedItems.add(item.product_id);
      await updateSelectionInDB(item.product_id, true);
    }
  });

  renderCartItems();
  updateSummary();
}

async function toggleSelect(productId) {
  const isCurrentlySelected = selectedItems.has(productId);

  if (isCurrentlySelected) {
    selectedItems.delete(productId);
    await updateSelectionInDB(productId, false);
  } else {
    selectedItems.add(productId);
    await updateSelectionInDB(productId, true);
  }

  renderCartItems();
  updateSummary();
}

async function updateSelectionInDB(productId, isSelected) {
  try {
    await ajaxPost("/api/cart/update-selection", {
      product_id: productId,
      is_selected: isSelected,
    });
  } catch (err) {
    console.error("Error updating selection:", err);
  }
}

function updateQuantity(productId, newQuantity) {
  if (newQuantity < 1) return;

  const item = cartItems.find((i) => i.product_id === productId);
  if (!item) return;

  if (newQuantity > item.stock) {
    showAlert({
      message: `Stok tidak mencukupi. Maksimal ${item.stock} item`,
      type: "warning",
    });
    return;
  }

  if (updateTimeouts[productId]) {
    clearTimeout(updateTimeouts[productId]);
  }

  item.quantity = newQuantity;
  renderCartItems();
  updateSummary();

  updateTimeouts[productId] = setTimeout(async () => {
    try {
      const res = await ajaxPost("/api/cart/update", {
        product_id: productId,
        quantity: newQuantity,
      });

      if (!res.ok || !res.data.success) {
        await showAlert({
          message: res.data.message || "Gagal mengupdate jumlah",
          type: "error",
        });
        await loadCart();
      } else {
        updateCartBadge(getTotalItems());
      }
    } catch (err) {
      await showAlert({
        message: "Terjadi kesalahan saat mengupdate jumlah",
        type: "error",
      });
      await loadCart();
    }

    delete updateTimeouts[productId];
  }, 600);
}

async function removeItem(productId) {
  const confirmed = await showConfirm({
    title: "Hapus dari Keranjang",
    message: "Apakah Anda yakin ingin menghapus produk ini dari keranjang?",
    confirmText: "Ya, Hapus",
    cancelText: "Batal",
    type: "danger",
  });

  if (!confirmed) return;

  try {
    const res = await ajaxPost("/api/cart/remove", {
      product_id: productId,
    });

    if (res.ok && res.data.success) {
      cartItems = cartItems.filter((i) => i.product_id !== productId);
      selectedItems.delete(productId);

      if (cartItems.length === 0) {
        document.getElementById("cartContent").style.display = "none";
        document.getElementById("cartSidebar").style.display = "none";
        document.getElementById("emptyState").style.display = "block";
        updateCartBadge(0);
      } else {
        renderCartItems();
        updateSummary();
        updateCartBadge(getTotalItems());
      }
    } else {
      await showAlert({
        message: res.data.message || "Gagal menghapus item",
        type: "error",
      });
    }
  } catch (err) {
    await showAlert({
      message: "Terjadi kesalahan saat menghapus item",
      type: "error",
    });
  }
}

function updateSummary() {
  const selectedCartItems = cartItems.filter((item) => selectedItems.has(item.product_id));
  const totalItems = selectedCartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = selectedCartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  document.getElementById("summaryTotalItems").textContent = totalItems;
  document.getElementById("summarySubtotal").textContent = `Rp ${totalPrice.toLocaleString("id-ID")}`;
  document.getElementById("summaryTotalPrice").textContent = `Rp ${totalPrice.toLocaleString("id-ID")}`;
  document.getElementById("checkoutCount").textContent = totalItems;

  const checkoutBtn = document.getElementById("btnCheckout");
  if (checkoutBtn) {
    checkoutBtn.disabled = totalItems === 0;
  }
}

function getTotalItems() {
  return cartItems.reduce((sum, item) => sum + item.quantity, 0);
}

function updateCartBadge(count) {
  const badge = document.getElementById("cartBadge");
  if (badge) {
    if (count > 0) {
      badge.textContent = count;
      badge.style.display = "block";
    } else {
      badge.style.display = "none";
    }
  }
}

async function handleCheckout() {
  const selectedCartItems = cartItems.filter((item) => selectedItems.has(item.product_id));

  if (selectedCartItems.length === 0) {
    await showAlert({
      message: "Pilih produk yang ingin dibeli",
      type: "warning",
    });
    return;
  }

  const outOfStock = selectedCartItems.filter((item) => item.stock === 0);
  if (outOfStock.length > 0) {
    await showAlert({
      message: "Beberapa produk yang dipilih habis. Silakan hapus atau batalkan pilihan produk tersebut.",
      type: "warning",
    });
    return;
  }

  window.location.href = "/buyer/checkout";
}

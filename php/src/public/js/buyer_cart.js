let cartItems = [];
let selectedItems = new Set();
let updateTimeouts = {};
let autoRefreshInterval = null;
let checkoutEnabled = true;

document.addEventListener("DOMContentLoaded", async function () {
  await checkFeatureFlags();
  loadCart();

  document.getElementById("btnCheckout")?.addEventListener("click", handleCheckout);

  autoRefreshInterval = setInterval(() => {
    console.log("Auto-refreshing cart for stock updates...");
    loadCart();
  }, 30000); // 30 seconds

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      console.log("Tab visible again, refreshing cart...");
      loadCart();
    }
  });
});

// Clean up interval on page unload
window.addEventListener("beforeunload", () => {
  if (autoRefreshInterval) {
    clearInterval(autoRefreshInterval);
  }
});

async function checkFeatureFlags() {
  try {
    const res = await ajaxGet("/api/feature-flags/me");
    const data = res.data;
    if (data.success && data.data && data.data.checkout_enabled) {
      // Explicitly check if is_enabled is false (not just undefined/null)
      const flagData = data.data.checkout_enabled;
      checkoutEnabled = flagData.hasOwnProperty('is_enabled') ? flagData.is_enabled : true;
      console.log("[Cart] Checkout enabled:", checkoutEnabled, "Source:", flagData.source || 'unknown');
      updateCheckoutButton();
      
      if (!checkoutEnabled) {
        const reason = flagData.reason || 'Fitur checkout sedang dinonaktifkan. Silakan hubungi admin untuk informasi lebih lanjut.';
        const loadingState = document.getElementById("loadingState");
        loadingState.innerHTML = `
          <div style="text-align: center; padding: 40px;">
            <h2 style="color: #dc3545; margin-bottom: 16px;">Checkout Dinonaktifkan</h2>
            <p style="color: #666; margin-bottom: 24px;">${reason}</p>
            <a href="/buyer/home" style="display: inline-block; padding: 12px 24px; background: #0055d4; color: white; text-decoration: none; border-radius: 4px;">Kembali ke Home</a>
          </div>
        `;
      }
    }
  } catch (err) {
    console.error("Error loading feature flags:", err);
    checkoutEnabled = true; // Default to enabled if error
  }
}

function updateCheckoutButton() {
  const btnCheckout = document.getElementById("btnCheckout");
  if (btnCheckout) {
    if (!checkoutEnabled) {
      btnCheckout.disabled = true;
      btnCheckout.style.opacity = "0.5";
      btnCheckout.style.cursor = "not-allowed";
    } else {
      btnCheckout.disabled = false;
      btnCheckout.style.opacity = "1";
      btnCheckout.style.cursor = "pointer";
    }
  }
}

async function loadCart() {
  if (!checkoutEnabled) return; // Don't load cart if disabled
  
  const loadingState = document.getElementById("loadingState");
  const emptyState = document.getElementById("emptyState");
  const cartContent = document.getElementById("cartContent");
  const cartSidebar = document.getElementById("cartSidebar");

  try {
    const res = await ajaxGet("/api/cart");

    if (!res.ok) {
      if (res.status === 403) {
        // Feature flag disabled
        await checkFeatureFlags();
        return;
      }
      const errorMsg = handleApiError(res, "Server error");
      loadingState.innerHTML = `<p style="color: #ff4d4d;">${errorMsg}</p>`;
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

    const newCartItems = res.data.data;

    // Check if any stock has decreased
    if (cartItems.length > 0) {
      const stockChanges = [];
      newCartItems.forEach((newItem) => {
        const oldItem = cartItems.find((i) => i.product_id === newItem.product_id);
        if (oldItem && oldItem.stock > newItem.stock) {
          stockChanges.push({
            name: newItem.name,
            oldStock: oldItem.stock,
            newStock: newItem.stock,
          });

          // Auto-adjust quantity if it exceeds new stock
          if (newItem.quantity > newItem.stock) {
            if (newItem.stock === 0) {
              // Stock is 0, will be shown with remove option in UI
              newItem.quantity = 0;
            } else {
              // Adjust to available stock
              newItem.quantity = newItem.stock;
              // Update in backend
              ajaxPost("/api/cart/update", {
                product_id: newItem.product_id,
                quantity: newItem.stock,
              });
            }
          }
        }
      });

      // Show notification if stocks decreased
      if (stockChanges.length > 0) {
        const changeMessages = stockChanges
          .map((change) => `• ${change.name}: ${change.oldStock} → ${change.newStock}`)
          .join("\n");

        const hasZeroStock = stockChanges.some((change) => change.newStock === 0);
        const message = hasZeroStock
          ? `Stock telah berubah:\n\n${changeMessages}\n\nBeberapa produk sudah habis, silakan hapus dari keranjang.`
          : `Stock telah berubah:\n\n${changeMessages}`;

        showErrorMessage(message);
      }
    }

    cartItems = newCartItems;
    selectedItems = new Set(cartItems.filter((item) => item.is_selected).map((item) => item.product_id));

    emptyState.style.display = "none";
    cartContent.style.display = "block";
    cartSidebar.style.display = "block";

    renderCartItems();
    updateSummary();
    updateCartBadge(getTotalItems());
  } catch (err) {
    console.error("Error loading cart:", err);

    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet. Periksa koneksi Anda."
      : err.message.includes("timeout")
      ? "Permintaan timeout. Silakan coba lagi."
      : "Gagal memuat keranjang. Silakan refresh halaman.";

    loadingState.innerHTML = `<p style="color: #ff4d4d;">${errorMessage}</p>`;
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

      // Disable item if quantity exceeds stock OR stock is 0
      const quantityExceedsStock = item.quantity > item.stock;
      const stockIsZero = item.stock === 0;
      const hasError = quantityExceedsStock || stockIsZero;
      const itemClasses = hasError ? "cart-item quantity-error" : "cart-item";

      cartItem.innerHTML = `
                <div class="cart-item-checkbox">
                    <input type="checkbox" ${isSelected ? "checked" : ""} onchange="toggleSelect(${item.product_id})" ${
        hasError ? "disabled" : ""
      }>
                </div>
                <img src="/image/logo.png" alt="${item.name}" class="cart-item-image" onerror="this.src='/image/logo.png'">
                <div class="cart-item-details">
                    <h3 class="cart-item-name">${item.name}</h3>
                    <p class="cart-item-price">Rp ${item.price.toLocaleString("id-ID")}</p>
                    ${stockWarning}
                    ${
                      stockIsZero
                        ? `
                        <div style="background: #f8d7da; border: 1px solid #dc3545; border-radius: 4px; padding: 8px; margin: 8px 0; display: flex; align-items: start; gap: 8px;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0; margin-top: 2px;">
                                <circle cx="12" cy="12" r="10"></circle>
                                <line x1="15" y1="9" x2="9" y2="15"></line>
                                <line x1="9" y1="9" x2="15" y2="15"></line>
                            </svg>
                            <div style="flex: 1;">
                                <p style="color: #721c24; font-size: 12px; margin: 0 0 8px 0;">
                                    Stock habis! Produk tidak tersedia.
                                </p>
                                <button onclick="removeItem(${item.product_id})" 
                                        style="background: #dc3545; color: white; border: none; padding: 4px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">
                                    Hapus dari Keranjang
                                </button>
                            </div>
                        </div>
                    `
                        : quantityExceedsStock
                        ? `
                        <div style="background: #fff3cd; border: 1px solid #ffc107; border-radius: 4px; padding: 8px; margin: 8px 0;">
                            <p style="color: #856404; font-size: 12px; margin: 0 0 8px 0;">
                                Quantity melebihi stock! (${item.quantity} > ${item.stock})
                            </p>
                            <button onclick="fixQuantity(${item.product_id}, ${item.stock})" 
                                    style="background: #28a745; color: white; border: none; padding: 4px 12px; border-radius: 4px; cursor: pointer; font-size: 12px;">
                                Sesuaikan ke ${item.stock}
                            </button>
                        </div>
                    `
                        : ""
                    }
                    <div class="cart-item-actions">
                        <div class="quantity-control">
                            <button class="quantity-btn" onclick="updateQuantity(${item.product_id}, ${item.quantity - 1})" ${
        item.quantity <= 1 || stockIsZero ? "disabled" : ""
      }>−</button>
                            <input type="number" class="quantity-input" value="${item.quantity}" min="1" max="${
        item.stock
      }" readonly ${stockIsZero ? "disabled" : ""}>
                            <button class="quantity-btn" onclick="updateQuantity(${item.product_id}, ${item.quantity + 1})" ${
        item.quantity >= item.stock || stockIsZero ? "disabled" : ""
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

      cartItem.className = itemClasses;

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
      message: `Stock tidak mencukupi. Tersedia: ${item.stock} item`,
      type: "warning",
    });
    return;
  }

  if (updateTimeouts[productId]) {
    clearTimeout(updateTimeouts[productId]);
  }

  const oldQuantity = item.quantity;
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
        item.quantity = oldQuantity;
        renderCartItems();
        updateSummary();

        await showAlert({
          message: res.data.message || "Gagal mengupdate jumlah. Stock mungkin sudah berubah.",
          type: "error",
        });

        await loadCart();
      } else {
        updateCartBadge(getTotalItems());
      }
    } catch (err) {
      item.quantity = oldQuantity;
      renderCartItems();
      updateSummary();

      await showAlert({
        message: "Terjadi kesalahan saat mengupdate jumlah",
        type: "error",
      });
      await loadCart();
    }

    delete updateTimeouts[productId];
  }, 600);
}

async function fixQuantity(productId, correctStock) {
  const item = cartItems.find((i) => i.product_id === productId);
  if (!item) return;

  try {
    const res = await ajaxPost("/api/cart/update", {
      product_id: productId,
      quantity: correctStock,
    });

    if (res.ok && res.data.success) {
      item.quantity = correctStock;
      renderCartItems();
      updateSummary();
      updateCartBadge(getTotalItems());

      showSuccessMessage(`Quantity disesuaikan menjadi ${correctStock}`);
    } else {
      await showAlert({
        message: res.data.message || "Gagal menyesuaikan quantity",
        type: "error",
      });
      await loadCart();
    }
  } catch (err) {
    await showAlert({
      message: "Terjadi kesalahan saat menyesuaikan quantity",
      type: "error",
    });
    await loadCart();
  }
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
  return cartItems.length;
}

function updateCartBadge(count) {
  // Use global function from buyer_navbar.js if available (preferred)
  if (typeof window.updateCartBadge === 'function') {
    window.updateCartBadge();
    return;
  }
  
  // Fallback if global function not available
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
  if (!checkoutEnabled) {
    await showAlert({
      title: "Checkout Dinonaktifkan",
      message: "Fitur checkout sedang dinonaktifkan. Silakan hubungi admin untuk informasi lebih lanjut.",
      type: "error",
    });
    return;
  }
  const selectedCartItems = cartItems.filter((item) => selectedItems.has(item.product_id));

  if (selectedCartItems.length === 0) {
    await showAlert({
      message: "Pilih produk yang ingin dibeli",
      type: "warning",
    });
    return;
  }

  const btnCheckout = document.getElementById("btnCheckout");
  const originalText = btnCheckout ? btnCheckout.textContent : "";

  try {
    if (btnCheckout) {
      btnCheckout.disabled = true;
      btnCheckout.textContent = "Memeriksa stok...";
    }

    // Reload cart to get real-time stock data
    await loadCart();

    // Re-filter selected items after reload
    const updatedSelectedItems = cartItems.filter((item) => selectedItems.has(item.product_id));

    // Check for out of stock
    const outOfStock = updatedSelectedItems.filter((item) => item.stock === 0);
    if (outOfStock.length > 0) {
      const outOfStockNames = outOfStock.map((item) => `• ${item.name}`).join("\n");

      const userChoice = await showConfirm({
        title: "Stock Habis",
        message: `Produk berikut sudah habis:\n\n${outOfStockNames}\n\nApakah Anda ingin menghapus produk ini dari keranjang?`,
        confirmText: "Hapus Otomatis",
        cancelText: "Kembali ke Keranjang",
        type: "danger",
      });

      if (userChoice) {
        // Auto-remove all out-of-stock items
        for (const item of outOfStock) {
          try {
            await ajaxPost("/api/cart/remove", {
              product_id: item.product_id,
            });
          } catch (err) {
            console.error(`Failed to remove ${item.name}:`, err);
          }
        }

        // Reload cart after removal
        await loadCart();
        showSuccessMessage("Produk yang habis telah dihapus dari keranjang");

        if (btnCheckout) {
          btnCheckout.disabled = false;
          btnCheckout.textContent = originalText;
        }
      } else {
        if (btnCheckout) {
          btnCheckout.disabled = false;
          btnCheckout.textContent = originalText;
        }
      }
      return;
    }

    // Check for insufficient stock
    const insufficientStock = updatedSelectedItems.filter((item) => item.quantity > item.stock);
    if (insufficientStock.length > 0) {
      const insufficientStockList = insufficientStock
        .map((item) => `• ${item.name}: Diminta ${item.quantity}, Tersedia ${item.stock}`)
        .join("\n");

      const userChoice = await showConfirm({
        title: "Peringatan",
        message: `Stock tidak mencukupi untuk produk berikut:\n\n${insufficientStockList}\n\nApakah Anda ingin otomatis menyesuaikan quantity dengan stock yang tersedia?`,
        confirmText: "Sesuaikan Otomatis",
        cancelText: "Kembali ke Keranjang",
        type: "warning",
      });

      if (userChoice) {
        // Auto-adjust all insufficient stock items
        for (const item of insufficientStock) {
          try {
            await ajaxPost("/api/cart/update", {
              product_id: item.product_id,
              quantity: item.stock,
            });
          } catch (err) {
            console.error(`Failed to adjust ${item.name}:`, err);
          }
        }

        // Reload cart after adjustments
        await loadCart();
        showSuccessMessage("Quantity telah disesuaikan dengan stock tersedia");

        if (btnCheckout) {
          btnCheckout.disabled = false;
          btnCheckout.textContent = originalText;
        }
      } else {
        if (btnCheckout) {
          btnCheckout.disabled = false;
          btnCheckout.textContent = originalText;
        }
      }
      return;
    }

    window.location.href = "/buyer/checkout";
  } catch (err) {
    console.error("Error validating checkout:", err);
    await showAlert({
      message: "Gagal memeriksa stok. Silakan coba lagi.",
      type: "error",
    });

    if (btnCheckout) {
      btnCheckout.disabled = false;
      btnCheckout.textContent = originalText;
    }
  }
}

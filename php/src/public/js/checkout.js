let cartItems = [];
let userBalance = 0;
let unavailableItems = [];

async function validateCartItems(items) {
  const available = [];
  const unavailable = [];

  for (const item of items) {
    try {
      const res = await ajaxGet(`/api/products/${item.product_id}`);
      
      if (!res.ok || !res.data.success || !res.data.data) {
        unavailable.push({
          ...item,
          reason: "Produk sudah dihapus"
        });
      } else {
        const product = res.data.data;
        
        if (product.stock <= 0) {
          unavailable.push({
            ...item,
            reason: "Stok habis"
          });
        } else if (product.stock < item.quantity) {
          unavailable.push({
            ...item,
            reason: `Stok tidak mencukupi (tersisa ${product.stock})`
          });
        } else {
          available.push(item);
        }
      }
    } catch (err) {
      unavailable.push({
        ...item,
        reason: "Gagal memvalidasi produk"
      });
    }
  }

  return { available, unavailable };
}

function showUnavailableItemsModal(items) {
  const modal = document.getElementById("unavailableModal");
  const itemsList = document.getElementById("unavailableItemsList");
  
  itemsList.innerHTML = items.map(item => `
    <div class="unavailable-item">
      <img src="/image/logo.png" alt="${item.name}" class="unavailable-item-image" onerror="this.src='/image/logo.png'">
      <div class="unavailable-item-details">
        <h4 class="unavailable-item-name">${item.name}</h4>
        <p class="unavailable-item-store">${item.store_name}</p>
        <p class="unavailable-item-reason">${item.reason}</p>
      </div>
    </div>
  `).join('');
  
  modal.classList.add("active");
}

function closeUnavailableModal() {
  const modal = document.getElementById("unavailableModal");
  modal.classList.remove("active");
}
async function removeUnavailableItems() {
  const removeBtn = document.getElementById("removeUnavailableBtn");
  const originalText = removeBtn.textContent;
  
  try {
    removeBtn.disabled = true;
    removeBtn.textContent = "Menghapus...";
    
    const deletePromises = unavailableItems.map(item => {
      console.log('Deleting cart item with product_id:', item.product_id);
      return ajaxPost('/api/cart/remove', { product_id: item.product_id });
    });
    
    await Promise.all(deletePromises);
    
    closeUnavailableModal();
    
    await showAlert({
      message: "Produk yang tidak tersedia telah dihapus dari keranjang",
      type: "success",
    });
    
    unavailableItems = [];
    
    await updateCartBadge();
    
    await loadCheckoutData();
    
  } catch (err) {
    console.error("Error removing unavailable items:", err);
    await showAlert({
      message: "Gagal menghapus beberapa produk",
      type: "error",
    });
    removeBtn.disabled = false;
    removeBtn.textContent = originalText;
  }
}

async function updateCartBadge() {
  // Use global function from buyer_navbar.js if available (preferred)
  if (typeof window.updateCartBadge === 'function') {
    await window.updateCartBadge();
    return;
  }
  
  // Fallback if global function not available
  try {
    const res = await ajaxGet("/api/cart/count");
    if (res.ok && res.data.success) {
      const badge = document.querySelector(".cart-badge");
      if (badge) {
        const count = res.data.count;
        badge.textContent = count;
        badge.style.display = count > 0 ? "flex" : "none";
      }
    }
  } catch (err) {
    console.error("Error updating cart badge:", err);
  }
}

async function loadCheckoutData() {
  try {
    const [cartRes, profileRes] = await Promise.all([ajaxGet("/api/cart"), ajaxGet("/api/profile")]);

    if (cartRes.ok && cartRes.data.success && cartRes.data.data.length > 0) {
      const allItems = cartRes.data.data.filter((item) => item.is_selected);
      
      const validationResult = await validateCartItems(allItems);
      unavailableItems = validationResult.unavailable;
      const availableItems = validationResult.available;

      if (unavailableItems.length > 0) {
        showUnavailableItemsModal(unavailableItems);
        cartItems = allItems;
      } else {
        cartItems = availableItems;
      }

      if (cartItems.length > 0) {
        renderProducts(cartItems);
        calculateTotal();
      } else if (unavailableItems.length === 0) {
        document.getElementById("productsList").innerHTML =
          "<p class='loading-text'>Tidak ada produk yang dipilih untuk checkout</p>";
        updateCheckoutButton();
      } else {
        document.getElementById("productsList").innerHTML =
          "<p class='loading-text'>Tidak ada produk yang tersedia untuk checkout</p>";
        updateCheckoutButton();
      }
    } else {
      document.getElementById("productsList").innerHTML = "<p class='loading-text'>Keranjang kosong</p>";
      cartItems = [];
      updateCheckoutButton();
    }

    if (profileRes.ok && profileRes.data.success && profileRes.data.data) {
      const user = profileRes.data.data;
      document.getElementById("userName").textContent = user.name || "Tanpa Nama";
      document.getElementById("userAddress").textContent = user.address || "Alamat belum diatur";
      document.getElementById("editName").value = user.name || "";
      document.getElementById("editAddress").value = user.address || "";
    } else {
      document.getElementById("userName").textContent = "Gagal memuat profil";
      document.getElementById("userAddress").textContent = "-";
    }

    loadUserBalance();
  } catch (err) {
    console.error("Error loading checkout data:", err);

    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : err.message.includes("timeout")
      ? "Permintaan timeout"
      : "Gagal memuat data";

    document.getElementById("productsList").innerHTML = `<p class='loading-text'>${errorMessage}</p>`;
    cartItems = [];
    updateCheckoutButton();
    showErrorMessage(errorMessage);
  }
}

async function loadUserBalance() {
  try {
    const res = await ajaxGet("/api/buyer/balance");
    if (res.ok && res.data.success) {
      userBalance = res.data.balance;
      document.getElementById("balanceAmount").textContent = `Rp ${userBalance.toLocaleString("id-ID")}`;
      calculateTotal();
    }
  } catch (err) {
    console.error("Error loading balance:", err);
  }
}

function renderProducts(items) {
  const container = document.getElementById("productsList");
  container.innerHTML = "";
  
  items.forEach((item) => {
    const isInvalid = unavailableItems.some(unavail => unavail.product_id === item.product_id);
    const invalidReason = isInvalid ? unavailableItems.find(unavail => unavail.product_id === item.product_id).reason : '';
    
    const productDiv = document.createElement("div");
    productDiv.className = `product-item ${isInvalid ? 'product-item-invalid' : ''}`;
    productDiv.innerHTML = `
            <img src="/image/logo.png" alt="${item.name}" class="product-image ${isInvalid ? 'product-image-invalid' : ''}" onerror="this.src='/image/logo.png'">
            <div class="product-details">
                <div class="product-header">
                    <h4 class="product-name">${item.name}</h4>
                    ${isInvalid ? '<span class="product-invalid-badge">TIDAK TERSEDIA</span>' : ''}
                </div>
                <p class="product-store">${item.store_name}</p>
                ${isInvalid ? `<p class="product-invalid-reason">${invalidReason}</p>` : ''}
                <div class="product-price-qty">
                    <span class="product-price ${isInvalid ? 'product-price-invalid' : ''}">Rp ${item.price.toLocaleString("id-ID")}</span>
                    <span class="product-qty">Qty: ${item.quantity}</span>
                </div>
            </div>
        `;
    container.appendChild(productDiv);
  });
}

function calculateTotal() {
  const validItems = cartItems.filter(item => 
    !unavailableItems.some(unavail => unavail.product_id === item.product_id)
  );
  
  const subtotal = validItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const adminFee = Math.ceil(subtotal * 0.01);
  const total = subtotal + adminFee;
  document.getElementById("subtotal").textContent = `Rp ${subtotal.toLocaleString("id-ID")}`;
  document.getElementById("adminFee").textContent = `Rp ${adminFee.toLocaleString("id-ID")}`;
  document.getElementById("total").textContent = `Rp ${total.toLocaleString("id-ID")}`;

  updateBalanceInfo(total);
  updateCheckoutButton();
}

function updateCheckoutButton() {
  const checkoutBtn = document.getElementById("checkoutBtn");
  
  if (checkoutBtn) {
    if (cartItems.length === 0) {
      checkoutBtn.disabled = true;
    } else if (unavailableItems.length > 0) {
      checkoutBtn.disabled = true;
    } else {
      const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const adminFee = Math.ceil(subtotal * 0.01);
      const total = subtotal + adminFee;
      
      if (userBalance < total) {
        checkoutBtn.disabled = true;
      } else {
        checkoutBtn.disabled = false;
      }
      checkoutBtn.textContent = "Buat Pesanan";
    }
  }
}

function updateBalanceInfo(total) {
  const currentBalanceEl = document.getElementById("currentBalance");
  const afterBalanceEl = document.getElementById("afterBalance");
  const balanceWarningEl = document.getElementById("balanceWarning");
  const checkoutBtn = document.getElementById("checkoutBtn");
  
  if (currentBalanceEl) {
    currentBalanceEl.textContent = `Rp ${userBalance.toLocaleString("id-ID")}`;
  }
  
  if (afterBalanceEl) {
    const afterBalance = userBalance - total;
    afterBalanceEl.textContent = `Rp ${afterBalance.toLocaleString("id-ID")}`;
  }
  
  if (balanceWarningEl && checkoutBtn) {
    if (userBalance < total) {
      balanceWarningEl.style.display = "flex";
      checkoutBtn.disabled = true;
    } else {
      balanceWarningEl.style.display = "none";
      checkoutBtn.disabled = false;
    }
  }
}

document.getElementById("editAddressBtn")?.addEventListener("click", () => {
  document.getElementById("addressModal").classList.add("active");
});

document.getElementById("closeModal")?.addEventListener("click", () => {
  document.getElementById("addressModal").classList.remove("active");
});

document.getElementById("addressModal")?.addEventListener("click", (e) => {
  if (e.target.id === "addressModal") {
    document.getElementById("addressModal").classList.remove("active");
  }
});

const closeUnavailableBtn = document.getElementById("closeUnavailableModal");
if (closeUnavailableBtn) {
  closeUnavailableBtn.addEventListener("click", closeUnavailableModal);
}

document.getElementById("unavailableModal")?.addEventListener("click", (e) => {
  if (e.target.id === "unavailableModal") {
    closeUnavailableModal();
  }
});

const cancelUnavailableBtn = document.getElementById("cancelUnavailableBtn");
if (cancelUnavailableBtn) {
  cancelUnavailableBtn.addEventListener("click", closeUnavailableModal);
}

const removeUnavailableBtn = document.getElementById("removeUnavailableBtn");
if (removeUnavailableBtn) {
  removeUnavailableBtn.addEventListener("click", removeUnavailableItems);
}

document.getElementById("topUpLink")?.addEventListener("click", (e) => {
  e.preventDefault();
  const topupModal = document.getElementById("topupModal");
  if (topupModal) {
    topupModal.style.display = "flex";
    setTimeout(() => topupModal.classList.add("active"), 10);
    const topupAmount = document.getElementById("topupAmount");
    if (topupAmount) topupAmount.value = "";
    document.querySelectorAll(".quick-amount").forEach((btn) => btn.classList.remove("selected"));
  }
});

document.getElementById("addressForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("editName").value;
  const address = document.getElementById("editAddress").value;
  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn ? submitBtn.textContent : "";

  try {
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Menyimpan...";
    }

    const res = await ajaxPost("/api/profile/update", { name, address });

    if (res.ok && res.data.success) {
      document.getElementById("userName").textContent = name;
      document.getElementById("userAddress").textContent = address;
      document.getElementById("addressModal").classList.remove("active");
      showSuccessMessage("Alamat berhasil diperbarui");
    } else {
      const errorMsg = handleApiError(res, "Gagal mengupdate alamat");
      showErrorMessage(errorMsg);
    }
  } catch (err) {
    console.error("Error updating address:", err);

    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet"
      : err.message.includes("timeout")
      ? "Permintaan timeout"
      : "Terjadi kesalahan";

    showErrorMessage(errorMessage);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }
});

document.getElementById("checkoutBtn")?.addEventListener("click", async () => {
  if (cartItems.length === 0) {
    await showAlert({
      message: "Keranjang kosong",
      type: "warning",
    });
    return;
  }
  
  const revalidationResult = await validateCartItems(cartItems);
  
  if (revalidationResult.unavailable.length > 0) {
    unavailableItems = revalidationResult.unavailable;
    cartItems = cartItems;
    renderProducts(cartItems);
    calculateTotal();
    showUnavailableItemsModal(revalidationResult.unavailable);
    return;
  }
  
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const adminFee = Math.ceil(subtotal * 0.01);
  const total = subtotal + adminFee;
  
  if (userBalance < total) {
    await showAlert({
      message: "Saldo tidak mencukupi. Silakan top up terlebih dahulu.",
      type: "warning",
    });
    return;
  }
  
  const confirmed = await showConfirm({
    title: "Konfirmasi Pembayaran",
    message: "Apakah Anda yakin ingin melanjutkan pembayaran?",
    details: `<strong>Total Pembayaran:</strong><br>Rp ${total.toLocaleString("id-ID")}`,
    confirmText: "Ya, Bayar",
    cancelText: "Batal",
    type: "primary",
  });
  
  if (!confirmed) return;
  
  const checkoutBtn = document.getElementById("checkoutBtn");
  const originalText = checkoutBtn ? checkoutBtn.textContent : "";
  
  try {
    if (checkoutBtn) {
      checkoutBtn.disabled = true;
      checkoutBtn.textContent = "Memproses...";
    }
    
    const res = await ajaxPost("/api/buyer/orders/checkout", { payment_method: "balance" });
    
    if (res.ok && res.data.success) {
      showSuccessMessage("Pesanan berhasil dibuat!");
      setTimeout(() => {
        window.location.href = "/buyer/orders";
      }, 1000);
    } else {
      // Handle stock errors specifically
      if (res.data.stock_errors && res.data.stock_errors.length > 0) {
        const stockErrorMessages = res.data.stock_errors
          .map((err) => `<li><strong>${err.product_name}</strong>: ${err.message}</li>`)
          .join("");
        await showAlert({
          message: `
            <p>${res.data.message || "Beberapa produk stock-nya tidak mencukupi"}</p>
            <ul style="text-align: left; margin-top: 10px;">
              ${stockErrorMessages}
            </ul>
            <p style="margin-top: 10px;"><em>Silakan perbarui keranjang Anda.</em></p>
          `,
          type: "error",
        });
        // Reload cart to show updated stock
        setTimeout(() => {
          window.location.href = "/buyer/cart";
        }, 2000);
      } else {
        const errorMsg = handleApiError(res, "Gagal membuat pesanan");
        await showAlert({
          message: errorMsg,
          type: "error",
        });
      }
      
      if (checkoutBtn) {
        checkoutBtn.disabled = false;
        checkoutBtn.textContent = originalText;
      }
    }
  } catch (err) {
    console.error("Error checkout:", err);
    const errorMessage = err.message.includes("Network")
      ? "Tidak ada koneksi internet. Periksa koneksi Anda."
      : err.message.includes("timeout")
      ? "Permintaan timeout. Silakan coba lagi."
      : "Terjadi kesalahan saat checkout";
    await showAlert({
      message: errorMessage,
      type: "error",
    });
    
    if (checkoutBtn) {
      checkoutBtn.disabled = false;
      checkoutBtn.textContent = originalText;
    }
  }
});

loadCheckoutData();

document.addEventListener("balanceUpdated", function (e) {
  if (e.detail && e.detail.balance !== undefined) {
    userBalance = e.detail.balance;
    document.getElementById("balanceAmount").textContent = `Rp ${userBalance.toLocaleString("id-ID")}`;
    calculateTotal();
  }
});

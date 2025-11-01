let cartItems = [];
let userBalance = 0;

async function loadCheckoutData() {
  try {
    const [cartRes, profileRes] = await Promise.all([ajaxGet("/api/cart"), ajaxGet("/api/profile")]);

    if (cartRes.ok && cartRes.data.success && cartRes.data.data.length > 0) {
      cartItems = cartRes.data.data.filter((item) => item.is_selected);

      if (cartItems.length > 0) {
        renderProducts(cartItems);
        calculateTotal();
      } else {
        document.getElementById("productsList").innerHTML =
          "<p class='loading-text'>Tidak ada produk yang dipilih untuk checkout</p>";
      }
    } else {
      document.getElementById("productsList").innerHTML = "<p class= 'loading-text'>Keranjang kosong</p>";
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
    document.getElementById("productsList").innerHTML = "<p class='loading-text'>Gagal memuat data</p>";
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
    const productDiv = document.createElement("div");
    productDiv.className = "product-item";
    productDiv.innerHTML = `
            <img src="/image/logo.png" alt="${item.name}" class="product-image" onerror="this.src='/image/logo.png'">
            <div class="product-details">
                <h4 class="product-name">${item.name}</h4>
                <p class="product-store">${item.store_name}</p>
                <div class="product-price-qty">
                    <span class="product-price">Rp ${item.price.toLocaleString("id-ID")}</span>
                    <span class="product-qty">Qty: ${item.quantity}</span>
                </div>
            </div>
        `;
    container.appendChild(productDiv);
  });
}

function calculateTotal() {
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const adminFee = Math.ceil(subtotal * 0.01);
  const total = subtotal + adminFee;
  document.getElementById("subtotal").textContent = `Rp ${subtotal.toLocaleString("id-ID")}`;
  document.getElementById("adminFee").textContent = `Rp ${adminFee.toLocaleString("id-ID")}`;
  document.getElementById("total").textContent = `Rp ${total.toLocaleString("id-ID")}`;
  
  updateBalanceInfo(total);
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

document.getElementById("topUpLink")?.addEventListener("click", (e) => {
  e.preventDefault();
  // Trigger top-up modal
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
  try {
    const res = await ajaxPost("/api/profile/update", { name, address });
    if (res.ok && res.data.success) {
      document.getElementById("userName").textContent = name;
      document.getElementById("userAddress").textContent = address;
      document.getElementById("addressModal").classList.remove("active");
      await showAlert({
        message: "Alamat berhasil diperbarui",
        type: "success",
      });
    } else {
      await showAlert({
        message: res.data.message || "Gagal mengupdate alamat",
        type: "error",
      });
    }
  } catch (err) {
    console.error("Error updating address:", err);
    await showAlert({
      message: "Terjadi kesalahan",
      type: "error",
    });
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

  try {
    const res = await ajaxPost("/api/buyer/orders/checkout", { payment_method: "balance" });
    if (res.ok && res.data.success) {
      await showAlert({
        message: "Pesanan berhasil dibuat!",
        type: "success",
      });
      window.location.href = "/buyer/orders";
    } else {
      await showAlert({
        message: res.data.message || "Gagal membuat pesanan",
        type: "error",
      });
    }
  } catch (err) {
    console.error("Error checkout:", err);
    await showAlert({
      message: "Terjadi kesalahan saat checkout",
      type: "error",
    });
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
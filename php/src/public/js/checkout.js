let cartItems = [];
let userBalance = 0;

async function loadCheckoutData() {
    try {
        const [cartRes, profileRes] = await Promise.all([
            fetch("/api/cart"),
            fetch("/api/profile")
        ]);

        const cartData = await cartRes.json();
        const profileData = await profileRes.json();

        if (cartData.success && cartData.data.length > 0) {
            cartItems = cartData.data;
            renderProducts(cartItems);
            calculateTotal();
        } else {
            document.getElementById("productsList").innerHTML = "<p class= 'loading-text'>Keranjang kosong</p>";
        }

        if (profileData.success && profileData.data) {
            const user = profileData.data;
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
        const res = await fetch("/api/buyer/balance");
        const data = await res.json();
        if (data.success) {
            userBalance = data.balance;
            document.getElementById("balanceAmount").textContent = `Rp ${userBalance.toLocaleString("id-ID")}`;
        }
    } catch (err) {
        console.error("Error loading balance:", err);
    }
}

function renderProducts(items) {
    const container = document.getElementById("productsList");
    container.innerHTML = "";
    items.forEach(item => {
        const productDiv = document.createElement("div");
        productDiv.className = "product-item";
        productDiv.innerHTML = `
            <img src="${item.image_url}" alt="${item.name}" class="product-image" onerror="this.src="/image/placeholder.jpg"">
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
    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const adminFee = Math.ceil(subtotal * 0.01);
    const total = subtotal + adminFee;
    document.getElementById("subtotal").textContent = `Rp ${subtotal.toLocaleString("id-ID")}`;
    document.getElementById("adminFee").textContent = `Rp ${adminFee.toLocaleString("id-ID")}`;
    document.getElementById("total").textContent = `Rp ${total.toLocaleString("id-ID")}`;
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

document.getElementById("addressForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("editName").value;
    const address = document.getElementById("editAddress").value;   
    try {
        const res = await fetch("/api/profile/update", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, address })
        });
        const data = await res.json();
        if (data.success) {
            document.getElementById("userName").textContent = name;
            document.getElementById("userAddress").textContent = address;
            document.getElementById("addressModal").classList.remove("active");
            alert("Alamat berhasil diperbarui");
        } else {
            alert(data.message || "Gagal mengupdate alamat");
        }
    } catch (err) {
        console.error("Error updating address:", err);
        alert("Terjadi kesalahan");
    }
});

document.getElementById("checkoutBtn")?.addEventListener("click", async () => {
    if (cartItems.length === 0) {
        alert("Keranjang kosong");
        return;
    }
    const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const adminFee = Math.ceil(subtotal * 0.01);
    const total = subtotal + adminFee;
    if (userBalance < total) {
        alert("Saldo tidak mencukupi. Silakan top up terlebih dahulu.");
        return;
    }
    const confirmOrder = confirm(`Total pembayaran: Rp ${total.toLocaleString("id-ID")}\nLanjutkan pesanan?`);
    if (!confirmOrder) return;
    try {
        const res = await fetch("/api/buyer/orders/checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ payment_method: "balance" })
        });
        const data = await res.json();
        if (data.success) {
            alert("Pesanan berhasil dibuat!");
            window.location.href = "/buyer/orders";
        } else {
            alert(data.message || "Gagal membuat pesanan");
        }
    } catch (err) {
        console.error("Error checkout:", err);
        alert("Terjadi kesalahan saat checkout");
    }
});

loadCheckoutData();

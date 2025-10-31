let storeData = null;
let allProducts = [];
let categories = [];

async function loadStoreDetail() {
  try {
    const res = await ajaxGet(`/api/buyer/stores/${STORE_ID}`);

    if (res.ok && res.data.success) {
      storeData = res.data.data;
      renderStoreInfo();
      loadProducts();
      loadCategories();
    } else {
      showError();
    }
  } catch (err) {
    console.error("Error loading store:", err);
    showError();
  }
}

function renderStoreInfo() {
  document.getElementById("loadingState").style.display = "none";
  document.getElementById("storeContent").style.display = "block";

  const logoSrc = storeData.store_logo_path || "/image/placeholder.jpg";
  document.getElementById("storeLogo").src = logoSrc;
  document.getElementById("storeName").textContent = storeData.store_name;
  document.getElementById("storeDescription").textContent = storeData.store_description || "Tidak ada deskripsi";

  const joinDate = new Date(storeData.created_at).toLocaleDateString("id-ID", {
    year: "numeric",
    month: "long",
  });
  document.getElementById("joinDate").textContent = joinDate;
}

function createLoadingSkeleton(count = 12) {
  let skeletons = "";
  for (let i = 0; i < count; i++) {
    skeletons += `
            <div class="product-card skeleton">
                <div class="skeleton-image"></div>
                <div class="skeleton-body">
                    <div class="skeleton-title"></div>
                    <div class="skeleton-price"></div>
                    <div class="skeleton-stock"></div>
                </div>
            </div>
        `;
  }
  return skeletons;
}

async function loadProducts() {
  const search = document.getElementById("searchInput").value.trim();
  const category = document.getElementById("categoryFilter").value;

  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (category) params.append("category", category);

  const grid = document.getElementById("productsGrid");
  grid.innerHTML = createLoadingSkeleton(12);

  try {
    const res = await ajaxGet(`/api/buyer/stores/${STORE_ID}/products?${params.toString()}`);

    if (res.ok && res.data.success) {
      allProducts = res.data.data;
      document.getElementById("productCount").textContent = res.data.data.length;
      renderProducts(res.data.data);
    } else {
      grid.innerHTML = '<p class="loading-text">Gagal memuat produk</p>';
    }
  } catch (err) {
    console.error("Error loading products:", err);
    grid.innerHTML = '<p class="loading-text">Gagal memuat produk</p>';
  }
}

function renderProducts(products) {
  const grid = document.getElementById("productsGrid");

  if (products.length === 0) {
    grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-text">Tidak ada produk ditemukan</div>
            </div>
        `;
    return;
  }

  grid.innerHTML = "";

  products.forEach((product) => {
    const card = document.createElement("div");
    card.className = `product-card ${product.stock <= 0 ? "out-of-stock" : ""}`;
    card.style.position = "relative";

    const imageSrc =
      product.main_image_path && product.main_image_path.trim() !== "" ? product.main_image_path : "/images/no-image.png";

    let stockClass = "";
    let stockText = `Stok: ${product.stock}`;

    if (product.stock === 0) {
      stockClass = "out";
      stockText = "Stok Habis";
    } else if (product.stock < 10) {
      stockClass = "low";
    }

    card.innerHTML = `
            <img 
                src="${imageSrc}" 
                alt="${product.product_name}"
                loading="lazy"
                onerror="if (!this.dataset.fallback) { this.dataset.fallback = true; this.src='/images/no-image.png'; }"
            >
            <div class="product-card-body">
                <h4>${product.product_name}</h4>
                <p class="price">Rp ${parseInt(product.price).toLocaleString("id-ID")}</p>
                <p class="stock ${stockClass}">${stockText}</p>
            </div>
        `;

    card.addEventListener("click", () => {
      window.location.href = `/buyer/product/${product.product_id}`;
    });

    grid.appendChild(card);
  });
}

async function loadCategories() {
  try {
    const res = await ajaxGet("/api/categories");

    if (res.ok && res.data.success) {
      categories = res.data.data;
      const select = document.getElementById("categoryFilter");

      res.data.data.forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat.category_id;
        option.textContent = cat.name;
        select.appendChild(option);
      });
    }
  } catch (err) {
    console.error("Error loading categories:", err);
  }
}

function showError() {
  document.getElementById("loadingState").style.display = "none";
  document.getElementById("errorState").style.display = "block";
}

let searchTimeout;
document.getElementById("searchInput")?.addEventListener("input", () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(loadProducts, 500);
});

document.getElementById("searchBtn")?.addEventListener("click", () => {
  loadProducts();
});

document.getElementById("categoryFilter")?.addEventListener("change", () => {
  loadProducts();
});

document.getElementById("searchInput")?.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    loadProducts();
  }
});

loadStoreDetail();

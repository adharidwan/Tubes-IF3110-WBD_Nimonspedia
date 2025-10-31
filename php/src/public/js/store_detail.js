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
      setupDropdownToggle();
    } else {
      showError();
    }
  } catch (err) {
    console.error("Error loading store:", err);
    showError();
  }
}

function setupDropdownToggle() {
  const dropdown = document.getElementById("storeCategoryDropdown");
  const filterBtn = document.getElementById("storeCategoryFilterBtn");

  filterBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdown.classList.toggle("active");
  });

  const filterContent = dropdown?.querySelector(".filter-content");
  filterContent?.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  document.addEventListener("click", () => {
    dropdown?.classList.remove("active");
  });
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

  const categoryCheckboxes = document.querySelectorAll('#storeCategoryFilter input[type="checkbox"]:checked');
  const categoryIds = Array.from(categoryCheckboxes).map((cb) => cb.value);

  console.log("Selected category IDs:", categoryIds);

  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (categoryIds.length > 0) {
    categoryIds.forEach((id) => params.append("category_id[]", id));
  }

  const apiUrl = `/api/buyer/stores/${STORE_ID}/products?${params.toString()}`;
  console.log("API URL:", apiUrl);

  const grid = document.getElementById("productsGrid");
  grid.innerHTML = createLoadingSkeleton(12);

  try {
    const res = await ajaxGet(apiUrl);

    console.log("API Response:", res);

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
      const container = document.getElementById("storeCategoryFilter");

      // Clear existing content
      container.innerHTML = "";

      // Render category checkboxes
      res.data.data.forEach((cat) => {
        const div = document.createElement("div");
        div.className = "category-checkbox-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = `store_cat_${cat.category_id}`;
        checkbox.value = cat.category_id;
        checkbox.name = "store_category";

        const label = document.createElement("label");
        label.htmlFor = `store_cat_${cat.category_id}`;
        label.textContent = cat.category_name;

        div.appendChild(checkbox);
        div.appendChild(label);
        container.appendChild(div);

        // Add change listener to checkbox
        checkbox.addEventListener("change", () => {
          updateCategoryLabel();
          loadProducts();
        });

        // Clicking the div (not checkbox or label) toggles checkbox
        div.addEventListener("click", (e) => {
          if (e.target !== checkbox && e.target !== label) {
            checkbox.checked = !checkbox.checked;
            updateCategoryLabel();
            loadProducts();
          }
        });
      });
    }
  } catch (err) {
    console.error("Error loading categories:", err);
  }
}

function updateCategoryLabel() {
  const checkboxes = document.querySelectorAll('#storeCategoryFilter input[type="checkbox"]:checked');
  const label = document.getElementById("categoryFilterLabel");

  if (checkboxes.length === 0) {
    label.textContent = "Semua Kategori";
  } else if (checkboxes.length === 1) {
    const categoryId = parseInt(checkboxes[0].value);
    const category = categories.find((cat) => cat.category_id === categoryId);
    label.textContent = category ? category.category_name : "Kategori Dipilih";
  } else {
    label.textContent = `${checkboxes.length} Kategori Dipilih`;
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

document.getElementById("searchInput")?.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    loadProducts();
  }
});

loadStoreDetail();

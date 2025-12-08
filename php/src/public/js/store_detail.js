let storeData = null;
let allProducts = [];
let categories = [];
let currentPage = 1;
let itemsPerPage = 12; // Default value

async function loadStoreDetail() {
  try {
    const res = await ajaxGet(`/api/buyer/stores/${STORE_ID}`);

    if (res.ok && res.data.success) {
      storeData = res.data.data;
      renderStoreInfo();
      loadFromURL();
      loadCategories();
      setupDropdownToggle();
      setupFilterHandlers();
    } else {
      showError();
    }
  } catch (err) {
    console.error("Error loading store:", err);
    showError();
  }
}

function loadFromURL() {
  const params = new URLSearchParams(window.location.search);

  // Load search
  const search = params.get("search");
  if (search) {
    document.getElementById("searchInput").value = search;
  }

  // Load price range
  const minPrice = params.get("min_price");
  const maxPrice = params.get("max_price");
  if (minPrice) document.getElementById("minPrice").value = minPrice;
  if (maxPrice) document.getElementById("maxPrice").value = maxPrice;

  // Load items per page
  const limit = params.get("limit");
  if (limit) {
    itemsPerPage = parseInt(limit);
    document.getElementById("itemsPerPage").value = limit;
  }

  // Load page
  const page = parseInt(params.get("page")) || 1;
  currentPage = page;

  // Store categories for later application (ALWAYS reset from URL)
  // Support both 'categories' (old) and 'category_id' (new, matching API)
  const categoryParam = params.get("category_id") || params.get("categories");
  window.pendingStoreCategoryIds = categoryParam ? categoryParam.split(",") : [];

  // DON'T call loadProducts() here - let the caller decide
  // This allows proper sync after popstate events
}

// Apply URL filters to checkboxes (called after categories are loaded)
function applyURLFiltersToCheckboxes() {
  // Uncheck all first
  document.querySelectorAll('#storeCategoryFilter input[type="checkbox"]').forEach((cb) => {
    cb.checked = false;
  });

  // Check only the ones from URL
  if (window.pendingStoreCategoryIds && window.pendingStoreCategoryIds.length > 0) {
    window.pendingStoreCategoryIds.forEach((id) => {
      const checkbox = document.getElementById(`store_cat_${id}`);
      if (checkbox) checkbox.checked = true;
    });
  }

  updateFilterLabel();
  delete window.pendingStoreCategoryIds;
}

function updateURL() {
  const params = new URLSearchParams();

  const search = document.getElementById("searchInput").value.trim();
  if (search) params.set("search", search);

  const categoryCheckboxes = document.querySelectorAll('#storeCategoryFilter input[type="checkbox"]:checked');
  const categoryIds = Array.from(categoryCheckboxes).map((cb) => cb.value);
  if (categoryIds.length > 0) {
    // Use 'category_id' to match API parameter name (instead of 'categories')
    params.set("category_id", categoryIds.join(","));
  }

  const minPrice = document.getElementById("minPrice").value;
  const maxPrice = document.getElementById("maxPrice").value;
  if (minPrice) params.set("min_price", minPrice);
  if (maxPrice) params.set("max_price", maxPrice);

  // Add items per page to URL
  if (itemsPerPage !== 12) params.set("limit", itemsPerPage);

  if (currentPage > 1) params.set("page", currentPage);

  const newURL = `${window.location.pathname}?${params.toString()}`;
  window.history.pushState({}, "", newURL);
}

function setupFilterHandlers() {
  // Apply filter button
  document.getElementById("applyStoreFilter")?.addEventListener("click", () => {
    currentPage = 1;
    loadProducts();
    document.getElementById("storeCategoryDropdown").classList.remove("active");
  });

  // Items per page selector
  document.getElementById("itemsPerPage")?.addEventListener("change", (e) => {
    itemsPerPage = parseInt(e.target.value);
    currentPage = 1; // Reset to first page
    loadProducts();
  });

  // Price range inputs
  document.getElementById("minPrice")?.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      currentPage = 1;
      loadProducts();
    }
  });

  document.getElementById("maxPrice")?.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      currentPage = 1;
      loadProducts();
    }
  });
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

  const logoSrc = storeData.store_logo_path || "/image/logo.png";
  document.getElementById("storeLogo").src = logoSrc;
  document.getElementById("storeName").textContent = storeData.store_name;
  document.getElementById("storeDescription").textContent = storeData.store_description || "Tidak ada deskripsi";

  const joinDate = new Date(storeData.created_at).toLocaleDateString("id-ID", {
    year: "numeric",
    month: "long",
  });
  document.getElementById("joinDate").textContent = joinDate;

  const chatBtn = document.getElementById("storeChatButton");
  if (chatBtn) {
    const params = new URLSearchParams({
      store: storeData.store_id,
      storeName: storeData.store_name,
    });
    chatBtn.href = `/chat?${params.toString()}`;
  }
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
  const minPrice = document.getElementById("minPrice").value.trim();
  const maxPrice = document.getElementById("maxPrice").value.trim();

  const categoryCheckboxes = document.querySelectorAll('#storeCategoryFilter input[type="checkbox"]:checked');
  const categoryIds = Array.from(categoryCheckboxes).map((cb) => cb.value);

  const params = new URLSearchParams();
  if (search) params.append("search", search);
  if (minPrice) params.append("min_price", minPrice);
  if (maxPrice) params.append("max_price", maxPrice);
  if (categoryIds.length > 0) {
    categoryIds.forEach((id) => params.append("category_id[]", id));
  }

  const grid = document.getElementById("productsGrid");
  grid.innerHTML = createLoadingSkeleton(12);

  try {
    const res = await ajaxGet(`/api/buyer/stores/${STORE_ID}/products?${params.toString()}`);

    if (res.ok && res.data.success) {
      allProducts = res.data.data;
      document.getElementById("productCount").textContent = res.data.data.length;

      updateURL();
      renderProductsWithPagination(res.data.data);
      updateFilterLabel();
    } else {
      grid.innerHTML = '<p class="loading-text">Gagal memuat produk</p>';
    }
  } catch (err) {
    console.error("Error loading products:", err);
    grid.innerHTML = '<p class="loading-text">Gagal memuat produk</p>';
  }
}

function renderProductsWithPagination(products) {
  const totalPages = Math.ceil(products.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProducts = products.slice(startIndex, endIndex);

  renderProducts(paginatedProducts);
  renderPagination(totalPages, products.length);
}

function renderPagination(totalPages, totalItems) {
  const container = document.getElementById("storePagination");

  if (!container) {
    return;
  }

  // Always show pagination info, even if only 1 page
  let html = '<div class="pagination-info">Menampilkan ' + totalItems + " produk";
  if (totalPages > 1) {
    html += " (Halaman " + currentPage + " dari " + totalPages + ")";
  }
  html += "</div>";

  // Only show pagination buttons if more than 1 page
  if (totalPages > 1) {
    html += '<div class="pagination-buttons">';

    // Previous button
    if (currentPage > 1) {
      html += '<button class="page-btn" data-page="' + (currentPage - 1) + '">‹ Sebelumnya</button>';
    }

    // Page numbers
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, currentPage + 2);

    if (startPage > 1) {
      html += '<button class="page-btn" data-page="1">1</button>';
      if (startPage > 2) html += '<span class="page-dots">...</span>';
    }

    for (let i = startPage; i <= endPage; i++) {
      const activeClass = i === currentPage ? "active" : "";
      html += '<button class="page-btn ' + activeClass + '" data-page="' + i + '">' + i + "</button>";
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) html += '<span class="page-dots">...</span>';
      html += '<button class="page-btn" data-page="' + totalPages + '">' + totalPages + "</button>";
    }

    // Next button
    if (currentPage < totalPages) {
      html += '<button class="page-btn" data-page="' + (currentPage + 1) + '">Selanjutnya ›</button>';
    }

    html += "</div>";
  }

  container.innerHTML = html;

  // Add click handlers only if there are pagination buttons
  if (totalPages > 1) {
    container.querySelectorAll(".page-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentPage = parseInt(btn.dataset.page);
        renderProductsWithPagination(allProducts);
        updateURL();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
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
      product.main_image_path && product.main_image_path.trim() !== "" ? product.main_image_path : "/image/logo.png";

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
        label.textContent = cat.name;

        div.appendChild(checkbox);
        div.appendChild(label);
        container.appendChild(div);

        // Add change listener to checkbox
        checkbox.addEventListener("change", () => {
          updateFilterLabel();
        });

        // Clicking the div (not checkbox or label) toggles checkbox
        div.addEventListener("click", (e) => {
          if (e.target !== checkbox && e.target !== label) {
            checkbox.checked = !checkbox.checked;
            updateFilterLabel();
          }
        });
      });

      // Apply URL filters AFTER categories are loaded
      applyURLFiltersToCheckboxes();

      // Load products after categories and filters are applied
      loadProducts();
    }
  } catch (err) {
    console.error("Error loading categories:", err);
  }
}

function updateFilterLabel() {
  const checkboxes = document.querySelectorAll('#storeCategoryFilter input[type="checkbox"]:checked');
  const label = document.getElementById("categoryFilterLabel");
  const minPrice = document.getElementById("minPrice").value;
  const maxPrice = document.getElementById("maxPrice").value;

  let parts = [];

  if (checkboxes.length === 1) {
    const categoryId = parseInt(checkboxes[0].value);
    const category = categories.find((cat) => cat.category_id === categoryId);
    parts.push(category ? category.name : "1 Kategori");
  } else if (checkboxes.length > 1) {
    parts.push(`${checkboxes.length} Kategori`);
  }

  if (minPrice || maxPrice) {
    parts.push("Harga");
  }

  if (parts.length === 0) {
    label.textContent = "Filter";
  } else {
    label.textContent = parts.join(", ");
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

// Handle browser back/forward
window.addEventListener("popstate", (event) => {
  loadFromURL();
  applyURLFiltersToCheckboxes(); // Sync checkboxes after URL changes
  loadProducts();
});

loadStoreDetail();

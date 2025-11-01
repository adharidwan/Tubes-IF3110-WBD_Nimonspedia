// Product Discovery for Landing Page (Guest User)
let debounceTimeout;
let currentPage = 1;

const searchInput = document.getElementById("homeSearchInput");
const categoryFilter = document.getElementById("homeCategoryFilter");
const minPrice = document.getElementById("homeMinPrice");
const maxPrice = document.getElementById("homeMaxPrice");
const searchBtn = document.getElementById("homeSearchBtn");
const applyFilterBtn = document.getElementById("homeApplyFilter");

async function fetchProducts(shouldScroll = false) {
  const search = searchInput?.value.trim() || "";
  const categoryId = categoryFilter?.value || "";
  const minPriceVal = minPrice?.value || "";
  const maxPriceVal = maxPrice?.value || "";

  const params = new URLSearchParams();
  params.append("page", currentPage);
  params.append("limit", 8); // Show 8 products on landing page

  if (search) params.append("search", search);
  if (categoryId) params.append("category_id", categoryId);
  if (minPriceVal) params.append("min_price", minPriceVal);
  if (maxPriceVal) params.append("max_price", maxPriceVal);

  // Update URL without reload
  const newUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.pushState({ page: currentPage }, "", newUrl);

  const grid = document.getElementById("homeProductGrid");
  grid.innerHTML = createLoadingSkeleton(8); // Loading skeleton

  try {
    const res = await ajaxGet(`/api/products?${params.toString()}`);

    if (!res.ok || !res.data.success || !res.data.data || res.data.data.length === 0) {
      grid.innerHTML = `<p class="loading-text">Tidak ada produk ditemukan.</p>`;
      document.getElementById("homePagination").innerHTML = "";
      return;
    }

    renderProducts(res.data.data);

    if (res.data.pagination) {
      renderPagination(res.data.pagination);
    } else {
      document.getElementById("homePagination").innerHTML = "";
    }

    if (shouldScroll) {
      document.querySelector(".product-discovery").scrollIntoView({ behavior: "smooth" });
    }
  } catch (err) {
    console.error("Error loading products:", err);
    grid.innerHTML = `<p class="loading-text">Gagal memuat produk.</p>`;
    document.getElementById("homePagination").innerHTML = "";
  }
}

function createLoadingSkeleton(count = 8) {
  let skeletons = "";
  for (let i = 0; i < count; i++) {
    skeletons += `
      <div class="product-card skeleton">
        <div class="skeleton-image"></div>
        <div class="skeleton-body">
          <div class="skeleton-title"></div>
          <div class="skeleton-price"></div>
          <div class="skeleton-store"></div>
          <div class="skeleton-stock"></div>
        </div>
      </div>
    `;
  }
  return skeletons;
}

function renderProducts(products) {
  const grid = document.getElementById("homeProductGrid");
  grid.innerHTML = "";
  products.forEach((p) => {
    const card = document.createElement("div");
    card.className = `product-card ${p.stock <= 0 ? "out-of-stock" : ""}`;
    const imageSrc = p.main_image_path && p.main_image_path.trim() !== "" ? p.main_image_path : "/images/no-image.png";
    card.innerHTML = `
      <img 
        src="${imageSrc}" 
        alt="${p.product_name}" 
        loading="lazy"
        onerror="if (!this.dataset.fallback) { this.dataset.fallback = true; this.src='/images/no-image.png'; }"
      >
      <div class="card-body">
        <h4>${p.product_name}</h4>
        <p class="price">Rp ${p.price.toLocaleString("id-ID")}</p>
        <p class="store store-link" data-store-id="${p.store_id}">${p.store_name || "Toko ID: " + p.store_id}</p>
        <p class="stock">Stok: ${p.stock}</p>
      </div>
    `;

    // Event listener untuk card
    card.addEventListener("click", (e) => {
      if (!e.target.classList.contains("store-link")) {
        window.location.href = `/product/${p.product_id}`;
      }
    });

    // Event listener untuk nama toko
    const storeElement = card.querySelector(".store-link");
    storeElement.addEventListener("click", (e) => {
      e.stopPropagation(); // stop bubbling ke card
      window.location.href = `/store/${p.store_id}`;
    });

    grid.appendChild(card);
  });
}

function renderPagination(pagination) {
  const container = document.getElementById("homePagination");
  container.innerHTML = "";

  if (pagination.total_pages <= 1) return;

  const prevBtn = document.createElement("button");
  prevBtn.innerHTML = "&laquo; Prev";
  prevBtn.className = "pagination-arrow";
  prevBtn.disabled = !pagination.has_prev;
  prevBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (pagination.has_prev) {
      currentPage--;
      fetchProducts(true);
    }
  });
  container.appendChild(prevBtn);

  const maxVisible = 5;
  let startPage = Math.max(1, pagination.current_page - Math.floor(maxVisible / 2));
  let endPage = Math.min(pagination.total_pages, startPage + maxVisible - 1);

  if (endPage - startPage + 1 < maxVisible) {
    startPage = Math.max(1, endPage - maxVisible + 1);
  }

  if (startPage > 1) {
    const firstBtn = createPageButton(1, pagination);
    container.appendChild(firstBtn);

    if (startPage > 2) {
      const dots = document.createElement("span");
      dots.textContent = "...";
      dots.className = "pagination-dots";
      container.appendChild(dots);
    }
  }

  for (let i = startPage; i <= endPage; i++) {
    const btn = createPageButton(i, pagination);
    container.appendChild(btn);
  }

  if (endPage < pagination.total_pages) {
    if (endPage < pagination.total_pages - 1) {
      const dots = document.createElement("span");
      dots.textContent = "...";
      dots.className = "pagination-dots";
      container.appendChild(dots);
    }

    const lastBtn = createPageButton(pagination.total_pages, pagination);
    container.appendChild(lastBtn);
  }

  const nextBtn = document.createElement("button");
  nextBtn.innerHTML = "Next &raquo;";
  nextBtn.className = "pagination-arrow";
  nextBtn.disabled = !pagination.has_next;
  nextBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (pagination.has_next) {
      currentPage++;
      fetchProducts(true);
    }
  });
  container.appendChild(nextBtn);
}

function createPageButton(pageNum, pagination) {
  const btn = document.createElement("button");
  btn.textContent = pageNum;
  btn.className = pageNum === pagination.current_page ? "active" : "";
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    currentPage = pageNum;
    fetchProducts(true);
  });
  return btn;
}

async function loadCategories() {
  try {
    const res = await ajaxGet("/api/categories");

    if (res.ok && res.data.success && res.data.data) {
      res.data.data.forEach((cat) => {
        const option = document.createElement("option");
        option.value = cat.category_id;
        option.textContent = cat.category_name;
        categoryFilter.appendChild(option);
      });
    }
  } catch (err) {
    console.error("Failed to load categories:", err);
  }
}

// Event Listeners
searchInput?.addEventListener("input", () => {
  clearTimeout(debounceTimeout);
  debounceTimeout = setTimeout(() => {
    currentPage = 1;
    fetchProducts(false);
  }, 500); // 500ms debounce
});

searchBtn?.addEventListener("click", () => {
  currentPage = 1;
  fetchProducts(false);
});

applyFilterBtn?.addEventListener("click", () => {
  currentPage = 1;
  fetchProducts(false);
});

searchInput?.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    currentPage = 1;
    fetchProducts(false);
  }
});

// Load filters from URL on page load
function loadFromURL() {
  const urlParams = new URLSearchParams(window.location.search);

  const page = urlParams.get("page");
  const search = urlParams.get("search");
  const categoryId = urlParams.get("category_id");
  const minPriceVal = urlParams.get("min_price");
  const maxPriceVal = urlParams.get("max_price");

  if (page) currentPage = parseInt(page);
  if (search && searchInput) searchInput.value = search;
  if (categoryId && categoryFilter) categoryFilter.value = categoryId;
  if (minPriceVal && minPrice) minPrice.value = minPriceVal;
  if (maxPriceVal && maxPrice) maxPrice.value = maxPriceVal;
}

// Handle browser back/forward
window.addEventListener("popstate", (event) => {
  loadFromURL();
  fetchProducts(false);
});

// Initialize
loadFromURL();
loadCategories();
fetchProducts(false);

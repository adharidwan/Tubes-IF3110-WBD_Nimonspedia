// Product Discovery for Landing Page (Guest User)
let debounceTimeout;
let currentPage = 1;
let itemsPerPage = 8;
let selectedCategories = [];

const searchInput = document.getElementById("homeSearchInput");
const categoryDropdownBtn = document.getElementById("homeCategoryDropdownBtn");
const categoryDropdown = document.getElementById("homeCategoryDropdown");
const categoryFilter = document.getElementById("homeCategoryFilter");
const minPrice = document.getElementById("homeMinPrice");
const maxPrice = document.getElementById("homeMaxPrice");
const searchBtn = document.getElementById("homeSearchBtn");
const applyFilterBtn = document.getElementById("homeApplyFilter");
const itemsPerPageSelect = document.getElementById("homeItemsPerPage");

// Toggle category dropdown
categoryDropdownBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const wrapper = document.querySelector(".filter-dropdown-wrapper");
  wrapper.classList.toggle("active");
});

// Close dropdown when clicking outside
document.addEventListener("click", (e) => {
  const wrapper = document.querySelector(".filter-dropdown-wrapper");
  if (wrapper && !wrapper.contains(e.target)) {
    wrapper.classList.remove("active");
  }
});

// Items per page change
itemsPerPageSelect?.addEventListener("change", () => {
  itemsPerPage = parseInt(itemsPerPageSelect.value);
  currentPage = 1;
  fetchProducts(false);
});

async function fetchProducts(shouldScroll = false) {
  const search = searchInput?.value.trim() || "";
  const minPriceVal = minPrice?.value || "";
  const maxPriceVal = maxPrice?.value || "";

  const params = new URLSearchParams();
  params.append("page", currentPage);
  params.append("limit", itemsPerPage);

  if (search) params.append("search", search);

  // Add selected categories
  if (selectedCategories.length > 0) {
    selectedCategories.forEach((catId) => {
      params.append("category_id[]", catId);
    });
  }

  if (minPriceVal) params.append("min_price", minPriceVal);
  if (maxPriceVal) params.append("max_price", maxPriceVal);

  // Update URL without reload
  const newUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.pushState({ page: currentPage }, "", newUrl);

  // Update active filters display
  updateActiveFilters(search, selectedCategories, minPriceVal, maxPriceVal);

  const grid = document.getElementById("homeProductGrid");
  grid.innerHTML = createLoadingSkeleton(itemsPerPage);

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

function updateActiveFilters(search, categoryIds, minPriceVal, maxPriceVal) {
  const container = document.getElementById("homeActiveFilters");
  if (!container) return;

  container.innerHTML = "";
  let hasFilters = false;

  // Search filter
  if (search) {
    hasFilters = true;
    const tag = createFilterTag(`Pencarian: "${search}"`, () => {
      searchInput.value = "";
      currentPage = 1;
      fetchProducts(false);
    });
    container.appendChild(tag);
  }

  // Category filters
  if (categoryIds && categoryIds.length > 0) {
    hasFilters = true;
    categoryIds.forEach((catId) => {
      const checkbox = document.querySelector(`input[name="category"][value="${catId}"]`);
      if (checkbox) {
        const categoryName = checkbox.nextElementSibling?.textContent || `Kategori ${catId}`;
        const tag = createFilterTag(`Kategori: ${categoryName}`, () => {
          checkbox.checked = false;
          selectedCategories = selectedCategories.filter((id) => id !== catId);
          updateCategoryLabel();
          currentPage = 1;
          fetchProducts(false);
        });
        container.appendChild(tag);
      }
    });
  }

  // Price filter
  if (minPriceVal || maxPriceVal) {
    hasFilters = true;
    let priceText = "Harga: ";
    if (minPriceVal && maxPriceVal) {
      priceText += `Rp ${parseInt(minPriceVal).toLocaleString("id-ID")} - Rp ${parseInt(maxPriceVal).toLocaleString("id-ID")}`;
    } else if (minPriceVal) {
      priceText += `> Rp ${parseInt(minPriceVal).toLocaleString("id-ID")}`;
    } else {
      priceText += `< Rp ${parseInt(maxPriceVal).toLocaleString("id-ID")}`;
    }
    const tag = createFilterTag(priceText, () => {
      minPrice.value = "";
      maxPrice.value = "";
      currentPage = 1;
      fetchProducts(false);
    });
    container.appendChild(tag);
  }

  // Show/hide container
  container.style.display = hasFilters ? "flex" : "none";
}

function createFilterTag(text, onRemove) {
  const tag = document.createElement("div");
  tag.className = "filter-tag";
  tag.innerHTML = `
    <span>${text}</span>
    <span class="filter-tag-close" role="button" aria-label="Hapus filter">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </span>
  `;
  tag.querySelector(".filter-tag-close").addEventListener("click", onRemove);
  return tag;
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
      categoryFilter.innerHTML = "";
      res.data.data.forEach((cat) => {
        const item = document.createElement("div");
        item.className = "category-checkbox-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.name = "category";
        checkbox.value = cat.category_id;
        checkbox.id = `cat-${cat.category_id}`;

        const label = document.createElement("label");
        label.htmlFor = `cat-${cat.category_id}`;
        label.textContent = cat.name;

        checkbox.addEventListener("change", (e) => {
          if (e.target.checked) {
            selectedCategories.push(cat.category_id.toString());
          } else {
            selectedCategories = selectedCategories.filter((id) => id !== cat.category_id.toString());
          }
          updateCategoryLabel();
        });

        // Make the whole item clickable
        item.addEventListener("click", (e) => {
          // Prevent double-triggering if checkbox itself is clicked
          if (e.target === checkbox || e.target === label) return;

          checkbox.checked = !checkbox.checked;
          checkbox.dispatchEvent(new Event("change"));
        });

        item.appendChild(checkbox);
        item.appendChild(label);
        categoryFilter.appendChild(item);
      });

      // Apply URL filters AFTER categories are loaded
      applyURLFiltersToCheckboxes();
    }
  } catch (err) {
    console.error("Failed to load categories:", err);
  }
}

function updateCategoryLabel() {
  const label = document.getElementById("categoryDropdownLabel");
  if (!label) return;

  if (selectedCategories.length === 0) {
    label.textContent = "Semua Kategori";
  } else if (selectedCategories.length === 1) {
    const checkbox = document.querySelector(`input[name="category"][value="${selectedCategories[0]}"]`);
    label.textContent = checkbox?.nextElementSibling?.textContent || "1 Kategori";
  } else {
    label.textContent = `${selectedCategories.length} Kategori`;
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
  const categoryIds = urlParams.getAll("category_id[]");
  const minPriceVal = urlParams.get("min_price");
  const maxPriceVal = urlParams.get("max_price");
  const itemsPerPageVal = urlParams.get("limit");

  if (page) currentPage = parseInt(page);
  if (search && searchInput) searchInput.value = search;
  if (minPriceVal && minPrice) minPrice.value = minPriceVal;
  if (maxPriceVal && maxPrice) maxPrice.value = maxPriceVal;
  if (itemsPerPageVal && itemsPerPageSelect) {
    itemsPerPage = parseInt(itemsPerPageVal);
    itemsPerPageSelect.value = itemsPerPageVal;
  }

  // Load selected categories (ALWAYS reset from URL)
  selectedCategories = categoryIds.length > 0 ? categoryIds.map((id) => id.toString()) : [];

  // DON'T sync checkboxes here - they don't exist yet
  // syncCheckboxesWithSelectedCategories() will be called after categories load
}

// Sync checkboxes with selectedCategories array
function syncCheckboxesWithSelectedCategories() {
  // Uncheck all checkboxes first
  document.querySelectorAll('input[name="category"]').forEach((cb) => {
    cb.checked = false;
  });

  // Check only the ones in selectedCategories
  selectedCategories.forEach((catId) => {
    const checkbox = document.querySelector(`input[name="category"][value="${catId}"]`);
    if (checkbox) {
      checkbox.checked = true;
    }
  });

  updateCategoryLabel();
}

// Apply URL filters to checkboxes (called after categories are loaded)
function applyURLFiltersToCheckboxes() {
  syncCheckboxesWithSelectedCategories();
}

// Handle browser back/forward
window.addEventListener("popstate", (event) => {
  loadFromURL();
  syncCheckboxesWithSelectedCategories(); // Sync checkboxes after URL changes
  fetchProducts(false);
});

// Initialize
loadFromURL();
loadCategories();
fetchProducts(false);

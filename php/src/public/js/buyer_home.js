let debounceTimeout;
let currentPage = 1;
let itemsPerPage = 12;
let selectedCategories = []; // Track selected categories globally

const homeSearchInput = document.getElementById("homeSearchInput");
const homeCategoryFilter = document.getElementById("homeCategoryFilter");
const homeMinPrice = document.getElementById("homeMinPrice");
const homeMaxPrice = document.getElementById("homeMaxPrice");
const homeSearchBtn = document.getElementById("homeSearchBtn");
const homeApplyFilterBtn = document.getElementById("homeApplyFilterBtn");
const itemsPerPageSelect = document.getElementById("itemsPerPage");

async function fetchProducts(shouldScroll = false) {
  const search = homeSearchInput?.value.trim() || "";
  const minPrice = homeMinPrice?.value || "";
  const maxPrice = homeMaxPrice?.value || "";

  console.log("[fetchProducts] selectedCategories:", selectedCategories); // DEBUG

  // Use selectedCategories array instead of reading checkboxes
  const params = new URLSearchParams();
  params.append("page", currentPage);
  params.append("limit", itemsPerPage);

  if (search) params.append("search", search);

  if (selectedCategories.length > 0) {
    selectedCategories.forEach((id) => params.append("category_id[]", id));
  }

  if (minPrice) params.append("min_price", minPrice);
  if (maxPrice) params.append("max_price", maxPrice);

  console.log("[fetchProducts] API params:", params.toString()); // DEBUG

  const newUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.pushState({ page: currentPage }, "", newUrl);

  updateFilterLabel();

  const grid = document.getElementById("productGrid");
  grid.innerHTML = createLoadingSkeleton(itemsPerPage);

  try {
    const res = await ajaxGet(`/api/products?${params.toString()}`);

    if (!res.ok || !res.data.success || !res.data.data || res.data.data.length === 0) {
      grid.innerHTML = `<p class="loading-text">Tidak ada produk ditemukan.</p>`;
      document.getElementById("pagination").innerHTML = "";
      return;
    }

    renderProducts(res.data.data);

    if (res.data.pagination) {
      renderPagination(res.data.pagination);
    } else {
      document.getElementById("pagination").innerHTML = "";
    }

    if (shouldScroll) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  } catch (err) {
    console.error("Error loading products:", err);
    grid.innerHTML = `<p class="loading-text">Gagal memuat produk.</p>`;
    document.getElementById("pagination").innerHTML = "";
  }
}

function createLoadingSkeleton(count = 12) {
  let skeletons = "";
  for (let i = 0; i < count; i++) {
    skeletons += `
      <div class="product-card skeleton" aria-hidden="true">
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
  const grid = document.getElementById("productGrid");
  grid.innerHTML = "";

  products.forEach((p) => {
    const card = document.createElement("div");
    card.className = `product-card ${p.stock <= 0 ? "out-of-stock" : ""}`;
    card.setAttribute("role", "article");
    card.setAttribute("aria-label", `Produk: ${p.product_name}`);

    const imageSrc = p.main_image_path && p.main_image_path.trim() !== "" ? p.main_image_path : "/images/no-image.png";
    const storeName = p.store_name || `Toko ID: ${p.store_id}`;

    card.innerHTML = `
      <img 
        src="${imageSrc}" 
        alt="Gambar produk ${p.product_name}" 
        loading="lazy"
        onerror="if (!this.dataset.fallback) { this.dataset.fallback = true; this.src='/images/no-image.png'; }"
      >
      <div class="card-body">
        <h4>${p.product_name}</h4>
        <p class="price">Rp ${p.price.toLocaleString("id-ID")}</p>
        <a href="/store/${p.store_id}" class="store" onclick="event.stopPropagation()" aria-label="Kunjungi toko ${storeName}">
          ${storeName}
        </a>
        <p class="stock">Stok: ${p.stock > 0 ? p.stock : "Habis"}</p>
      </div>
    `;

    card.addEventListener("click", () => {
      window.location.href = `/buyer/product/${p.product_id}`;
    });

    // Make card keyboard accessible
    card.setAttribute("tabindex", "0");
    card.addEventListener("keypress", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        window.location.href = `/buyer/product/${p.product_id}`;
      }
    });

    grid.appendChild(card);
  });
}

function renderPagination(pagination) {
  const container = document.getElementById("pagination");
  container.innerHTML = "";

  if (pagination.total_pages <= 1) return;

  const prevBtn = document.createElement("button");
  prevBtn.innerHTML = "&laquo; Prev";
  prevBtn.className = "pagination-arrow";
  prevBtn.disabled = !pagination.has_prev;
  prevBtn.setAttribute("aria-label", "Halaman sebelumnya");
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
      dots.setAttribute("aria-hidden", "true");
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
      dots.setAttribute("aria-hidden", "true");
      container.appendChild(dots);
    }

    const lastBtn = createPageButton(pagination.total_pages, pagination);
    container.appendChild(lastBtn);
  }

  const nextBtn = document.createElement("button");
  nextBtn.innerHTML = "Next &raquo;";
  nextBtn.className = "pagination-arrow";
  nextBtn.disabled = !pagination.has_next;
  nextBtn.setAttribute("aria-label", "Halaman selanjutnya");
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
  btn.setAttribute("aria-label", `Halaman ${pageNum}`);
  btn.setAttribute("aria-current", pageNum === pagination.current_page ? "page" : "false");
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
      const container = homeCategoryFilter;
      container.innerHTML = "";

      res.data.data.forEach((cat) => {
        const div = document.createElement("div");
        div.className = "category-checkbox-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = `cat_${cat.category_id}`;
        checkbox.value = cat.category_id;
        checkbox.name = "category_ids";

        const label = document.createElement("label");
        label.htmlFor = `cat_${cat.category_id}`;
        label.textContent = cat.name || cat.category_name || "Kategori";

        div.appendChild(checkbox);
        div.appendChild(label);
        container.appendChild(div);

        checkbox.addEventListener("change", () => {
          // Update selectedCategories array when checkbox changes
          if (checkbox.checked) {
            if (!selectedCategories.includes(cat.category_id.toString())) {
              selectedCategories.push(cat.category_id.toString());
            }
          } else {
            selectedCategories = selectedCategories.filter((id) => id !== cat.category_id.toString());
          }
          updateFilterLabel();
        });

        div.addEventListener("click", (e) => {
          if (e.target !== checkbox && e.target !== label) {
            checkbox.checked = !checkbox.checked;
            checkbox.dispatchEvent(new Event("change"));
          }
        });
      });

      // Apply URL filters AFTER categories are loaded
      applyURLFiltersToCheckboxes();
    }
  } catch (err) {
    console.error("Error loading categories:", err);
  }
}

function updateFilterLabel() {
  const categoryCheckboxes = document.querySelectorAll('#homeCategoryFilter input[type="checkbox"]:checked');
  const label = document.getElementById("homeFilterLabel");
  const minPrice = homeMinPrice?.value || "";
  const maxPrice = homeMaxPrice?.value || "";

  let parts = [];

  if (categoryCheckboxes.length > 0) {
    parts.push(`${categoryCheckboxes.length} Kategori`);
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

// Setup dropdown toggle with aria-expanded
const homeFilterDropdown = document.getElementById("homeFilterDropdown");
const homeFilterBtn = document.getElementById("homeFilterBtn");

homeFilterBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const isActive = homeFilterDropdown?.classList.toggle("active");
  homeFilterBtn.setAttribute("aria-expanded", isActive ? "true" : "false");
});

const homeFilterContent = homeFilterDropdown?.querySelector(".home-filter-content");
homeFilterContent?.addEventListener("click", (e) => {
  e.stopPropagation();
});

document.addEventListener("click", () => {
  if (homeFilterDropdown?.classList.contains("active")) {
    homeFilterDropdown.classList.remove("active");
    homeFilterBtn?.setAttribute("aria-expanded", "false");
  }
});

homeSearchInput?.addEventListener("input", () => {
  clearTimeout(debounceTimeout);
  debounceTimeout = setTimeout(() => {
    currentPage = 1;
    fetchProducts(false);
  }, 500);
});

homeSearchBtn?.addEventListener("click", () => {
  currentPage = 1;
  fetchProducts(false);
});

homeApplyFilterBtn?.addEventListener("click", () => {
  currentPage = 1;
  fetchProducts(false);
  homeFilterDropdown?.classList.remove("active");
  homeFilterBtn?.setAttribute("aria-expanded", "false");
});

homeSearchInput?.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    currentPage = 1;
    fetchProducts(false);
  }
});

function loadFromURL() {
  const urlParams = new URLSearchParams(window.location.search);

  const page = urlParams.get("page");
  const limit = urlParams.get("limit");
  const search = urlParams.get("search");
  const categoryIds = urlParams.getAll("category_id[]");
  const minPrice = urlParams.get("min_price");
  const maxPrice = urlParams.get("max_price");

  console.log("[loadFromURL] categoryIds from URL:", categoryIds); // DEBUG

  if (page) currentPage = parseInt(page);
  if (limit && [4, 8, 12, 20].includes(parseInt(limit))) {
    itemsPerPage = parseInt(limit);
    if (itemsPerPageSelect) itemsPerPageSelect.value = itemsPerPage;
  }
  if (search && homeSearchInput) homeSearchInput.value = search;

  // Load selected categories (ALWAYS reset from URL)
  selectedCategories = categoryIds.length > 0 ? categoryIds.map((id) => id.toString()) : [];

  console.log("[loadFromURL] selectedCategories set to:", selectedCategories); // DEBUG

  if (minPrice && homeMinPrice) homeMinPrice.value = minPrice;
  if (maxPrice && homeMaxPrice) homeMaxPrice.value = maxPrice;

  // DON'T call fetchProducts() here - let the caller decide
  // This allows proper sync after popstate events
}

// Sync checkboxes with selectedCategories array
function syncCheckboxesWithSelectedCategories() {
  // Uncheck all first
  document.querySelectorAll('#homeCategoryFilter input[type="checkbox"]').forEach((cb) => {
    cb.checked = false;
  });

  // Check only the ones in selectedCategories
  selectedCategories.forEach((catId) => {
    const checkbox = document.querySelector(`#homeCategoryFilter input[value="${catId}"]`);
    if (checkbox) {
      checkbox.checked = true;
    }
  });

  updateFilterLabel();
}

// Apply URL filters to checkboxes (called after categories are loaded)
function applyURLFiltersToCheckboxes() {
  syncCheckboxesWithSelectedCategories();
}

// Handle items per page change
if (itemsPerPageSelect) {
  itemsPerPageSelect.addEventListener("change", () => {
    itemsPerPage = parseInt(itemsPerPageSelect.value);
    currentPage = 1;
    fetchProducts(false);
  });
}

// Handle browser back/forward
window.addEventListener("popstate", (event) => {
  console.log("[popstate] Browser back/forward detected"); // DEBUG
  loadFromURL();
  syncCheckboxesWithSelectedCategories(); // Sync checkboxes after URL changes
  fetchProducts(false);
});

loadFromURL();
loadCategories();
fetchProducts(false);

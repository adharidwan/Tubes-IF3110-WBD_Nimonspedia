let debounceTimeout;
let currentPage = 1;

const navSearchInput = document.getElementById('navSearchInput');
const navCategoryFilter = document.getElementById('navCategoryFilter');
const navMinPrice = document.getElementById('navMinPrice');
const navMaxPrice = document.getElementById('navMaxPrice');
const navSearchBtn = document.getElementById('navSearchBtn');
const applyFilterBtn = document.getElementById('applyFilterBtn');

async function fetchProducts(shouldScroll = false) {
  const search = navSearchInput?.value.trim() || '';
  const category = navCategoryFilter?.value || '';
  const minPrice = navMinPrice?.value || '';
  const maxPrice = navMaxPrice?.value || '';

  const params = new URLSearchParams({
    search,
    category,
    min_price: minPrice,
    max_price: maxPrice,
    page: currentPage
  });

  const grid = document.getElementById('productGrid');
  grid.innerHTML = `<p class="loading-text">Memuat produk...</p>`;

  try {
    const res = await fetch(`/api/products?${params.toString()}`);
    const data = await res.json();

    if (!data.success || !data.data || data.data.length === 0) {
      grid.innerHTML = `<p class="loading-text">Tidak ada produk ditemukan.</p>`;
      document.getElementById('pagination').innerHTML = '';
      return;
    }

    renderProducts(data.data);

    if (data.pagination) {
      renderPagination(data.pagination);
    } else {
      document.getElementById('pagination').innerHTML = '';
    }

    if (shouldScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  } catch (err) {
    grid.innerHTML = `<p class="loading-text">Gagal memuat produk.</p>`;
    document.getElementById('pagination').innerHTML = '';
  }
}

function renderProducts(products) {
  const grid = document.getElementById('productGrid');
  grid.innerHTML = '';

  products.forEach(p => {
    const card = document.createElement('div');
    card.className = `product-card ${p.stock <= 0 ? 'out-of-stock' : ''}`;

    const imageSrc =
      p.main_image_path && p.main_image_path.trim() !== ''
        ? p.main_image_path
        : '/images/no-image.png';

    card.innerHTML = `
      <img 
        src="${imageSrc}" 
        alt="${p.product_name}" 
        onerror="if (!this.dataset.fallback) { this.dataset.fallback = true; this.src='/images/no-image.png'; }"
      >
      <div class="card-body">
        <h4>${p.product_name}</h4>
        <p class="price">Rp ${p.price.toLocaleString('id-ID')}</p>
        <p class="store">${p.store_name || 'Toko ID: ' + p.store_id}</p>
        <p class="stock">Stok: ${p.stock}</p>
      </div>
    `;

    card.addEventListener('click', () => {
      window.location.href = `/buyer/product/${p.product_id}`;
    });

    grid.appendChild(card);
  });
}

function renderPagination(pagination) {
  const container = document.getElementById('pagination');
  container.innerHTML = '';

  if (pagination.total_pages <= 1) return;

  for (let i = 1; i <= pagination.total_pages; i++) {
    const btn = document.createElement('button');
    btn.textContent = i;
    btn.className = i === pagination.current_page ? 'active' : '';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      currentPage = i;
      fetchProducts(true);
    });
    container.appendChild(btn);
  }
}

async function loadCategories() {
  try {
    const res = await fetch('/api/categories');
    const data = await res.json();

    if (data.success && data.data) {
      data.data.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.category_id;
        option.textContent = cat.category_name;
        navCategoryFilter.appendChild(option);
      });
    }
  } catch (err) {}
}

navSearchInput?.addEventListener('input', () => {
  clearTimeout(debounceTimeout);
  debounceTimeout = setTimeout(() => {
    currentPage = 1;
    fetchProducts(false);
  }, 500);
});

navSearchBtn?.addEventListener('click', () => {
  currentPage = 1;
  fetchProducts(false);
});

applyFilterBtn?.addEventListener('click', () => {
  currentPage = 1;
  fetchProducts(false);
  document.getElementById('filterDropdown')?.classList.remove('active');
});

navSearchInput?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    currentPage = 1;
    fetchProducts(false);
  }
});

loadCategories();
fetchProducts(false);

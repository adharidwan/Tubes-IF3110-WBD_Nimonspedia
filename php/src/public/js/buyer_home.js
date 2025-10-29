let debounceTimeout;
let currentPage = 1;

const navSearchInput = document.getElementById('navSearchInput');
const navCategoryFilter = document.getElementById('navCategoryFilter');
const navMinPrice = document.getElementById('navMinPrice');
const navMaxPrice = document.getElementById('navMaxPrice');
const navSearchBtn = document.getElementById('navSearchBtn');
const applyFilterBtn = document.getElementById('applyFilterBtn');

async function fetchProducts() {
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

    if (!data.success || data.data.length === 0) {
      grid.innerHTML = `<p class="loading-text">Tidak ada produk ditemukan.</p>`;
      return;
    }

    renderProducts(data.data);
    renderPagination(data.pagination);
  } catch (err) {
    grid.innerHTML = `<p class="loading-text">Gagal memuat produk.</p>`;
    console.error(err);
  }
}

function renderProducts(products) {
  const grid = document.getElementById('productGrid');
  grid.innerHTML = '';

  products.forEach(p => {
    const card = document.createElement('div');
    card.className = `product-card ${p.stock <= 0 ? 'out-of-stock' : ''}`;
    card.innerHTML = `
      <img src="${p.image_url}" alt="${p.name}" onerror="this.src='/image/placeholder.jpg'">
      <div class="card-body">
        <h4>${p.name}</h4>
        <p class="price">Rp ${p.price.toLocaleString('id-ID')}</p>
        <p class="store">${p.store_name}</p>
      </div>
    `;
    card.addEventListener('click', () => {
      window.location.href = `/buyer/product/${p.id}`;
    });
    grid.appendChild(card);
  });
}

function renderPagination(pagination) {
  const container = document.getElementById('pagination');
  container.innerHTML = '';

  for (let i = 1; i <= pagination.total_pages; i++) {
    const btn = document.createElement('button');
    btn.textContent = i;
    btn.className = i === pagination.current_page ? 'active' : '';
    btn.addEventListener('click', () => {
      currentPage = i;
      fetchProducts();
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
        option.value = cat.id;
        option.textContent = cat.name;
        navCategoryFilter.appendChild(option);
      });
    }
  } catch (err) {
    console.error('Error loading categories:', err);
  }
}

navSearchInput?.addEventListener('input', () => {
  clearTimeout(debounceTimeout);
  debounceTimeout = setTimeout(() => {
    currentPage = 1;
    fetchProducts();
  }, 500);
});

navSearchBtn?.addEventListener('click', () => {
  currentPage = 1;
  fetchProducts();
});

applyFilterBtn?.addEventListener('click', () => {
  currentPage = 1;
  fetchProducts();
  document.getElementById('filterDropdown')?.classList.remove('active');
});

navSearchInput?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    currentPage = 1;
    fetchProducts();
  }
});

loadCategories();
fetchProducts();
let product = null;
let maxStock = 0;
let isLoggedIn = false;

document.addEventListener('DOMContentLoaded', async function() {
  await checkProductAuth(); 
  loadProduct();
  document.getElementById('btnDecrease')?.addEventListener('click', decreaseQuantity);
  document.getElementById('btnIncrease')?.addEventListener('click', increaseQuantity);
  document.getElementById('btnAddToCart')?.addEventListener('click', addToCart);
});

async function checkProductAuth() {
  try {
    const res = await fetch('/api/auth/check');
    const data = await res.json();
    isLoggedIn = data.success && data.user;
  } catch {
    isLoggedIn = false;
  }
}

async function loadProduct() {
  const loadingState = document.getElementById('loadingState');
  const errorState = document.getElementById('errorState');
  const productContent = document.getElementById('productContent');

  try {
    const res = await fetch(`/api/products/${PRODUCT_ID}`);
    const data = await res.json();

    if (!data.success || !data.data) {
      loadingState.style.display = 'none';
      errorState.style.display = 'block';
      return;
    }

    product = data.data;
    maxStock = product.stock;

    loadingState.style.display = 'none';
    productContent.style.display = 'block';
    renderProduct();
  } catch {
    loadingState.style.display = 'none';
    errorState.style.display = 'block';
  }
}

function renderProduct() {
  const imageSrc = product.main_image_path && product.main_image_path.trim() !== '' ? product.main_image_path : '/images/no-image.png';
  const mainImage = document.getElementById('mainImage');
  mainImage.src = imageSrc;
  mainImage.onerror = function() {
    if (!this.dataset.fallback) {
      this.dataset.fallback = true;
      this.src = '/images/no-image.png';
    }
  };

  document.getElementById('productName').textContent = product.product_name;
  document.getElementById('productPrice').textContent = `Rp ${product.price.toLocaleString('id-ID')}`;
  
  // Setup store link
  const storeLink = document.getElementById('storeLink');
  storeLink.textContent = product.store_name;
  storeLink.href = `/store/${product.store_id}`;
  
  document.getElementById('storeDescription').textContent = product.store_description || 'Tidak ada deskripsi toko';
  document.getElementById('productCategory').textContent = product.category_name || 'Uncategorized';
  
  const stockElement = document.getElementById('productStock');
  stockElement.textContent = product.stock;
  if (product.stock === 0) {
    stockElement.classList.add('out-of-stock');
    stockElement.textContent = 'Habis';
  } else if (product.stock < 5) {
    stockElement.classList.add('low-stock');
  }
  
  const descriptionElement = document.getElementById('productDescription');
  descriptionElement.innerHTML = product.description || '<p>Tidak ada deskripsi</p>';
  
  updateQuantityButtons();
  
  // Handle guest user vs logged in user
  const addToCartBtn = document.getElementById('btnAddToCart');
  const guestMessage = document.getElementById('guestMessage');
  
  console.log('Rendering product - isLoggedIn:', isLoggedIn); // Debug log
  
  if (isLoggedIn) {
    addToCartBtn.style.display = 'flex';
    guestMessage.style.display = 'none';
    
    if (product.stock === 0) {
      addToCartBtn.disabled = true;
      addToCartBtn.textContent = 'Stok Habis';
    }
  } else {
    addToCartBtn.style.display = 'none';
    guestMessage.style.display = 'block';
  }
}

function decreaseQuantity() {
  const quantityInput = document.getElementById('quantity');
  let currentValue = parseInt(quantityInput.value);
  if (currentValue > 1) {
    quantityInput.value = currentValue - 1;
    updateQuantityButtons();
  }
}

function increaseQuantity() {
  const quantityInput = document.getElementById('quantity');
  let currentValue = parseInt(quantityInput.value);
  if (currentValue < maxStock) {
    quantityInput.value = currentValue + 1;
    updateQuantityButtons();
  }
}

function updateQuantityButtons() {
  const quantityInput = document.getElementById('quantity');
  const currentValue = parseInt(quantityInput.value);
  document.getElementById('btnDecrease').disabled = currentValue <= 1;
  document.getElementById('btnIncrease').disabled = currentValue >= maxStock || maxStock === 0;
}

async function addToCart() {
  const quantity = parseInt(document.getElementById('quantity').value);
  const addToCartBtn = document.getElementById('btnAddToCart');
  const originalText = addToCartBtn.innerHTML;
  addToCartBtn.disabled = true;
  addToCartBtn.textContent = 'Menambahkan...';

  try {
    const res = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: PRODUCT_ID, quantity })
    });
    const data = await res.json();
    if (data.success) {
      showToast('Produk berhasil ditambahkan ke keranjang!', 'success');
      updateCartBadge();
    } else {
      showToast((data.message || 'Gagal menambahkan ke keranjang'), 'error');
    }
  } catch {
    showToast('Terjadi kesalahan saat menambahkan ke keranjang', 'error');
  } finally {
    addToCartBtn.disabled = false;
    addToCartBtn.innerHTML = originalText;
  }
}

function showToast(message, type = 'info') {
  // Remove existing toast if any
  const existingToast = document.querySelector('.toast-notification');
  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement('div');
  toast.className = `toast-notification toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  // Trigger animation
  setTimeout(() => toast.classList.add('show'), 10);

  // Auto remove after 3 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

async function updateCartBadge() {
  try {
    const res = await fetch('/api/cart/count');
    const data = await res.json();
    if (data.success) {
      const badge = document.getElementById('cartBadge');
      if (badge) {
        if (data.count > 0) {
          badge.textContent = data.count;
          badge.style.display = 'block';
        } else {
          badge.style.display = 'none';
        }
      }
    }
  } catch {
    console.error('Failed to update cart badge');
  }
}
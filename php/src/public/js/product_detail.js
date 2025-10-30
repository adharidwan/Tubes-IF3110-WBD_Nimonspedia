let product = null;
let maxStock = 0;

document.addEventListener('DOMContentLoaded', function() {
    loadProduct();
    
    document.getElementById('btnDecrease')?.addEventListener('click', decreaseQuantity);
    document.getElementById('btnIncrease')?.addEventListener('click', increaseQuantity);
    document.getElementById('btnAddToCart')?.addEventListener('click', addToCart);
});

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
        
    } catch (err) {
        loadingState.style.display = 'none';
        errorState.style.display = 'block';
    }
}

function renderProduct() {
    document.getElementById('mainImage').src = product.main_image_path || '/image/placeholder.jpg';
    document.getElementById('productName').textContent = product.product_name;
    document.getElementById('productPrice').textContent = `Rp ${product.price.toLocaleString('id-ID')}`;
    document.getElementById('storeName').textContent = product.store_name;
    document.getElementById('productCategory').textContent = product.category_name || 'Uncategorized';
    
    const stockElement = document.getElementById('productStock');
    stockElement.textContent = product.stock;
    
    if (product.stock === 0) {
        stockElement.classList.add('out-of-stock');
        stockElement.textContent = 'Habis';
    } else if (product.stock < 5) {
        stockElement.classList.add('low-stock');
    }
    
    document.getElementById('productDescription').textContent = product.description || 'Tidak ada deskripsi';
    
    updateQuantityButtons();
    
    const addToCartBtn = document.getElementById('btnAddToCart');
    if (product.stock === 0) {
        addToCartBtn.disabled = true;
        addToCartBtn.textContent = 'Stok Habis';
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
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                product_id: PRODUCT_ID,
                quantity: quantity
            })
        });
        
        const data = await res.json();
        
        if (data.success) {
            alert('Produk berhasil ditambahkan ke keranjang!');
            updateCartBadge();
        } else {
            alert(data.message || 'Gagal menambahkan ke keranjang');
        }
        
    } catch (err) {
        alert('Terjadi kesalahan saat menambahkan ke keranjang');
    } finally {
        addToCartBtn.disabled = false;
        addToCartBtn.innerHTML = originalText;
    }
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
    } catch (err) {
        console.error('Failed to update cart badge');
    }
}

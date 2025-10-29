document.addEventListener('DOMContentLoaded', () => {
    // Tandai link navbar aktif
    document.querySelector('.seller-nav-links a[href="/seller/products"]').classList.add('active');
    
    const tableBody = document.getElementById('productTableBody');
    const searchInput = document.getElementById('searchInput');
    const categoryFilter = document.getElementById('categoryFilter');
    
    const deleteModal = document.getElementById('deleteModal');
    const closeModalBtn = document.getElementById('closeModalBtn');
    const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
    const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');
    const productNameDelete = document.getElementById('productNameDelete');
    
    let currentProductId = null;
    let debounceTimer;

    // Helper
    const formatRupiah = (number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(number);

    // Fetch Kategori untuk Filter
    async function fetchCategories() {
        try {
            const response = await fetch('/api/categories');
            const result = await response.json();
            if (result.success) {
                categoryFilter.innerHTML = '<option value="">Semua Kategori</option>'; // Reset
                result.data.forEach(cat => {
                    const option = document.createElement('option');
                    option.value = cat.category_id;
                    option.textContent = cat.name;
                    categoryFilter.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Gagal fetch kategori:', error);
        }
    }

    // Fetch Produk
    async function fetchProducts() {
        const searchTerm = searchInput.value;
        const categoryId = categoryFilter.value;
        
        let apiUrl = `/api/seller/products?search=${encodeURIComponent(searchTerm)}&category_id=${encodeURIComponent(categoryId)}`;
        
        try {
            tableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Memuat produk...</td></tr>';
            const response = await fetch(apiUrl);
            
            if (response.status === 403 || response.status === 401) {
                window.location.href = '/login';
                return;
            }
            
            const result = await response.json();

            if (result.success && result.data.length > 0) {
                renderTable(result.data);
            } else if (result.success) {
                tableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Tidak ada produk ditemukan.</td></tr>';
            } else {
                throw new Error(result.message);
            }
        } catch (error) {
            console.error('Gagal fetch produk:', error);
            tableBody.innerHTML = '<tr><td colspan="5" class="empty-state">Gagal memuat produk.</td></tr>';
        }
    }

    // Render Tabel
    function renderTable(products) {
        tableBody.innerHTML = '';
        products.forEach(product => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>
                    <div class="product-info">
                        <img src="${product.main_image_path || '/image/logo.png'}" alt="${product.product_name}" class="product-image">
                        <div>
                            <div class="product-name">${product.product_name}</div>
                        </div>
                    </div>
                </td>
                <td><div class="product-category">${product.category_name || 'N/A'}</div></td>
                <td>${formatRupiah(product.price)}</td>
                <td>${product.stock}</td>
                <td>
                    <div class="action-buttons">
                        <a href="/seller/products/edit?id=${product.product_id}" class="btn-edit">Edit</a>
                        <button class="btn-delete" data-id="${product.product_id}" data-name="${product.product_name}">Delete</button>
                    </div>
                </td>
            `;
            tableBody.appendChild(row);
        });
    }

    // Event Listeners
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(fetchProducts, 500); // Debounce 500ms
    });

    categoryFilter.addEventListener('change', fetchProducts);

    // Event Delegation untuk tombol Delete
    tableBody.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-delete')) {
            currentProductId = e.target.dataset.id;
            productNameDelete.textContent = e.target.dataset.name;
            deleteModal.classList.add('show');
        }
    });

    // Modal close events
    closeModalBtn.onclick = () => deleteModal.classList.remove('show');
    cancelDeleteBtn.onclick = () => deleteModal.classList.remove('show');
    window.onclick = (e) => {
        if (e.target == deleteModal) {
            deleteModal.classList.remove('show');
        }
    };

    // Konfirmasi Hapus
    confirmDeleteBtn.addEventListener('click', async () => {
        if (!currentProductId) return;

        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.textContent = 'Menghapus...';

        try {
            const response = await fetch(`/api/seller/products/${currentProductId}`, {
                method: 'DELETE'
            });
            const result = await response.json();

            if (result.success) {
                fetchProducts(); // Refresh tabel
            } else {
                alert('Gagal menghapus produk: ' + result.message);
            }
        } catch (error) {
            alert('Terjadi kesalahan: ' + error.message);
        } finally {
            deleteModal.classList.remove('show');
            confirmDeleteBtn.disabled = false;
            confirmDeleteBtn.textContent = 'Hapus';
            currentProductId = null;
        }
    });

    // Inisialisasi
    fetchCategories();
    fetchProducts();
});

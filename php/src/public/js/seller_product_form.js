document.addEventListener('DOMContentLoaded', () => {
    // Tandai link navbar aktif
    document.querySelector('.seller-nav-links a[href="/seller/products"]').classList.add('active');

    // Inisialisasi Quill Editor
    const quill = new Quill('#editor-container', {
        theme: 'snow',
        placeholder: 'Tulis deskripsi produk... (maks 1000 karakter)',
        modules: {
            toolbar: [
                ['bold', 'italic', 'underline'],
                [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                ['clean']
            ]
        }
    });

    const form = document.getElementById('productForm');
    const pageTitle = document.getElementById('pageTitle');
    const formHeader = document.getElementById('formHeader');
    const formSubheader = document.getElementById('formSubheader');
    const categorySelect = document.getElementById('category_id');
    const descriptionTextarea = document.getElementById('description');
    const submitBtn = document.getElementById('submitBtn');
    const imageInput = document.getElementById('main_image');
    const imagePreview = document.getElementById('imagePreview');
    const imagePreviewContainer = document.getElementById('imagePreviewContainer');
    const imageHelpText = document.getElementById('imageHelpText');
    const notification = document.getElementById('notification');

    let editMode = false;
    let productId = null;

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('id')) {
        editMode = true;
        productId = urlParams.get('id');
    }
    
    // Helper
    function showNotification(message, isError = false) {
        notification.textContent = message;
        notification.className = isError ? 'alert-error' : 'alert-success';
        notification.classList.add('show');
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
    
    // Fetch Kategori untuk Dropdown
    async function fetchCategories() {
        try {
            const response = await fetch('/api/categories');
            const result = await response.json();
            if (result.success) {
                result.data.forEach(cat => {
                    const option = document.createElement('option');
                    option.value = cat.category_id;
                    option.textContent = cat.name;
                    categorySelect.appendChild(option);
                });
            }
        } catch (error) {
            console.error('Gagal fetch kategori:', error);
        }
    }

    // Load data produk jika mode edit
    async function loadProductData(id) {
        try {
            const response = await fetch(`/api/products/${id}`); // Pakai API publik
            const result = await response.json();
            if (result.success) {
                const product = result.data;
                document.getElementById('product_name').value = product.product_name;
                document.getElementById('price').value = product.price;
                document.getElementById('stock').value = product.stock;
                quill.root.innerHTML = product.description; 
                
                if (product.main_image_path) {
                    imagePreview.src = product.main_image_path;
                    imagePreviewContainer.style.display = 'block';
                }
                if (product.category_id) {
                    categorySelect.value = product.category_id;
                }

            } else {
                showNotification('Gagal memuat data produk: ' + result.message, true);
            }
        } catch (error) {
            console.error('Gagal load produk:', error);
        }
    }

    // Setup Halaman
    async function setupPage() {
        await fetchCategories(); // Selalu fetch kategori

        if (editMode) {
            pageTitle.textContent = 'Edit Produk';
            formHeader.textContent = 'Edit Produk';
            formSubheader.textContent = 'Perbarui detail produk Anda di bawah ini.';
            submitBtn.textContent = 'Simpan Perubahan';
            imageHelpText.textContent = 'Maks 2MB. Kosongkan jika tidak ingin mengubah gambar.';
            await loadProductData(productId);
        } else {
            pageTitle.textContent = 'Tambah Produk';
            formHeader.textContent = 'Tambah Produk Baru';
            formSubheader.textContent = 'Isi detail produk baru Anda.';
            submitBtn.textContent = 'Simpan Produk';
            imageInput.required = true; // Wajib untuk produk baru
        }
    }

    // Handle Image Preview
    imageInput.addEventListener('change', () => {
        const file = imageInput.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                imagePreview.src = e.target.result;
                imagePreviewContainer.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });

    // Handle Form Submit
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Ambil konten dari Quill
        descriptionTextarea.value = quill.root.innerHTML;
        
        // Cek deskripsi (Quill bisa return <p><br></p> untuk kosong)
        if (quill.getLength() <= 1) {
             showNotification('Deskripsi tidak boleh kosong', true);
             return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';

        const formData = new FormData(form);
        
        // Tentukan URL dan Method
        let apiUrl = '/api/seller/products';
        let method = 'POST';

        if (editMode) {
            apiUrl = `/api/seller/products/${productId}`;
        }
        
        try {
            const response = await fetch(apiUrl, {
                method: method,
                body: formData
            });

            const result = await response.json();

            if (result.success) {
                showNotification(result.message, false);
                setTimeout(() => {
                    window.location.href = '/seller/products';
                }, 1500);
            } else {
                showNotification(result.message || 'Gagal menyimpan produk', true);
            }
        } catch (error) {
            console.error('Submit error:', error);
            showNotification('Terjadi kesalahan. Silakan coba lagi.', true);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = editMode ? 'Simpan Perubahan' : 'Simpan Produk';
        }
    });

    setupPage();
});
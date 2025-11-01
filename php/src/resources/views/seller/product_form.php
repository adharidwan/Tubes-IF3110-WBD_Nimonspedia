<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;
AuthMiddleware::requireSeller();
// Mode akan ditentukan oleh JS berdasarkan query string
$pageTitle = "Kelola Produk"; 
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title id="pageTitle"><?php echo $pageTitle; ?> - Nimonspedia Seller Center</title>
    <link rel="stylesheet" href="/css/main.css">
    <!-- Include Quill stylesheet -->
    <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
</head>
<body>

<div class="seller-wrapper">
    <?php require_once __DIR__ . '/../partials/seller_navbar.php'; ?>

    <!-- Konten Halaman -->
    <main class="seller-content">
        <div class="seller-header">
            <h1 id="formHeader">Memuat...</h1>
            <p id="formSubheader">Isi detail produk Anda di bawah ini.</p>
        </div>

        <div id="notification"></div>

        <div class="form-card">
            <form id="productForm" class="product-form" enctype="multipart/form-data">
                
                <div class="form-group">
                    <label for="product_name" class="form-label">Nama Produk</label>
                    <input type="text" id="product_name" name="product_name" class="form-control" maxlength="200" required>
                    <small class="form-help">Maksimal 200 karakter</small>
                </div>

                <div class="form-group">
                    <label for="category_id" class="form-label">Kategori</label>
                    <select id="category_id" name="category_id" class="form-control" required>
                        <option value="">Pilih Kategori...</option>
                        <!-- Kategori diisi JS -->
                    </select>
                </div>

                <div class="form-group">
                    <label for="price" class="form-label">Harga</label>
                    <input type="number" id="price" name="price" class="form-control" min="1000" required>
                    <small class="form-help">Minimal Rp 1.000</small>
                </div>

                <div class="form-group">
                    <label for="stock" class="form-label">Stok</label>
                    <input type="number" id="stock" name="stock" class="form-control" min="0" required>
                </div>

                <div class="form-group">
                    <label for="main_image" class="form-label">Foto Produk</label>
                    <input type="file" id="main_image" name="main_image" class="form-control" accept="image/jpeg, image/png, image/webp, image/jpg">
                    <small id="imageHelpText" class="form-help">Maks 2MB. Format: JPG, PNG, WEBP</small>
                    <div id="imagePreviewContainer" style="margin-top: 10px; display: none;">
                        <img id="imagePreview" src="" alt="Preview" style="max-width: 200px; max-height: 200px; object-fit: cover; border-radius: 8px; border: 2px solid #ddd;">
                        <button type="button" id="changeImageBtn" class="btn btn-secondary" style="display: block; margin-top: 8px;">Ganti Foto</button>
                    </div>
                </div>

                <div class="form-group">
                    <label for="description" class="form-label">Deskripsi</label>
                    <!-- Buat container untuk Quill editor -->
                    <div id="editor-container"></div>
                    <small class="form-help">Maksimal 1000 karakter</small>
                    <!-- Hidden textarea untuk menyimpan output Quill -->
                    <textarea name="description" id="description" style="display:none;"></textarea>
                </div>
                
                <div class="form-actions">
                    <a href="/seller/products" class="btn btn-secondary">Batal</a>
                    <button type="submit" id="submitBtn" class="btn btn-primary">Simpan Produk</button>
                </div>
            </form>
        </div>
    </main>
</div>

<!-- Include Quill library -->
<script src="https://cdn.quilljs.com/1.3.6/quill.js"></script>

<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/seller_product_form.js"></script>
</body>
</html>
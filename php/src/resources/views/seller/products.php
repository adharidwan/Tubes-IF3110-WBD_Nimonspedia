<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;
AuthMiddleware::requireSeller();
$pageTitle = "Produk";
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?php echo $pageTitle; ?> - Nimonspedia Seller Center</title>
    <link rel="stylesheet" href="/css/main.css">
</head>
<body>

<div class="seller-wrapper">
    <?php require_once __DIR__ . '/../partials/seller_navbar.php'; ?>

    <!-- Konten Halaman -->
    <main class="seller-content">
        <div class="seller-header" style="display: flex; justify-content: space-between; align-items: center;">
            <div>
                <h1>Produk Saya</h1>
                <p>Kelola semua produk di toko Anda.</p>
            </div>
            <a href="/seller/products/add" class="btn btn-primary">Tambah Produk Baru</a>
        </div>

        <!-- Toolbar (Search & Filter) -->
        <div class="seller-toolbar">
            <div class="search-filter-group">
                <input type="text" id="searchInput" class="form-control search-input" placeholder="Cari nama produk...">
                <select id="categoryFilter" class="form-control filter-select">
                    <option value="">Semua Kategori</option>
                    <!-- Kategori akan diisi oleh JS -->
                </select>
                <select id="sortBy" class="form-control filter-select">
                    <option value="created_at_desc">Terbaru</option>
                    <option value="name_asc">Nama A-Z</option>
                    <option value="name_desc">Nama Z-A</option>
                    <option value="price_asc">Harga Terendah</option>
                    <option value="price_desc">Harga Tertinggi</option>
                    <option value="stock_asc">Stok Terendah</option>
                    <option value="stock_desc">Stok Tertinggi</option>
                </select>
            </div>
        </div>

        <!-- Tabel Produk -->
        <div class="table-wrapper">
            <table class="product-table">
                <thead>
                    <tr>
                        <th>Produk</th>
                        <th>Kategori</th>
                        <th>Harga</th>
                        <th>Stok</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody id="productTableBody">
                    <!-- Data produk akan diisi oleh JS -->
                    <tr><td colspan="5" class="empty-state">Memuat produk...</td></tr>
                </tbody>
            </table>
        </div>
    </main>
</div>

<!-- Modal Konfirmasi Delete -->
<div id="deleteModal" class="modal">
    <div class="modal-content">
        <div class="modal-header">
            <h2 class="modal-title">Hapus Produk</h2>
            <button class="modal-close" id="closeModalBtn">&times;</button>
        </div>
        <div class="modal-body">
            <p>Anda yakin ingin menghapus produk <strong id="productNameDelete"></strong>? Tindakan ini tidak dapat dibatalkan.</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancelDeleteBtn">Batal</button>
            <button class="btn btn-danger" id="confirmDeleteBtn">Hapus</button>
        </div>
    </div>
</div>

<link rel="stylesheet" href="/css/modal_alert.css">
<?php include __DIR__ . '/../components/modal_alert.php'; ?>
<?php include __DIR__ . '/../components/toast.php'; ?>

<script src="/js/seller_products.js"></script>
</body>
</html>
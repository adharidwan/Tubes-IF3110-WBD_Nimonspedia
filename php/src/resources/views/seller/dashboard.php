<?php
require_once __DIR__ . '/../../../bootstrap/app.php';

// Middleware untuk proteksi halaman
use App\Http\Middleware\AuthMiddleware;
AuthMiddleware::requireSeller();

$pageTitle = "Dashboard";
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
    <?php
    //Load Navbar Seller
    require_once __DIR__ . '/../partials/seller_navbar.php';
    ?>

    <!-- Konten Halaman -->
    <main class="seller-content">
        <div class="seller-header">
            <div>
                <h1>Dashboard</h1>
                <p id="dashboard-store-name">Memuat nama toko...</p>
            </div>
            <button type="button" class="btn btn-primary" id="btnExportData">
                <span>Export Data</span>
            </button>
        </div>

        <!-- Store Info Section -->
        <div class="store-info-section">
            <div class="store-info-header">
                <h2>Informasi Toko</h2>
                <button type="button" class="btn btn-secondary" id="btnEditStoreInfo">Edit Toko</button>
            </div>
            
            <!-- Display Mode -->
            <div id="storeInfoDisplay" class="store-info-display">
                <div class="store-info-grid">
                    <div class="info-item">
                        <span class="info-label">Nama Toko:</span>
                        <span class="info-value" id="display-store-name">...</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Saldo:</span>
                        <span class="info-value" id="display-store-balance">...</span>
                    </div>
                    <div class="info-item full-width">
                        <span class="info-label">Deskripsi Toko:</span>
                        <div class="info-value" id="display-store-description">...</div>
                    </div>
                </div>
            </div>

            <!-- Edit Mode (Hidden by default) -->
            <div id="storeInfoEdit" class="store-info-edit" style="display: none;">
                <form id="editStoreForm">
                    <div class="form-group">
                        <label for="edit_store_name" class="form-label">Nama Toko</label>
                        <input type="text" id="edit_store_name" name="store_name" class="form-control" maxlength="100" required>
                        <span class="form-error" id="edit_store_name-error"></span>
                    </div>
                    
                    <div class="form-group">
                        <label for="edit_store_description" class="form-label">Deskripsi Toko</label>
                        <textarea id="edit_store_description" name="store_description" class="form-control" rows="4" required></textarea>
                        <span class="form-error" id="edit_store_description-error"></span>
                    </div>

                    <div class="form-actions">
                        <button type="submit" class="btn btn-primary" id="btnSaveStoreInfo">
                            <span class="btn-text">Simpan Perubahan</span>
                            <span class="btn-spinner"></span>
                        </button>
                        <button type="button" class="btn btn-secondary" id="btnCancelStoreEdit">Batal</button>
                    </div>
                </form>
            </div>
        </div>

        <!-- Quick Stats Cards -->
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-card-title">Total Produk Unik</div>
                <div class="stat-card-value" id="stat-total-products">...</div>
            </div>
            <div class="stat-card">
                <div class="stat-card-title">Pending Orders</div>
                <div class="stat-card-value" id="stat-pending-orders">...</div>
            </div>
            <div class="stat-card">
                <div class="stat-card-title">Produk Stok Menipis (&lt;10)</div>
                <div class="stat-card-value" id="stat-low-stock">...</div>
            </div>
            <div class="stat-card">
                <div class="stat-card-title">Total Pendapatan</div>
                <div class="stat-card-value" id="stat-total-revenue">...</div>
            </div>
        </div>

        <!-- Quick Actions Buttons -->
        <h2>Aksi Cepat</h2>
        <div class="action-buttons">
            <a href="/seller/products" class="action-card">
                <div class="action-card-title">Kelola Produk</div>
                <p class="action-card-desc">Lihat, tambah, edit, atau hapus produk Anda.</p>
            </a>
            <a href="/seller/orders" class="action-card">
                <div class="action-card-title">Lihat Orders</div>
                <p class="action-card-desc">Kelola pesanan yang masuk ke toko Anda.</p>
            </a>
            <a href="/seller/products/add" class="action-card">
                <div class="action-card-title">Tambah Produk Baru</div>
                <p class="action-card-desc">Tambahkan produk baru ke etalase toko.</p>
            </a>
            <a href="/seller/auctions" class="action-card">
                <div class="action-card-title">Auction Management</div>
                <p class="action-card-desc">Buat, pantau, dan kelola lelang produk Anda.</p>
            </a>
            <a href="/seller/reviews" class="action-card">
                <div class="action-card-title">Ulasan Pembeli</div>
                <p class="action-card-desc">Lihat dan balas ulasan untuk meningkatkan kepercayaan.</p>
            </a>
        </div>
    </main>
</div>

<?php include __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/seller_dashboard.js"></script>

</body>
</html>
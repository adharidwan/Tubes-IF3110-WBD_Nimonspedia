<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
$pageTitle = "Detail Toko";
$storeId = $_GET['id'] ?? null;
if (!$storeId) {
    header('Location: /buyer/home');
    exit;
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $pageTitle; ?> - Nimonspedia</title>
    <link rel="stylesheet" href="/css/base.css">
    <link rel="stylesheet" href="/css/buyer.css">
    <link rel="stylesheet" href="/css/store_detail.css">
</head>
<body>
<?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>
<main class="store-detail-container">
    <div id="loadingState" class="loading-state">
        <p>Memuat detail toko...</p>
    </div>
    <div id="errorState" class="error-state" style="display: none;">
        <p>Toko tidak ditemukan</p>
        <a href="/buyer/home" class="btn-back">Kembali ke Beranda</a>
    </div>
    <div id="storeContent" class="store-content" style="display: none;">
        <div class="store-header">
            <div class="store-logo-wrapper">
                <img id="storeLogo" src="" alt="Store Logo" class="store-logo" onerror="this.src='/image/logo.png'">
            </div>
            <div class="store-info">
                <h1 id="storeName" class="store-name"></h1>
                <p id="storeDescription" class="store-description"></p>
                <div class="store-stats">
                    <div class="stat-item">
                        <span class="stat-label">Produk</span>
                        <span id="productCount" class="stat-value">0</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Bergabung</span>
                        <span id="joinDate" class="stat-value">-</span>
                    </div>
                </div>
                <div class="store-actions">
                    <a id="storeChatButton" class="store-chat-btn" href="/chat" aria-label="Chat dengan toko ini">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                        </svg>
                        Chat Toko
                    </a>
                </div>
            </div>
        </div>
        <div class="store-products-section">
            <div class="products-header">
                <h2 class="section-title">Produk Toko</h2>
                <div class="products-controls">
                    <div class="search-box">
                        <input type="text" id="searchInput" placeholder="Cari produk di toko ini...">
                        <button id="searchBtn">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <circle cx="11" cy="11" r="8"></circle>
                                <path d="m21 21-4.35-4.35"></path>
                            </svg>
                        </button>
                    </div>
                    <div class="filter-dropdown" id="storeCategoryDropdown">
                        <button class="filter-btn" id="storeCategoryFilterBtn">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                            </svg>
                            <span id="categoryFilterLabel">Filter</span>
                        </button>
                        <div class="filter-content">
                            <label>Kategori (Pilih beberapa)</label>
                            <div id="storeCategoryFilter" class="category-checkbox-group">
                            </div>
                            
                            <label>Rentang Harga</label>
                            <div class="price-range">
                                <input type="number" id="minPrice" placeholder="Min" min="0">
                                <span>-</span>
                                <input type="number" id="maxPrice" placeholder="Maks" min="0">
                            </div>
                            
                            <label>Produk per Halaman</label>
                            <select id="itemsPerPage" class="items-per-page-select">
                                <option value="4">4 produk</option>
                                <option value="8">8 produk</option>
                                <option value="12" selected>12 produk</option>
                                <option value="16">16 produk</option>
                                <option value="20">20 produk</option>
                            </select>
                            
                            <button id="applyStoreFilter" class="btn-apply-filter">Terapkan Filter</button>
                        </div>
                    </div>
                </div>
            </div>
            <div id="productsGrid" class="products-grid">
                <p class="loading-text">Memuat produk...</p>
            </div>
            <div class="pagination" id="storePagination"></div>
        </div>
    </div>
</main>
<footer>
    <p>© 2025 Nimonspedia. Semua hak cipta dilindungi.</p>
</footer>
<script>
    const STORE_ID = <?= json_encode($storeId); ?>;
</script>

<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/mobile-menu.js"></script>
<script src="/js/store_detail.js"></script>
</body>
</html>
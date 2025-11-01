<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;
$pageTitle = "Beranda Pembeli";
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= $pageTitle; ?> - Nimonspedia</title>
  <link rel="stylesheet" href="/css/base.css">
  <link rel="stylesheet" href="/css/buyer.css">
</head>
<body>
<?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>

<main class="buyer-home-container">
  <div class="home-search-filter-section">
    <div class="home-search-wrapper">
      <input type="text" id="homeSearchInput" placeholder="Cari produk, toko, atau kategori...">
      <button id="homeSearchBtn">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.35-4.35"></path>
        </svg>
      </button>
    </div>
    
    <div class="home-filter-dropdown" id="homeFilterDropdown">
      <button class="home-filter-btn" id="homeFilterBtn">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
        </svg>
        <span id="homeFilterLabel">Filter</span>
      </button>
      <div class="home-filter-content">
        <label>Kategori (Pilih beberapa)</label>
        <div id="homeCategoryFilter" class="category-checkbox-group">
        </div>
        
        <label>Rentang Harga</label>
        <div class="price-range">
          <input type="number" id="homeMinPrice" placeholder="Min" min="0">
          <span>-</span>
          <input type="number" id="homeMaxPrice" placeholder="Maks" min="0">
        </div>
        
        <button id="homeApplyFilterBtn" class="btn-apply-filter">Terapkan Filter</button>
      </div>
    </div>

    <div class="items-per-page">
      <label for="itemsPerPage">Tampilkan:</label>
      <select id="itemsPerPage" class="items-per-page-select">
        <option value="4">4 item</option>
        <option value="8">8 item</option>
        <option value="12" selected>12 item</option>
        <option value="20">20 item</option>
      </select>
    </div>
  </div>

  <section id="productGrid" class="product-grid">
    <p class="loading-text">Memuat produk...</p>
  </section>

  <div class="pagination" id="pagination"></div>
</main>

<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/mobile-menu.js"></script>
<script src="/js/buyer_home.js"></script>
</body>
</html>
<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;

AuthMiddleware::requireBuyer();

$pageTitle = "Beranda Pembeli";
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= $pageTitle; ?> - Nimonspedia</title>
  <meta name="description" content="Jelajahi ribuan produk berkualitas dari berbagai toko terpercaya di Nimonspedia.">
  <meta name="theme-color" content="#4F46E5">

  <link rel="manifest" href="/manifest.json">
  <link rel="icon" type="image/png" href="/image/logo.png">

  <link rel="stylesheet" href="/css/base.css">
  <link rel="stylesheet" href="/css/buyer.css">
</head>
<body>
<?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>
<main class="buyer-home-container">
  <div class="home-search-filter-section">
    <div class="home-search-wrapper">
      <input type="text" id="homeSearchInput" placeholder="Cari produk, toko, atau kategori..." aria-label="Cari produk">
      <button id="homeSearchBtn" aria-label="Cari produk">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"></circle>
          <path d="m21 21-4.35-4.35"></path>
        </svg>
      </button>
    </div>
    
    <div class="home-filter-dropdown" id="homeFilterDropdown">
      <button class="home-filter-btn" id="homeFilterBtn" aria-label="Buka filter produk" aria-expanded="false">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
        </svg>
        <span id="homeFilterLabel">Filter</span>
      </button>
      <div class="home-filter-content">
        <label for="homeCategoryFilter">Kategori (Pilih beberapa)</label>
        <div id="homeCategoryFilter" class="category-checkbox-group" role="group" aria-label="Pilih kategori produk">
        </div>
        
        <label for="homeMinPrice">Rentang Harga</label>
        <div class="price-range">
          <input type="number" id="homeMinPrice" placeholder="Min" min="0" aria-label="Harga minimum">
          <span aria-hidden="true">-</span>
          <input type="number" id="homeMaxPrice" placeholder="Maks" min="0" aria-label="Harga maksimum">
        </div>
        
        <button id="homeApplyFilterBtn" class="btn-apply-filter">Terapkan Filter</button>
      </div>
    </div>
    <div class="items-per-page">
      <label for="itemsPerPage">Tampilkan:</label>
      <select id="itemsPerPage" class="items-per-page-select" aria-label="Jumlah item per halaman">
        <option value="4">4 item</option>
        <option value="8">8 item</option>
        <option value="12" selected>12 item</option>
        <option value="20">20 item</option>
      </select>
    </div>
  </div>
  <section id="productGrid" class="product-grid" aria-live="polite" aria-label="Daftar produk">
    <p class="loading-text">Memuat produk...</p>
  </section>
  <nav class="pagination" id="pagination" aria-label="Navigasi halaman produk"></nav>
</main>
<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/mobile-menu.js"></script>
<script src="/js/buyer_home.js"></script>

<script>
  // Register Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then(registration => console.log('SW registered'))
        .catch(err => console.log('SW registration failed'));
    });
  }
</script>
</body>
</html>

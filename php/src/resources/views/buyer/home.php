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
  <section id="productGrid" class="product-grid">
    <p class="loading-text">Memuat produk...</p>
  </section>

  <div class="pagination" id="pagination"></div>
</main>

<script src="/js/ajax-helper.js"></script>
<script src="/js/buyer_home.js"></script>
</body>
</html>
<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;
use App\Helpers\Session;

AuthMiddleware::requireBuyer();

// Check checkout feature flag
$userId = Session::get('user_id');
$database = new \Database();
$conn = $database->getConnection();

$stmtGlobal = $conn->prepare("
    SELECT is_enabled, reason
    FROM user_feature_access
    WHERE user_id IS NULL AND feature_name = 'checkout_enabled'
    LIMIT 1
");
$stmtGlobal->execute();
$globalRow = $stmtGlobal->fetch();

$stmtUser = $conn->prepare("
    SELECT is_enabled, reason
    FROM user_feature_access
    WHERE user_id = :user_id AND feature_name = 'checkout_enabled'
    LIMIT 1
");
$stmtUser->execute([':user_id' => $userId]);
$userRow = $stmtUser->fetch();

$globalEnabled = (is_array($globalRow) && array_key_exists('is_enabled', $globalRow)) ? (bool) $globalRow['is_enabled'] : true;
$userEnabled = (is_array($userRow) && array_key_exists('is_enabled', $userRow)) ? (bool) $userRow['is_enabled'] : true;
$checkoutEnabled = (bool) ($globalEnabled && $userEnabled);

if (!$checkoutEnabled) {
    header('Location: /buyer/home?error=checkout_disabled');
    exit();
}

$pageTitle = "Keranjang Belanja";
?>
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><?= $pageTitle; ?> - Nimonspedia</title>
  <meta name="description" content="Kelola keranjang belanja Anda dan lanjutkan ke proses checkout di Nimonspedia.">
  <meta name="theme-color" content="#4F46E5">

  <link rel="manifest" href="/manifest.json">
  <link rel="icon" type="image/png" href="/image/logo.png">

  <link rel="stylesheet" href="/css/base.css">
  <link rel="stylesheet" href="/css/buyer.css">
  <link rel="stylesheet" href="/css/cart.css">
  <link rel="stylesheet" href="/css/modal_confirm.css">
  <link rel="stylesheet" href="/css/modal_alert.css">
</head>
<body>
<?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>

<main class="cart-container">
  <h1 class="page-title">Keranjang</h1>
  
  <div class="cart-layout">
    <div class="cart-main">
      <div id="loadingState" class="loading-state">
        <p>Memuat keranjang...</p>
      </div>

      <div id="emptyState" class="empty-state" style="display: none;">
        <svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="9" cy="21" r="1"></circle>
          <circle cx="20" cy="21" r="1"></circle>
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
        </svg>
        <h2>Wah, keranjang belanjamu kosong</h2>
        <p>Yuk, isi dengan barang-barang impianmu!</p>
        <a href="/buyer/home" class="btn-shop-now" aria-label="Mulai berbelanja sekarang">Mulai Belanja</a>
      </div>

      <div id="cartContent" style="display: none;">
        <div class="cart-items" id="cartItems">
        </div>
      </div>
    </div>

    <div class="cart-sidebar" id="cartSidebar" style="display: none;">
      <div class="shopping-summary">
        <h3 class="summary-title">Ringkasan Belanja</h3>
        
        <div class="summary-details">
          <div class="summary-row">
            <span>Total Harga (<span id="summaryTotalItems">0</span> barang)</span>
            <span id="summarySubtotal">Rp 0</span>
          </div>
        </div>

        <div class="summary-total">
          <span class="total-label">Total Harga</span>
          <span class="total-price" id="summaryTotalPrice">Rp 0</span>
        </div>

        <button class="btn-checkout" id="btnCheckout">Beli (<span id="checkoutCount">0</span>)</button>
      </div>
    </div>
  </div>
</main>

<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/mobile-menu.js"></script>
<script src="/js/buyer_cart.js"></script>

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

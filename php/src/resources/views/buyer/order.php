<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;

AuthMiddleware::requireBuyer();

if ($_SESSION['role'] !== 'BUYER') {
    header('Location: /');
    exit();
}

$pageTitle = "Pesanan Saya";
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $pageTitle; ?> - Nimonspedia</title>
    <link rel="stylesheet" href="/css/base.css">
    <link rel="stylesheet" href="/css/buyer.css">
    <link rel="stylesheet" href="/css/order.css">
    <link rel="stylesheet" href="/css/order_confirm_button.css">
    <link rel="stylesheet" href="/css/modal_confirm.css">
    <link rel="stylesheet" href="/css/modal_alert.css">
</head>
<body>
<?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>
<?php require_once __DIR__ . '/../components/modal_confirm.php'; ?>
<?php require_once __DIR__ . '/../components/modal_alert.php'; ?>

<main class="orders-container">
    <div class="orders-wrapper">
        <div class="orders-header">
            <h1 class="orders-title">Pesanan Saya</h1>
            <p class="orders-subtitle">Kelola dan lacak semua pesanan Anda</p>
        </div>

        <div class="orders-filter">
            <button class="filter-btn active" data-status="">Semua</button>
            <button class="filter-btn" data-status="waiting_approval">Menunggu Persetujuan</button>
            <button class="filter-btn" data-status="approved">Disetujui</button>
            <button class="filter-btn" data-status="on_delivery">Sedang Dikirim</button>
            <button class="filter-btn" data-status="received">Selesai</button>
            <button class="filter-btn" data-status="rejected">Ditolak</button>
        </div>

        <div class="orders-list" id="ordersList">
            <p class="loading-text">Memuat pesanan...</p>
        </div>
    </div>
</main>

<div class="modal" id="orderDetailModal">
    <div class="modal-content modal-large">
        <div class="modal-header">
            <h3>Detail Pesanan</h3>
            <button class="modal-close" id="closeDetailModal">&times;</button>
        </div>
        <div class="modal-body" id="orderDetailContent">
            <p class="loading-text">Memuat detail...</p>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/mobile-menu.js"></script>
<script src="/js/modal_confirm.js"></script>
<script src="/js/modal_alert.js"></script>
<script src="/js/order.js"></script>
</body>
</html>
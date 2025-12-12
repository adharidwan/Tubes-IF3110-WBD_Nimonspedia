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

<div class="modal" id="reviewModal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Tulis Review</h3>
            <button class="modal-close" id="closeReviewModal">&times;</button>
        </div>
        <div class="modal-body">
            <p class="review-product-name" id="reviewProductName"></p>
            <form id="reviewFormModal">
                <input type="hidden" id="reviewOrderIdModal">
                <input type="hidden" id="reviewProductId">
                
                <div class="form-group">
                    <label for="reviewRatingInput">Rating</label>
                    <div class="rating-input-wrapper">
                        <select id="reviewRatingInput" class="form-control" required>
                            <option value="">Pilih rating...</option>
                            <option value="5">⭐⭐⭐⭐⭐ (5) - Sangat Puas</option>
                            <option value="4">⭐⭐⭐⭐ (4) - Puas</option>
                            <option value="3">⭐⭐⭐ (3) - Cukup</option>
                            <option value="2">⭐⭐ (2) - Kurang</option>
                            <option value="1">⭐ (1) - Buruk</option>
                        </select>
                    </div>
                </div>

                <div class="form-group">
                    <label for="reviewContentInput">Ulasan (Opsional)</label>
                    <textarea id="reviewContentInput" class="form-control" rows="4" maxlength="500" placeholder="Bagaimana kualitas produk ini? Ceritakan pengalamanmu..."></textarea>
                    <small class="text-muted">Maksimal 500 karakter</small>
                </div>

                <div class="form-group">
                    <label for="reviewPhotosInput">Foto Produk (Opsional)</label>
                    <div class="file-upload-wrapper">
                        <input type="file" id="reviewPhotosInput" class="form-control-file" accept="image/png, image/jpeg, image/jpg, image/webp" multiple>
                        <small class="text-muted">Maksimal 3 foto (JPG, PNG, WEBP). Max 1.5MB per foto.</small>
                    </div>
                    <div id="reviewPhotosPreview" class="photos-preview"></div>
                </div>

                <div class="modal-actions">
                    <button type="button" class="btn-secondary" id="cancelReviewBtn">Batal</button>
                    <button type="submit" class="btn-primary" id="reviewSubmitBtn">Kirim Review</button>
                </div>
            </form>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/mobile-menu.js"></script>
<script src="/js/order.js"></script>
</body>
</html>
<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;

AuthMiddleware::requireBuyer();

if ($_SESSION['role'] !== 'BUYER') {
    header('Location: /');
    exit();
}

$pageTitle = "Checkout";
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $pageTitle; ?> - Nimonspedia</title>
    <link rel="stylesheet" href="/css/base.css">
    <link rel="stylesheet" href="/css/buyer.css">
    <link rel="stylesheet" href="/css/checkout.css">
    <link rel="stylesheet" href="/css/modal_confirm.css">
    <link rel="stylesheet" href="/css/modal_alert.css">
    <link rel="stylesheet" href="/css/modal_topup.css">
</head>
<body>
<?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>
<?php require_once __DIR__ . '/../components/modal_confirm.php'; ?>
<?php require_once __DIR__ . '/../components/modal_alert.php'; ?>
<?php require_once __DIR__ . '/../components/topup_modal.php'; ?>

<div class="modal" id="unavailableModal">
    <div class="modal-content unavailable-modal-content">
        <div class="modal-header">
            <h3>Produk Tidak Tersedia</h3>
            <button class="modal-close" id="closeUnavailableModal">&times;</button>
        </div>
        <div class="modal-body">
            <p class="unavailable-message">Beberapa produk di keranjang Anda tidak tersedia:</p>
            <div class="unavailable-items-list" id="unavailableItemsList"></div>
            <div class="unavailable-actions">
                <button class="btn-remove-unavailable" id="removeUnavailableBtn">Hapus Produk Ini</button>
                <button class="btn-cancel-unavailable" id="cancelUnavailableBtn">Tutup</button>
            </div>
        </div>
    </div>
</div>

<main class="checkout-container">
    <div class="checkout-wrapper">
        <h1 class="checkout-title">Checkout</h1>

        <section class="checkout-section">
            <h2 class="section-title">Alamat Pengiriman</h2>
            <div class="address-card">
                <div class="address-info">
                    <p class="user-name" id="userName">Loading...</p>
                    <p class="user-address" id="userAddress">Loading...</p>
                </div>
                <button class="btn-edit-address" id="editAddressBtn">Ubah Alamat</button>
            </div>
        </section>

        <section class="checkout-section">
            <h2 class="section-title">Produk yang Dibeli</h2>
            <div class="products-list" id="productsList">
                <p class="loading-text">Memuat produk...</p>
            </div>
        </section>

        <section class="checkout-section">
            <h2 class="section-title">Metode Pembayaran</h2>
            <div class="payment-methods">
                <label class="payment-option">
                    <input type="radio" name="payment" value="balance" checked>
                    <div class="payment-info">
                        <span class="payment-name">Saldo Akun</span>
                        <span class="balance-amount" id="balanceAmount">Rp 0</span>
                    </div>
                </label>
            </div>
        </section>

        <section class="checkout-section">
            <div class="order-summary">
                <h2 class="section-title">Ringkasan Pesanan</h2>
                <div class="summary-row">
                    <span>Subtotal Produk</span>
                    <span id="subtotal">Rp 0</span>
                </div>
                <div class="summary-row">
                    <span>Biaya Admin</span>
                    <span id="adminFee">Rp 0</span>
                </div>
                <div class="summary-row total">
                    <span>Total Pembayaran</span>
                    <span id="total">Rp 0</span>
                </div>
                
                <div class="balance-info-section">
                    <div class="balance-info-row">
                        <span>Saldo Saat Ini</span>
                        <span id="currentBalance" class="balance-value">Rp 0</span>
                    </div>
                    <div class="balance-info-row">
                        <span>Saldo Setelah Checkout</span>
                        <span id="afterBalance" class="balance-value">Rp 0</span>
                    </div>
                    <div class="balance-warning" id="balanceWarning" style="display: none;">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                            <path d="M10 6V10M10 14H10.01M19 10C19 14.9706 14.9706 19 10 19C5.02944 19 1 14.9706 1 10C1 5.02944 5.02944 1 10 1C14.9706 1 19 5.02944 19 10Z" stroke="#dc3545" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                        <span>Saldo tidak mencukupi. <a href="#" id="topUpLink">Top-up Saldo</a></span>
                    </div>
                </div>
                
                <button class="btn-checkout" id="checkoutBtn">Buat Pesanan</button>
            </div>
        </section>
    </div>
</main>

<div class="modal" id="addressModal">
    <div class="modal-content">
        <div class="modal-header">
            <h3>Ubah Alamat Pengiriman</h3>
            <button class="modal-close" id="closeModal">&times;</button>
        </div>
        <div class="modal-body">
            <form id="addressForm">
                <div class="form-group">
                    <label>Nama Lengkap</label>
                    <input type="text" id="editName" required>
                </div>
                <div class="form-group">
                    <label>Alamat Lengkap</label>
                    <textarea id="editAddress" rows="4" required></textarea>
                </div>
                <button type="submit" class="btn-save">Simpan Perubahan</button>
            </form>
        </div>
    </div>
</div>

<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/mobile-menu.js"></script>
<script src="/js/modal_confirm.js"></script>
<script src="/js/modal_alert.js"></script>
<script src="/js/modal_topup.js"></script>
<script src="/js/checkout.js"></script>
</body>
</html>
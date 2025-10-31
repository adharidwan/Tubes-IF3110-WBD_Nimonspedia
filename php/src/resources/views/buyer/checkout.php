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
</head>
<body>
<?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>
<?php require_once __DIR__ . '/../components/modal_confirm.php'; ?>
<?php require_once __DIR__ . '/../components/modal_alert.php'; ?>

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

<script src="/js/ajax-helper.js"></script>
<script src="/js/modal_confirm.js"></script>
<script src="/js/modal_alert.js"></script>
<script src="/js/checkout.js"></script>
</body>
</html>
<nav class="seller-nav">
    <div class="seller-nav-container">
        <div class="seller-nav-logo">
            <a href="/seller/dashboard">
                <img src="/image/logo.png" alt="Nimonspedia Logo">
                <span>Seller Center</span>
            </a>
        </div>
        <ul class="seller-nav-links">
            <li><a href="/seller/dashboard">Dashboard</a></li>
            <li><a href="/seller/products">Produk</a></li>
            <li><a href="/seller/orders">Orders</a></li>
            <li><a href="/seller/profile">Profil & Toko</a></li>
        </ul>
        <div class="seller-nav-user">
            <div class="seller-nav-balance">
                <span id="navbar-store-balance">Rp 0</span>
            </div>
            <button id="logout-btn" class="btn-logout">Logout</button>
        </div>
    </div>
</nav>

<link rel="stylesheet" href="/css/modal_confirm.css">
<link rel="stylesheet" href="/css/modal_alert.css">
<?php include __DIR__ . '/../components/modal_confirm.php'; ?>
<?php include __DIR__ . '/../components/modal_alert.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/modal_confirm.js"></script>
<script src="/js/modal_alert.js"></script>
<script src="/js/seller_navbar.js"></script>

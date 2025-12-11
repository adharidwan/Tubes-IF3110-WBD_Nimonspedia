<nav class="seller-nav">
    <div class="seller-nav-container">
        <div class="seller-nav-logo">
            <a href="/seller/dashboard">
                <img src="/image/logo.png" alt="Nimonspedia Logo">
                <span>Seller Center</span>
            </a>
        </div>

        <!-- Mobile Menu Button -->
        <button class="mobile-menu-btn" id="sellerMobileMenuBtn" aria-label="Toggle menu">
            <span></span>
            <span></span>
            <span></span>
        </button>

        <div class="seller-nav-content" id="sellerNavContent">
            <ul class="seller-nav-links">
                <li><a href="/seller/dashboard">Dashboard</a></li>
                <li><a href="/seller/products">Produk</a></li>
                <li><a href="/seller/orders">Orders</a></li>
                <li><a href="/seller/auctions">Lelang</a></li>
                <li><a href="/seller/reviews">Ulasan</a></li>
                <li><a href="/seller/profile">Profil & Toko</a></li>
                <li>
                    <a href="/chat" class="seller-chat-link" aria-label="Chat">
                        Chat
                    </a>
                </li>
            </ul>
            <div class="seller-nav-user">
                <div class="seller-nav-balance">
                    <span id="navbar-store-balance">Rp 0</span>
                </div>
                <button id="logout-btn" class="btn-logout">Logout</button>
            </div>
        </div>
    </div>
</nav>

<link rel="stylesheet" href="/css/modal_confirm.css">
<link rel="stylesheet" href="/css/modal_alert.css">
<?php include __DIR__ . '/../components/modal_confirm.php'; ?>
<?php include __DIR__ . '/../components/modal_alert.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/mobile-menu.js"></script>
<script src="/js/modal_confirm.js"></script>
<script src="/js/modal_alert.js"></script>
<script src="/js/seller_navbar.js"></script>

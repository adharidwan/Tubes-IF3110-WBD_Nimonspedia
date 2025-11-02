<nav class="buyer-nav">
    <div class="buyer-nav-container">
        <div class="buyer-nav-logo">
            <a href="/" id="logoLink">
                <img src="/image/logo.png" alt="Nimonspedia Logo">
                <span>Nimonspedia</span>
            </a>
        </div>

        <!-- Hamburger Menu Button (Mobile) -->
        <button class="mobile-menu-btn" id="mobileMenuBtn" aria-label="Toggle menu">
            <span></span>
            <span></span>
            <span></span>
        </button>

        <div class="buyer-nav-actions" id="buyerNavActions">
            <div class="nav-balance" id="navBalance">Rp 0</div>

            <a href="/buyer/cart" class="nav-cart" id="navCart" aria-label="Keranjang belanja">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="9" cy="21" r="1"></circle>
                    <circle cx="20" cy="21" r="1"></circle>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
                <span class="cart-badge" id="cartBadge" style="display: none;" aria-label="Jumlah item di keranjang">0</span>
            </a>

            <div class="profile-dropdown" id="profileDropdown" style="display: none;">
                <button class="profile-btn" id="profileBtn" aria-label="Menu profil" aria-expanded="false" aria-haspopup="true">
                    <div class="profile-avatar" id="profileAvatar">U</div>
                    <span class="profile-name" id="profileName">User</span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                </button>
                <div class="profile-menu" role="menu">
                    <a href="/buyer/profile" role="menuitem">Profil Saya</a>
                    <a href="/buyer/orders" role="menuitem">Pesanan Saya</a>
                    <button class="logout" id="logoutBtn" role="menuitem">Keluar</button>
                </div>
            </div>

            <div class="auth-buttons" id="authButtons">
                <a href="/login" class="btn-login" role="button">Login</a>
                <a href="/register" class="btn-register" role="button">Register</a>
            </div>
        </div>
    </div>
</nav>

<!-- Top-up Modal Component -->
<link rel="stylesheet" href="/css/topup_modal.css">
<link rel="stylesheet" href="/css/modal_confirm.css">
<link rel="stylesheet" href="/css/modal_alert.css">
<?php include __DIR__ . '/../components/topup_modal.php'; ?>
<?php include __DIR__ . '/../components/modal_confirm.php'; ?>
<?php include __DIR__ . '/../components/modal_alert.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/modal_confirm.js"></script>
<script src="/js/modal_alert.js"></script>
<script src="/js/topup_modal.js"></script>
<script src="/js/buyer_navbar.js"></script>

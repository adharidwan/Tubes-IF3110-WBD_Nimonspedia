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

            <a href="/buyer/cart" class="nav-cart" id="navCart" aria-label="Keranjang belanja" style="display: none;">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="9" cy="21" r="1"></circle>
                    <circle cx="20" cy="21" r="1"></circle>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
                <span class="cart-badge" id="cartBadge" style="display: none;" aria-label="Jumlah item di keranjang">0</span>
            </a>

            <a href="/auction" class="nav-auction" id="navAuction">
              <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" width="36" height="36">
                <g fill="currentColor">
                  <path d="M11.623 7.603l6.062 3.5c0.479 0.276 1.090 0.112 1.365-0.366 0.277-0.478 0.113-1.090-0.365-1.365l-6.062-3.5c-0.479-0.276-1.090-0.112-1.366 0.365s-0.112 1.089 0.366 1.366z"/>
                  <path d="M17.186 11.969l-6.062-3.5-3.5 6.062 6.062 3.5 3.5-6.062z"/>
                  <path d="M6.123 17.129l6.062 3.5c0.478 0.276 1.090 0.112 1.365-0.366s0.112-1.090-0.365-1.365l-6.062-3.5c-0.479-0.276-1.090-0.112-1.366 0.365-0.277 0.478-0.112 1.090 0.366 1.366z"/>
                  <path d="M27.012 19.951l-11.076-5.817-1 1.732 10.576 6.683c0.717 0.414 1.635 0.169 2.049-0.549s0.168-1.635-0.549-2.049z"/>
                  <path d="M16.033 25c0-0.553-0.448-1-1-1h-9c-0.553 0-1 0.447-1 1 0 0.552 0 1 0 1l-1.033-0.021 0.033 1.021h13l0.047-0.958-0.984-0.042c0 0-0.063-0.448-0.063-1z"/>
                </g>
              </svg>
            </a>

            <a href="/chat" class="nav-chat" id="navChat" aria-label="Chat">
              <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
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

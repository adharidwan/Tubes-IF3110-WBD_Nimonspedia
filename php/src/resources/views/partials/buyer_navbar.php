<nav class="buyer-nav">
    <div class="buyer-nav-container">
        <div class="buyer-nav-logo">
            <a href="/" id="logoLink">
                <img src="/image/logo.png" alt="Nimonspedia Logo">
                <span>Nimonspedia</span>
            </a>
        </div>

        <div class="buyer-nav-actions">
            <div class="nav-balance" id="navBalance">Rp 0</div>

            <a href="/buyer/cart" class="nav-cart" id="navCart">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="9" cy="21" r="1"></circle>
                    <circle cx="20" cy="21" r="1"></circle>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                </svg>
                <span class="cart-badge" id="cartBadge" style="display: none;">0</span>
            </a>

            <div class="profile-dropdown" id="profileDropdown" style="display: none;">
                <button class="profile-btn" id="profileBtn">
                    <div class="profile-avatar" id="profileAvatar">U</div>
                    <span class="profile-name" id="profileName">User</span>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="6 9 12 15 18 9"></polyline>
                    </svg>
                </button>
                <div class="profile-menu">
                    <a href="/buyer/profile">Profil Saya</a>
                    <a href="/buyer/orders">Pesanan Saya</a>
                    <button class="logout" id="logoutBtn">Keluar</button>
                </div>
            </div>

            <div class="auth-buttons" id="authButtons">
                <button class="btn-login" onclick="window.location.href='/login'">Login</button>
                <button class="btn-register" onclick="window.location.href='/register'">Register</button>
            </div>
        </div>
    </div>
</nav>

<script src="/js/ajax-helper.js"></script>
<script>
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();

    const profileDropdown = document.getElementById('profileDropdown');
    const profileBtn = document.getElementById('profileBtn');
    profileBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        profileDropdown.classList.toggle('active');
    });

    const profileMenu = profileDropdown?.querySelector('.profile-menu');
    profileMenu?.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    document.addEventListener('click', () => {
        profileDropdown?.classList.remove('active');
    });

    const logoutBtn = document.getElementById('logoutBtn');
    logoutBtn?.addEventListener('click', async () => {
        const confirmed = await showConfirm({
            title: 'Konfirmasi Logout',
            message: 'Apakah Anda yakin ingin keluar?',
            confirmText: 'Ya, Keluar',
            cancelText: 'Batal'
        });

        if (!confirmed) return;

        try {
            const res = await ajaxGet('/api/auth/logout');
            const data = res.data;
            if (data.success) {
                window.location.href = '/login';
            }
        } catch (err) {
            await showAlert({
                title: 'Logout Gagal',
                message: 'Gagal logout. Silakan coba lagi.',
                type: 'error'
            });
        }
    });

    loadCartCount();
    loadNavbarBalance();
    
    // Listen for balance update events
    document.addEventListener('balanceUpdated', function(e) {
        updateNavbarBalance(e.detail.balance);
    });
});

async function checkAuthStatus() {
    try {
        const res = await ajaxGet('/api/auth/check');
        const data = res.data;
        if (data.success && data.user) {
            document.getElementById('authButtons').style.display = 'none';
            document.getElementById('profileDropdown').style.display = 'block';
            document.getElementById('profileName').textContent = data.user.name;
            document.getElementById('profileAvatar').textContent = data.user.name.charAt(0).toUpperCase();
            // Update logo link for logged in user
            document.getElementById('logoLink').href = '/buyer/home';
        } else {
            document.getElementById('authButtons').style.display = 'flex';
            document.getElementById('profileDropdown').style.display = 'none';
            // Keep logo link to home for guest
            document.getElementById('logoLink').href = '/';
        }
    } catch (err) {
        console.error('Error checking auth status:', err);
    }
}

async function loadCartCount() {
    try {
        const res = await ajaxGet('/api/cart/count');
        const data = res.data;
        if (data.success && data.count > 0) {
            const badge = document.getElementById('cartBadge');
            badge.textContent = data.count;
            badge.style.display = 'block';
        }
    } catch (err) {
        console.error('Error loading cart count:', err);
    }
}

async function loadNavbarBalance() {
    try {
        const res = await ajaxGet('/api/buyer/balance');
        const data = res.data;
        if (data.success && data.balance !== undefined) {
            updateNavbarBalance(data.balance);
        }
    } catch (err) {
        console.error('Error loading balance:', err);
    }
}

function updateNavbarBalance(balance) {
    const navBalanceElement = document.getElementById('navBalance');
    if (navBalanceElement) {
        navBalanceElement.textContent = "Rp " + balance.toLocaleString('id-ID');
    }
}
</script>

<!-- Top-up Modal Component -->
<link rel="stylesheet" href="/css/topup_modal.css">
<link rel="stylesheet" href="/css/modal_confirm.css">
<link rel="stylesheet" href="/css/modal_alert.css">
<?php include __DIR__ . '/../components/topup_modal.php'; ?>
<?php include __DIR__ . '/../components/modal_confirm.php'; ?>
<?php include __DIR__ . '/../components/modal_alert.php'; ?>
<script src="/js/modal_confirm.js"></script>
<script src="/js/modal_alert.js"></script>
<script src="/js/topup_modal.js"></script>

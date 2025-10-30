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
                <!-- ID ini akan diisi oleh JS -->
                <span id="navbar-store-balance">Balance: Memuat...</span>
            </div>
            <!-- ID ini untuk JS logout -->
            <button id="logout-btn" class="btn-logout">Logout</button>
        </div>
    </div>
</nav>

<script>

document.addEventListener('DOMContentLoaded', function() {
    const logoutBtn = document.getElementById('logout-btn');
    if(logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            try {
                const response = await fetch('/api/auth/logout', { method: 'GET' });
                const data = await response.json();
                if(data.success) {
                    window.location.href = '/login';
                }
            } catch (error) {
                console.error('Logout failed:', error);
                alert('Logout gagal. Silakan coba lagi.');
            }
        });
    }
});
</script>

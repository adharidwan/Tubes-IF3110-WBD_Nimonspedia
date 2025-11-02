<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Beranda - Nimonspedia | Platform Jual Beli Online Terpercaya</title>
    <meta name="description" content="Nimonspedia - Platform jual beli online terpercaya. Belanja mudah, transaksi aman, atau buka toko gratis dan mulai berjualan hari ini!">
    <meta name="theme-color" content="#4F46E5">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="default">

    <link rel="manifest" href="/manifest.json">
    <link rel="icon" type="image/png" href="/image/logo.png">

    <link rel="stylesheet" href="/css/base.css">
    <link rel="stylesheet" href="/css/home.css">
    <link rel="stylesheet" href="/css/buyer.css">
</head>
<body>
    <!-- Guest Navbar -->
    <nav class="home-nav">
        <div class="home-nav-container">
            <a href="#product-discovery" class="home-nav-logo">
                <img src="/image/logo.png" alt="Nimonspedia Logo">
                <span>Nimonspedia</span>
            </a>
            
            <div class="home-nav-actions">
                <a href="/login" class="btn btn-outline" aria-label="Masuk ke akun">Masuk</a>
                <a href="/register" class="btn btn-primary" aria-label="Daftar akun baru">Daftar</a>
            </div>
        </div>
    </nav>

    <!-- Hero Section -->
    <section class="hero">
        <div class="hero-content">
            <div class="hero-badge">Platform Jual Beli #1 untuk UMKM Indonesia</div>
            <h1 class="hero-title">Nimonspedia: Tempat Jual Beli yang Menguntungkan</h1>
            <p class="hero-subtitle">Belanja Hemat, Jualan Untung - Semua dalam Satu Platform</p>
            <p class="hero-description">
                Bergabunglah dengan ribuan pembeli dan penjual yang sudah mempercayai Nimonspedia. 
                Transaksi aman dengan sistem balance holding, pengiriman cepat, dan dukungan 24/7.
            </p>
            <div class="hero-actions">
                <a href="/register?role=buyer" class="btn btn-primary btn-lg">
                    Mulai Belanja Sekarang
                </a>
                <a href="/register?role=seller" class="btn btn-outline btn-lg">
                    Buka Toko Gratis
                </a>
            </div>
            <div class="hero-stats">
                <div class="hero-stat">
                    <strong>1000+</strong>
                    <span>Produk Terjual</span>
                </div>
                <div class="hero-stat">
                    <strong>500+</strong>
                    <span>Toko Terdaftar</span>
                </div>
                <div class="hero-stat">
                    <strong>99%</strong>
                    <span>Kepuasan Pelanggan</span>
                </div>
            </div>
        </div>
    </section>

    <section class="product-discovery" id="product-discovery">
        <div class="discovery-container">
            <h2 class="section-title">Jelajahi Produk Terbaik</h2>
            <p class="section-subtitle">Temukan berbagai produk berkualitas dari penjual terpercaya</p>
            
            <div class="discovery-search">
                <div class="search-wrapper">
                    <label for="homeSearchInput" class="sr-only">Cari produk</label>
                    <input type="text" id="homeSearchInput" placeholder="Cari produk..." aria-label="Cari produk" />
                    <button id="homeSearchBtn" aria-label="Cari produk">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="11" cy="11" r="8"></circle>
                            <path d="m21 21-4.35-4.35"></path>
                        </svg>
                        Cari
                    </button>
                </div>

                <div class="filter-group">
                    <div class="filter-dropdown-wrapper">
                        <button class="filter-dropdown-btn" id="homeCategoryDropdownBtn" type="button" aria-label="Pilih kategori">
                            <span id="categoryDropdownLabel">Semua Kategori</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="6 9 12 15 18 9"></polyline>
                            </svg>
                        </button>
                        <div class="filter-dropdown-content" id="homeCategoryDropdown">
                            <label>Kategori (Pilih beberapa)</label>
                            <div id="homeCategoryFilter" class="category-checkbox-group" role="group" aria-label="Pilih kategori produk">
                                <!-- Categories will be loaded here -->
                            </div>
                        </div>
                    </div>

                    <div class="price-filter">
                        <label for="homeMinPrice" class="sr-only">Harga minimum</label>
                        <input type="number" id="homeMinPrice" placeholder="Min Harga" min="0" aria-label="Harga minimum" />
                        <span aria-hidden="true">-</span>
                        <label for="homeMaxPrice" class="sr-only">Harga maksimum</label>
                        <input type="number" id="homeMaxPrice" placeholder="Max Harga" min="0" aria-label="Harga maksimum" />
                    </div>

                    <button id="homeApplyFilter" class="btn-filter" aria-label="Terapkan filter">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                        </svg>
                        Terapkan Filter
                    </button>

                    <div class="items-per-page">
                        <label for="homeItemsPerPage">Tampilkan:</label>
                        <select id="homeItemsPerPage" class="items-per-page-select" aria-label="Jumlah item per halaman">
                            <option value="4">4 item</option>
                            <option value="8" selected>8 item</option>
                            <option value="12">12 item</option>
                            <option value="16">16 item</option>
                        </select>
                    </div>
                </div>

                <!-- Active Filters Display -->
                <div id="homeActiveFilters" class="active-filters" style="display: none;"></div>
            </div>
            
            <div id="homeProductGrid" class="product-grid" role="region" aria-live="polite" aria-label="Daftar produk"></div>

            <nav id="homePagination" class="pagination" aria-label="Navigasi halaman produk"></nav>
            
            <div class="discovery-cta">
                <a href="/register" class="btn btn-primary">Lihat Semua Produk →</a>
            </div>
        </div>
    </section>

    <!-- Features Section -->
    <section class="features">
        <div class="features-container">
            <h2 class="section-title">Kenapa Nimonspedia Pilihan Terbaik?</h2>
            <p class="section-subtitle">Pengalaman belanja dan berjualan yang aman, mudah, dan menguntungkan</p>
            
            <div class="features-grid">
                <div class="feature-card">
                    <div class="feature-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="9" cy="21" r="1"></circle>
                            <circle cx="20" cy="21" r="1"></circle>
                            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                        </svg>
                    </div>
                    <h3 class="feature-title">Belanja Mudah & Cepat</h3>
                    <p class="feature-description">
                        Temukan ribuan produk berkualitas dengan fitur pencarian canggih dan filter kategori yang lengkap.
                        Checkout hanya dalam beberapa klik!
                    </p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                        </svg>
                    </div>
                    <h3 class="feature-title">100% Transaksi Aman</h3>
                    <p class="feature-description">
                        Sistem balance holding yang melindungi pembeli dan penjual. Dana ditahan sampai barang diterima dengan baik.
                    </p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line>
                            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path>
                            <polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline>
                            <line x1="12" y1="22.08" x2="12" y2="12"></line>
                        </svg>
                    </div>
                    <h3 class="feature-title">Pengiriman Terpercaya</h3>
                    <p class="feature-description">
                        Lacak pesanan Anda secara real-time. Integrasi dengan berbagai ekspedisi untuk pengiriman cepat ke seluruh Indonesia.
                    </p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M20 7h-9"></path>
                            <path d="M14 17H5"></path>
                            <circle cx="17" cy="17" r="3"></circle>
                            <circle cx="7" cy="7" r="3"></circle>
                        </svg>
                    </div>
                    <h3 class="feature-title">Buka Toko GRATIS</h3>
                    <p class="feature-description">
                        Tanpa biaya berlangganan! Kelola produk, pesanan, dan keuangan toko Anda dengan dashboard seller yang intuitif.
                    </p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                        </svg>
                    </div>
                    <h3 class="feature-title">Proses Instant</h3>
                    <p class="feature-description">
                        Daftar dalam hitungan detik, langsung bisa belanja atau berjualan. Tidak perlu verifikasi yang rumit.
                    </p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                    </div>
                    <h3 class="feature-title">Fitur Lengkap</h3>
                    <p class="feature-description">
                        Keranjang belanja, wishlist, manajemen stok, riwayat transaksi, dan notifikasi real-time untuk pengalaman terbaik.
                    </p>
                </div>
            </div>
        </div>
    </section>
                    </p>
                </div>
            </div>
        </div>
    </section>

    <!-- CTA Section -->
    <section class="cta">
        <div class="cta-content">
            <h2 class="cta-title">Siap Bergabung dengan Nimonspedia?</h2>
            <p class="cta-description">
                Daftar sekarang dan nikmati pengalaman belanja atau berjualan yang menyenangkan!
            </p>
            <div class="cta-actions">
                <a href="/register" class="btn btn-primary btn-lg">Daftar Sekarang</a>
                <a href="/login" class="btn btn-outline btn-lg">Sudah Punya Akun? Masuk</a>
            </div>
        </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
        <div class="footer-container">
            <div class="footer-content">
                <div class="footer-section">
                    <h3>Nimonspedia</h3>
                    <p>Platform jual beli online terpercaya di Indonesia</p>
                </div>
                
                <div class="footer-section">
                    <h4>Informasi</h4>
                    <ul>
                        <li><a href="/about" aria-label="Tentang Kami">Tentang Kami</a></li>
                    </ul>
                </div>
                
                <div class="footer-section">
                    <h4>Hubungi Kami</h4>
                    <ul>
                        <li>Email: info@nimonspedia.com</li>
                        <li>Telepon: (021) 1234-5678</li>
                    </ul>
                </div>
            </div>
            
            <div class="footer-bottom">
                <p>&copy; 2025 Nimonspedia. Semua hak cipta dilindungi.</p>
            </div>
        </div>
    </footer>

    <?php require_once __DIR__ . '/components/toast.php'; ?>
    <script src="/js/global-error-handler.js"></script>
    <script src="/js/ajax-helper.js"></script>
    <script src="/js/home_product_discovery.js"></script>

    <script>
        // Register Service Worker
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('/sw.js')
                    .then(registration => console.log('SW registered'))
                    .catch(err => console.log('SW registration failed'));
            });
        }
    </script>
</body>
</html>

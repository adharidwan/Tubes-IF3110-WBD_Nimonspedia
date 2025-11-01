<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Beranda - Nimonspedia | Platform Jual Beli Online Terpercaya</title>
    <meta name="description" content="Nimonspedia - Platform jual beli online terpercaya. Belanja mudah, transaksi aman, atau buka toko gratis dan mulai berjualan hari ini!">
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
                <a href="/login" class="btn btn-outline">Masuk</a>
                <a href="/register" class="btn btn-primary">Daftar</a>
            </div>
        </div>
    </nav>

    <!-- Hero Section -->
    <section class="hero">
        <div class="hero-content">
            <div class="hero-badge">🚀 Platform Jual Beli #1 untuk UMKM Indonesia</div>
            <h1 class="hero-title">Nimonspedia: Tempat Jual Beli yang Menguntungkan</h1>
            <p class="hero-subtitle">Belanja Hemat, Jualan Untung - Semua dalam Satu Platform</p>
            <p class="hero-description">
                Bergabunglah dengan ribuan pembeli dan penjual yang sudah mempercayai Nimonspedia. 
                Transaksi aman dengan sistem balance holding, pengiriman cepat, dan dukungan 24/7.
            </p>
            <div class="hero-actions">
                <a href="/register?role=buyer" class="btn btn-primary btn-lg">
                    🛒 Mulai Belanja Sekarang
                </a>
                <a href="/register?role=seller" class="btn btn-outline btn-lg">
                    💼 Buka Toko Gratis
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
                    <input type="text" id="homeSearchInput" placeholder="Cari produk..." />
                    <button id="homeSearchBtn">Cari</button>
                </div>
                
                <div class="filter-group">
                    <select id="homeCategoryFilter">
                        <option value="">Semua Kategori</option>
                    </select>
                    
                    <div class="price-filter">
                        <input type="number" id="homeMinPrice" placeholder="Min Harga" min="0" />
                        <span>-</span>
                        <input type="number" id="homeMaxPrice" placeholder="Max Harga" min="0" />
                    </div>
                    
                    <button id="homeApplyFilter" class="btn-filter">Terapkan Filter</button>
                </div>
            </div>
            
            <div id="homeProductGrid" class="product-grid"></div>
            
            <div id="homePagination" class="pagination"></div>
            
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
                    <div class="feature-icon">🛍️</div>
                    <h3 class="feature-title">Belanja Mudah & Cepat</h3>
                    <p class="feature-description">
                        Temukan ribuan produk berkualitas dengan fitur pencarian canggih dan filter kategori yang lengkap. 
                        Checkout hanya dalam beberapa klik!
                    </p>
                </div>
                
                <div class="feature-card">
                    <div class="feature-icon">🔒</div>
                    <h3 class="feature-title">100% Transaksi Aman</h3>
                    <p class="feature-description">
                        Sistem balance holding yang melindungi pembeli dan penjual. Dana ditahan sampai barang diterima dengan baik.
                    </p>
                </div>
                
                <div class="feature-card">
                    <div class="feature-icon">📦</div>
                    <h3 class="feature-title">Pengiriman Terpercaya</h3>
                    <p class="feature-description">
                        Lacak pesanan Anda secara real-time. Integrasi dengan berbagai ekspedisi untuk pengiriman cepat ke seluruh Indonesia.
                    </p>
                </div>
                
                <div class="feature-card">
                    <div class="feature-icon">💼</div>
                    <h3 class="feature-title">Buka Toko GRATIS</h3>
                    <p class="feature-description">
                        Tanpa biaya berlangganan! Kelola produk, pesanan, dan keuangan toko Anda dengan dashboard seller yang intuitif.
                    </p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">⚡</div>
                    <h3 class="feature-title">Proses Instant</h3>
                    <p class="feature-description">
                        Daftar dalam hitungan detik, langsung bisa belanja atau berjualan. Tidak perlu verifikasi yang rumit.
                    </p>
                </div>

                <div class="feature-card">
                    <div class="feature-icon">🎯</div>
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
                    <h4>Tentang</h4>
                    <ul>
                        <li><a href="#">Tentang Kami</a></li>
                        <li><a href="#">Karir</a></li>
                        <li><a href="#">Blog</a></li>
                    </ul>
                </div>
                
                <div class="footer-section">
                    <h4>Bantuan</h4>
                    <ul>
                        <li><a href="#">Pusat Bantuan</a></li>
                        <li><a href="#">Cara Belanja</a></li>
                        <li><a href="#">Cara Berjualan</a></li>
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
</body>
</html>

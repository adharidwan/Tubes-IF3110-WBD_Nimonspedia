<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Helpers\Session;

$pageTitle = "Detail Produk";
$productId = $_GET['id'] ?? null;

if (!$productId) {
    header('Location: /');
    exit;
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $pageTitle; ?> - Nimonspedia</title>
    <meta name="description" content="Lihat detail produk dan tambahkan ke keranjang belanja Anda di Nimonspedia.">
    <meta name="theme-color" content="#4F46E5">

    <link rel="manifest" href="/manifest.json">
    <link rel="icon" type="image/png" href="/image/logo.png">

    <link rel="stylesheet" href="/css/base.css">
    <link rel="stylesheet" href="/css/buyer.css">
    <link rel="stylesheet" href="/css/product_detail.css">
</head>
<body>
    <?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>
    
    <main class="product-detail-container">
        <div id="loadingState" class="loading-state">
            <p>Memuat detail produk...</p>
        </div>

        <div id="errorState" class="error-state" style="display: none;">
            <p>Produk tidak ditemukan</p>
            <a href="/" class="btn-back">Kembali ke Beranda</a>
        </div>

        <div id="productContent" class="product-content" style="display: none;">
            <div class="product-layout">
                <div class="product-image-section">
                    <div class="product-image-main">
                        <img id="mainImage" src="" alt="Product" onerror="this.src='/image/placeholder.jpg'">
                    </div>
                </div>

                <div class="product-info-section">
                    <h1 id="productName" class="product-title"></h1>
                    
                    <div class="product-price-section">
                        <span id="productPrice" class="product-price"></span>
                    </div>

                    <div class="product-store">
                        <span class="store-label">Toko:</span>
                        <a href="#" id="storeLink" class="store-name store-link"></a>
                    </div>

                    <div class="store-description">
                        <span class="store-desc-label">Deskripsi Toko:</span>
                        <p id="storeDescription" class="store-desc-text"></p>
                    </div>

                    <div class="product-stock">
                        <span class="stock-label">Stok:</span>
                        <span id="productStock" class="stock-value"></span>
                    </div>

                    <div class="product-category">
                        <span class="category-label">Kategori:</span>
                        <span id="productCategory" class="category-value"></span>
                    </div>

                    <div class="product-actions">
                        <div class="quantity-section">
                            <label for="quantity">Jumlah:</label>
                            <div class="quantity-control">
                                <button id="btnDecrease" class="quantity-btn" aria-label="Kurangi jumlah">−</button>
                                <input type="number" id="quantity" class="quantity-input" value="1" min="1" readonly aria-label="Jumlah produk">
                                <button id="btnIncrease" class="quantity-btn" aria-label="Tambah jumlah">+</button>
                            </div>
                        </div>

                        <div class="action-buttons">
                            <button id="btnAddToCart" class="btn-add-cart" style="display: none;" aria-label="Tambah produk ke keranjang">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <circle cx="9" cy="21" r="1"></circle>
                                    <circle cx="20" cy="21" r="1"></circle>
                                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                                </svg>
                                Tambah ke Keranjang
                            </button>

                            <a id="chatSellerButton" class="btn-chat-seller" href="/chat" aria-label="Chat dengan penjual">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                </svg>
                                Chat Penjual
                            </a>
                            
                            <a id="goAuctionButton" class="btn-secondary" href="#" style="display: none;" aria-label="Pergi ke halaman lelang">
                                Pergi ke Lelang
                            </a>
                            
                            <div id="guestMessage" class="guest-login-message" style="display: none;">
                                <p>Login untuk menambahkan produk ke keranjang</p>
                                <a href="/login" class="btn-login-guest">Login Sekarang</a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="product-description-section">
                <h2 class="section-title">Deskripsi Produk</h2>
                <div id="productDescription" class="product-description"></div>
            </div>

            <div class="product-review-section" id="reviewSection" style="display: none;">
                <h2 class="section-title">Ulasan Pembeli</h2>
                <div id="ratingSummary"></div>

                <div class="review-form-card" id="reviewFormCard" style="display: none;">
                    <h3>Bagikan pengalamanmu</h3>
                    <form id="reviewForm" enctype="multipart/form-data">
                        <input type="hidden" id="reviewOrderId" name="order_id" value="">
                        <div class="form-group">
                            <label for="reviewRating">Rating</label>
                            <select id="reviewRating" name="rating" required>
                                <option value="">Pilih rating</option>
                                <option value="5">5 - Sangat puas</option>
                                <option value="4">4 - Puas</option>
                                <option value="3">3 - Cukup</option>
                                <option value="2">2 - Kurang</option>
                                <option value="1">1 - Buruk</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="reviewContent">Review (max 500 karakter)</label>
                            <textarea id="reviewContent" name="content" maxlength="500" rows="4" placeholder="Ceritakan pengalaman belanja kamu"></textarea>
                        </div>
                        <div class="form-group">
                            <label for="reviewPhotos">Foto (opsional, maks 3)</label>
                            <input type="file" id="reviewPhotos" name="photos[]" accept="image/*" multiple>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn-add-cart">Kirim Review</button>
                            <small id="reviewHelper" class="text-muted"></small>
                        </div>
                    </form>
                </div>

                <div id="reviewList" class="review-list"></div>
                <div class="review-actions">
                    <button id="loadMoreReviews" class="btn-secondary" style="display: none;">Muat lebih banyak</button>
                </div>
            </div>
        </div>
    </main>

    <?php require_once __DIR__ . '/../components/toast.php'; ?>
    <script>
        const PRODUCT_ID = <?= json_encode($productId); ?>;
    </script>
    <script src="/js/global-error-handler.js"></script>
    <script src="/js/ajax-helper.js"></script>
    <script src="/js/mobile-menu.js"></script>
    <script src="/js/product_detail.js"></script>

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
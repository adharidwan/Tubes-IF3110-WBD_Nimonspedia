<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;
AuthMiddleware::requireSeller();
$pageTitle = "Pesanan";
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale-1.0">
    <title><?php echo $pageTitle; ?> - Nimonspedia Seller Center</title>
    <link rel="stylesheet" href="/css/main.css">
</head>
<body>

<div class="seller-wrapper">
    <?php require_once __DIR__ . '/../partials/seller_navbar.php'; ?>

    <!-- Konten Halaman -->
    <main class="seller-content">
        <div class="seller-header">
            <h1>Manajemen Pesanan</h1>
            <p>Kelola semua pesanan yang masuk ke toko Anda.</p>
        </div>

        <div class="seller-toolbar">
            <!-- Filter Tabs -->
            <div class="filter-tabs" id="filterTabs">
                <button class="filter-tab active" data-status="">Semua</button>
                <button class="filter-tab" data-status="waiting_approval">Menunggu Persetujuan</button>
                <button class="filter-tab" data-status="approved">Disetujui</button>
                <button class="filter-tab" data-status="on_delivery">Dikirim</button>
                <button class="filter-tab" data-status="received">Selesai</button>
                <button class="filter-tab" data-status="rejected">Ditolak</button>
            </div>
        </div>

        <div class="search-filter-group">
            <input type="text" id="searchInput" class="form-control search-input" placeholder="Cari Order ID atau Nama Buyer...">
            <div class="items-per-page">
                <label for="itemsPerPage">Tampilkan:</label>
                <select id="itemsPerPage" class="items-per-page-select">
                    <option value="4">4 item</option>
                    <option value="8">8 item</option>
                    <option value="12" selected>12 item</option>
                    <option value="20">20 item</option>
                </select>
            </div>
        </div>

        <!-- Notifikasi -->
        <div id="notification"></div>

        <!-- Daftar Order -->
        <div class="order-list" id="orderList">
            <div class="empty-state">Memuat pesanan...</div>
        </div>

        <!-- Pagination -->
        <div class="pagination" id="pagination"></div>
    </main>
</div>

<!-- Modal 1: Detail Order (Sesuai Spek Hal. 33) -->
<div id="detailModal" class="modal">
    <div class="modal-content modal-lg">
        <div class="modal-header">
            <h2 class="modal-title">Detail Pesanan</h2>
            <button class="modal-close" id="closeDetailModalBtn">&times;</button>
        </div>
        <div class="modal-body" id="detailModalBody">
            <!-- Konten detail diisi oleh JS -->
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="closeDetailModalBtnFooter">Tutup</button>
        </div>
    </div>
</div>

<!-- Modal 2: Tolak Pesanan (Sesuai Spek Hal. 33) -->
<div id="rejectModal" class="modal">
    <div class="modal-content">
        <form id="rejectForm">
            <div class="modal-header">
                <h2 class="modal-title">Tolak Pesanan</h2>
                <button class="modal-close" id="closeRejectModalBtn">&times;</button>
            </div>
            <div class="modal-body">
                <p>Anda yakin ingin menolak pesanan ini? Saldo akan dikembalikan ke pembeli dan stok akan diperbarui.</p>
                <div class="form-group" style="margin-top: 1rem;">
                    <label for="reject_reason" class="form-label">Alasan Penolakan (Wajib)</label>
                    <textarea id="reject_reason" name="reject_reason" class="form-control" rows="3" required></textarea>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="cancelRejectBtn">Batal</button>
                <button type="submit" class="btn btn-danger" id="confirmRejectBtn">Tolak Pesanan</button>
            </div>
        </form>
    </div>
</div>

<!-- Modal 3: Kirim Pesanan (Sesuai Spek Hal. 33) -->
<div id="shipModal" class="modal">
    <div class="modal-content">
        <form id="shipForm">
            <div class="modal-header">
                <h2 class="modal-title">Kirim Pesanan</h2>
                <button class="modal-close" id="closeShipModalBtn">&times;</button>
            </div>
            <div class="modal-body">
                <p>Masukkan estimasi tanggal pesanan akan tiba di tujuan.</p>
                <div class="form-group" style="margin-top: 1rem;">
                    <label for="delivery_time" class="form-label">Estimasi Waktu Tiba (Wajib)</label>
                    <input type="date" id="delivery_time" name="delivery_time" class="form-control" required>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" id="cancelShipBtn">Batal</button>
                <button type="submit" class="btn btn-primary" id="confirmShipBtn">Kirim</button>
            </div>
        </form>
    </div>
</div>


<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/seller_orders.js"></script>
</body>
</html>
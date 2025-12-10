<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;

AuthMiddleware::requireBuyer();

$pageTitle = "Profil Saya";
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $pageTitle; ?> - Nimonspedia</title>
    <link rel="stylesheet" href="/css/variables.css">
    <link rel="stylesheet" href="/css/base.css">
    <link rel="stylesheet" href="/css/buyer.css">
    <link rel="stylesheet" href="/css/profile.css">
</head>
<body>
<?php require_once __DIR__ . '/../partials/buyer_navbar.php'; ?>

<main class="profile-container">
    <div class="profile-header">
        <h1>Profil Saya</h1>
        <p>Kelola informasi profil Anda</p>
    </div>

    <!-- Profile Info Section -->
    <div class="profile-section">
        <div class="section-header">
            <h2>Informasi Profil</h2>
        </div>
        
        <form id="profileForm" class="profile-form">
            <div class="form-group">
                <label for="name" class="form-label">Nama Lengkap</label>
                <input type="text" id="name" name="name" class="form-control" required disabled>
                <span class="form-error" id="name-error"></span>
            </div>

            <div class="form-group">
                <label for="email" class="form-label">Email</label>
                <input type="email" id="email" name="email" class="form-control" readonly>
                <small class="form-help">Email tidak dapat diubah</small>
            </div>

            <div class="form-group">
                <label for="address" class="form-label">Alamat</label>
                <textarea id="address" name="address" class="form-control" rows="3" required disabled></textarea>
                <span class="form-error" id="address-error"></span>
            </div>

            <div class="form-actions">
                <button type="button" class="btn btn-secondary" id="btnEditProfile">
                    Edit Profil
                </button>
                <button type="submit" class="btn btn-primary" id="btnSaveProfile" style="display: none;">
                    <span class="btn-text">Simpan Perubahan</span>
                    <span class="btn-spinner"></span>
                </button>
                <button type="button" class="btn btn-secondary" id="btnCancelProfile" style="display: none;">
                    Batal
                </button>
            </div>
        </form>
    </div>

    <!-- Push Notification Section -->
    <div class="profile-section">
        <div class="section-header">
            <h2>Push Notification</h2>
            <p class="section-description">Kelola preferensi notifikasi realtime</p>
        </div>

        <div class="push-status" id="pushStatus">Memeriksa dukungan browser...</div>

        <div class="push-actions">
            <button type="button" class="btn btn-primary" id="btnEnablePush">
                Aktifkan Notifikasi
            </button>
            <button type="button" class="btn btn-secondary" id="btnRefreshPush" style="display: none;">
                Perbarui Perangkat
            </button>
        </div>

        <div class="push-grid">
            <div class="push-row">
                <div>
                    <div class="push-label">Chat</div>
                    <div class="push-help">Kabar terbaru saat ada pesan baru</div>
                </div>
                <label class="switch">
                    <input type="checkbox" id="prefChat">
                    <span class="slider round"></span>
                </label>
            </div>
            <div class="push-row">
                <div>
                    <div class="push-label">Auction</div>
                    <div class="push-help">Notifikasi outbid, menang, atau auction akan berakhir</div>
                </div>
                <label class="switch">
                    <input type="checkbox" id="prefAuction">
                    <span class="slider round"></span>
                </label>
            </div>
            <div class="push-row">
                <div>
                    <div class="push-label">Order</div>
                    <div class="push-help">Perubahan status pesanan</div>
                </div>
                <label class="switch">
                    <input type="checkbox" id="prefOrder">
                    <span class="slider round"></span>
                </label>
            </div>
        </div>
    </div>

    <!-- Change Password Section -->
    <div class="profile-section">
        <div class="section-header">
            <h2>Ubah Password</h2>
            <p class="section-description">Pastikan password Anda kuat dan aman</p>
        </div>
        
        <form id="passwordForm" class="profile-form">
            <div class="form-group">
                <label for="current_password" class="form-label">Password Lama</label>
                <div class="password-input-group">
                    <input type="password" id="current_password" name="current_password" class="form-control" required>
                    <button type="button" class="password-toggle" data-target="current_password">
                        <img src="/image/icon/eye.svg" alt="Show password" class="password-icon">
                    </button>
                </div>
                <span class="form-error" id="current_password-error"></span>
            </div>

            <div class="form-group">
                <label for="new_password" class="form-label">Password Baru</label>
                <div class="password-input-group">
                    <input type="password" id="new_password" name="new_password" class="form-control" required>
                    <button type="button" class="password-toggle" data-target="new_password">
                        <img src="/image/icon/eye.svg" alt="Show password" class="password-icon">
                    </button>
                </div>
                <small class="form-help">Min. 8 karakter, harus mengandung huruf besar, huruf kecil, angka, dan simbol</small>
                <span class="form-error" id="new_password-error"></span>
            </div>

            <div class="form-group">
                <label for="confirm_password" class="form-label">Konfirmasi Password Baru</label>
                <div class="password-input-group">
                    <input type="password" id="confirm_password" name="confirm_password" class="form-control" required>
                    <button type="button" class="password-toggle" data-target="confirm_password">
                        <img src="/image/icon/eye.svg" alt="Show password" class="password-icon">
                    </button>
                </div>
                <span class="form-error" id="confirm_password-error"></span>
            </div>

            <div class="form-actions">
                <button type="submit" class="btn btn-primary" id="btnChangePassword">
                    <span class="btn-text">Ubah Password</span>
                    <span class="btn-spinner"></span>
                </button>
            </div>
        </form>
    </div>

    <!-- Top Up Balance Section -->
    <div class="profile-section">
        <div class="section-header">
            <h2>Top Up Saldo</h2>
            <p class="section-description">Isi saldo untuk berbelanja di Nimonspedia</p>
        </div>
        
        <div class="balance-info">
            <div class="balance-label">Saldo Saat Ini</div>
            <div class="balance-value" id="currentBalance">Rp 0</div>
        </div>

        <form id="topUpForm" class="profile-form">
            <div class="form-group">
                <label for="top_up_amount" class="form-label">Jumlah Top Up</label>
                <input type="number" id="top_up_amount" name="amount" class="form-control" 
                       placeholder="Masukkan jumlah" min="10000" max="10000000" step="1000" required>
                <small class="form-help">Min. Rp 10.000 - Max. Rp 10.000.000</small>
                <span class="form-error" id="amount-error"></span>
            </div>

            <div class="quick-amount-buttons">
                <button type="button" class="btn btn-outline quick-amount" data-amount="50000">Rp 50.000</button>
                <button type="button" class="btn btn-outline quick-amount" data-amount="100000">Rp 100.000</button>
                <button type="button" class="btn btn-outline quick-amount" data-amount="200000">Rp 200.000</button>
                <button type="button" class="btn btn-outline quick-amount" data-amount="500000">Rp 500.000</button>
                <button type="button" class="btn btn-outline quick-amount" data-amount="1000000">Rp 1.000.000</button>
            </div>

            <div class="form-actions">
                <button type="submit" class="btn btn-primary" id="btnTopUp">
                    <span class="btn-text">Top Up Sekarang</span>
                    <span class="btn-spinner"></span>
                </button>
            </div>
        </form>
    </div>
    <!-- Confirmation Modal (restored) -->
    <div id="confirmModal" class="modal">
        <div class="modal-content">
            <div class="modal-header">
                <h2 class="modal-title" id="confirmModalTitle">Konfirmasi</h2>
                <button class="modal-close" id="confirmModalClose">&times;</button>
            </div>
            <div class="modal-body">
                <p id="confirmModalMessage">Apakah Anda yakin ingin melanjutkan?</p>
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" id="confirmModalCancel">Batal</button>
                <button class="btn btn-primary" id="confirmModalConfirm">Ya</button>
            </div>
        </div>
    </div>
</main>

<?php include __DIR__ . '/../components/toast.php'; ?>

<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/mobile-menu.js"></script>
<script src="/js/push_settings.js"></script>
<script src="/js/buyer_profile.js"></script>
<script>
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(err => console.error('SW registration failed', err));
    }
</script>
</body>
</html>

<?php
require_once __DIR__ . '/../../../bootstrap/app.php';
use App\Http\Middleware\AuthMiddleware;

AuthMiddleware::requireSeller();

$pageTitle = "Profil & Toko";
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= $pageTitle; ?> - Nimonspedia Seller Center</title>
    <link rel="stylesheet" href="/css/main.css">
    <link rel="stylesheet" href="/css/profile.css">
    <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
</head>
<body>

<div class="seller-wrapper">
    <?php require_once __DIR__ . '/../partials/seller_navbar.php'; ?>

    <main class="seller-content">
        <div class="seller-header">
            <h1>Profil & Pengaturan Toko</h1>
            <p>Kelola informasi profil dan toko Anda</p>
        </div>

        <!-- Store Info Section -->
        <div class="profile-section">
            <div class="section-header">
                <h2>Informasi Toko</h2>
            </div>
            
            <form id="storeForm" class="profile-form">
                <div class="store-form-grid">
                    <!-- Left Column: Logo -->
                    <div class="store-logo-column">
                        <label class="form-label">Logo Toko</label>
                        <div class="store-logo-container">
                            <div class="current-logo-display">
                                <img id="current_store_logo" src="" alt="Logo Toko" class="current-logo-img">
                                <p id="no_logo_text" class="no-logo-text" style="display: none;">Belum ada logo toko</p>
                            </div>
                            <div class="logo-upload-section" style="display: none;">
                                <div class="file-upload-wrapper">
                                    <input type="file" id="store_logo" name="store_logo" accept="image/jpeg,image/png,image/gif,image/webp" class="file-input">
                                    <label for="store_logo" class="file-label">
                                        <span class="file-text">Pilih logo toko baru</span>
                                    </label>
                                </div>
                                <small class="form-help">Format: JPG, PNG, GIF, WEBP. Maksimal 2MB</small>
                                <div id="new_logo_preview" class="file-preview" style="display: none;">
                                    <img id="new_logo_img" src="" alt="Preview Logo Baru">
                                    <button type="button" id="remove_new_logo" class="file-remove" aria-label="Hapus logo">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                            <line x1="18" y1="6" x2="6" y2="18"></line>
                                            <line x1="6" y1="6" x2="18" y2="18"></line>
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        </div>
                        <span class="form-error" id="store_logo-error"></span>
                    </div>

                    <!-- Right Column: Store Info -->
                    <div class="store-info-column">
                        <div class="form-group">
                            <label for="store_name" class="form-label">Nama Toko</label>
                            <input type="text" id="store_name" name="store_name" class="form-control" maxlength="100" required disabled>
                            <small class="form-help">Maksimal 100 karakter</small>
                            <span class="form-error" id="store_name-error"></span>
                        </div>

                        <div class="form-group">
                            <label for="store_description" class="form-label">Deskripsi Toko</label>
                            <div id="store_description_editor" style="height: 200px;"></div>
                            <textarea id="store_description" name="store_description" style="display: none;" required></textarea>
                            <span class="form-error" id="store_description-error"></span>
                        </div>
                    </div>
                </div>

                <div class="form-actions">
                    <button type="button" class="btn btn-secondary" id="btnEditStore">
                        Edit Toko
                    </button>
                    <button type="submit" class="btn btn-primary" id="btnSaveStore" style="display: none;">
                        <span class="btn-text">Simpan Perubahan Toko</span>
                        <span class="btn-spinner"></span>
                    </button>
                    <button type="button" class="btn btn-secondary" id="btnCancelStore" style="display: none;">
                        Batal
                    </button>
                </div>
            </form>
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
                        <span class="btn-text">Simpan Perubahan Profil</span>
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
                <p class="section-description">Atur preferensi notifikasi untuk chat, auction, dan order</p>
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
                        <div class="push-help">Notifikasi aktivitas auction</div>
                    </div>
                    <label class="switch">
                        <input type="checkbox" id="prefAuction">
                        <span class="slider round"></span>
                    </label>
                </div>
                <div class="push-row">
                    <div>
                        <div class="push-label">Order</div>
                        <div class="push-help">Perubahan status order dari buyer</div>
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
    </main>
</div>

<!-- Confirmation Modal -->
<div id="confirmModal" class="modal">
    <div class="modal-content">
        <div class="modal-header">
            <h2 class="modal-title" id="confirmModalTitle">Konfirmasi</h2>
            <button class="modal-close" id="closeConfirmModal">&times;</button>
        </div>
        <div class="modal-body">
            <p id="confirmModalMessage">Apakah Anda yakin ingin menyimpan perubahan?</p>
        </div>
        <div class="modal-footer">
            <button class="btn btn-secondary" id="cancelConfirmBtn">Batal</button>
            <button class="btn btn-primary" id="confirmActionBtn">Ya, Simpan</button>
        </div>
    </div>
</div>

<?php include __DIR__ . '/../components/toast.php'; ?>

<script src="https://cdn.quilljs.com/1.3.6/quill.js"></script>

<?php require_once __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/push_settings.js"></script>
<script src="/js/seller_profile.js"></script>
<script>
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(err => console.error('SW registration failed', err));
    }
</script>
</body>
</html>

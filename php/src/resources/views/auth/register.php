<?php
require_once __DIR__ . '/../../../bootstrap/app.php';

use App\Http\Middleware\AuthMiddleware;

AuthMiddleware::redirectIfAuthenticated();
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Register - Nimonspedia</title>
    <link rel="stylesheet" href="/css/main.css">
    <link href="https://cdn.quilljs.com/1.3.6/quill.snow.css" rel="stylesheet">
</head>
<body>

<div class="auth-wrapper">
    <a href="/" class="back-button" title="Kembali ke Beranda" aria-label="Kembali ke Beranda">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
    </a>
    <div class="auth-container">
        <div class="auth-left">
            <div class="auth-brand">
                <a href="/" class="auth-logo" title="Kembali ke Beranda">
                    <img src="/image/logo.png" alt="Nimonspedia Logo">
                </a>
                <p class="auth-tagline">Mulai Berjualan atau Belanja Sekarang</p>
                <p class="auth-description">
                    Bergabunglah dengan ribuan pengguna Nimonspedia. 
                    Daftar sebagai pembeli untuk belanja atau sebagai penjual untuk memulai bisnis Anda!
                </p>
            </div>
        </div>

        <div class="auth-right">
            <div class="auth-card">
                <a href="/" class="auth-logo-link" title="Kembali ke Beranda">
                    <img src="/image/logo.png" alt="Nimonspedia Logo">
                </a>
                <div class="auth-header">
                    <h1 class="auth-title">Daftar Akun</h1>
                    <p class="auth-subtitle">Bergabung dengan Nimonspedia</p>
                </div>
                
                <div class="auth-body">
                    <div id="message"></div>
                    
                    <form id="registerForm" class="auth-form" enctype="multipart/form-data">
                    <div class="form-group full-width">
                        <label class="form-label">Pilih Jenis Akun</label>
                        <div class="role-selector">
                            <div class="role-card" data-role="buyer">
                                <div class="role-name">Pembeli</div>
                                <div class="role-description">Belanja produk dari berbagai toko</div>
                            </div>
                            <div class="role-card" data-role="seller">
                                <div class="role-name">Penjual</div>
                                <div class="role-description">Jual produk dan kelola toko</div>
                            </div>
                        </div>
                        <input type="hidden" id="role" name="role" required>
                        <span class="form-error" id="role-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="name" class="form-label">Nama Lengkap</label>
                        <input type="text" id="name" name="name" class="form-control" required>
                        <span class="form-error" id="name-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="email" class="form-label">Email</label>
                        <input type="email" id="email" name="email" class="form-control" required>
                        <span class="form-error" id="email-error"></span>
                    </div>

                    <div class="form-group full-width">
                        <label for="address" class="form-label">Alamat</label>
                        <textarea id="address" name="address" class="form-control" rows="2" required></textarea>
                        <span class="form-error" id="address-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="password" class="form-label">Password</label>
                        <div class="password-input-group">
                            <input type="password" id="password" name="password" class="form-control" 
                                   placeholder="Minimal 8 karakter" required>
                            <button type="button" class="password-toggle" id="togglePassword">
                                <img src="/image/icon/eye.svg" alt="Show password" class="password-icon">
                            </button>
                        </div>
                        <small class="form-help">Min. 8 karakter, harus mengandung huruf besar, huruf kecil, angka, dan simbol</small>
                        <span class="form-error" id="password-error"></span>
                    </div>

                    <div class="form-group">
                        <label for="confirm_password" class="form-label">Konfirmasi Password</label>
                        <div class="password-input-group">
                            <input type="password" id="confirm_password" name="confirm_password" class="form-control" 
                                   placeholder="Ulangi password" required>
                            <button type="button" class="password-toggle" id="toggleConfirmPassword">
                                <img src="/image/icon/eye.svg" alt="Show password" class="password-icon">
                            </button>
                        </div>
                        <span class="form-error" id="confirm_password-error"></span>
                    </div>

                    <div id="sellerFields" class="seller-section full-width" style="display: none;">
                        <div class="seller-fields-grid">
                            <div class="form-group">
                                <label for="store_name" class="form-label">Nama Toko</label>
                                <input type="text" id="store_name" name="store_name" class="form-control" maxlength="100">
                                <small class="form-help">Maksimal 100 karakter</small>
                                <span class="form-error" id="store_name-error"></span>
                            </div>

                            <div class="form-group">
                                <label for="store_logo" class="form-label">Logo Toko (Opsional)</label>
                                <div class="file-upload-wrapper">
                                    <input type="file" id="store_logo" name="store_logo" accept="image/*" class="file-input">
                                    <label for="store_logo" class="file-label">
                                        <span class="file-text">Pilih file logo toko</span>
                                    </label>
                                    <div id="logo-preview" class="file-preview" style="display: none;">
                                        <img id="logo-preview-img" src="" alt="Logo preview">
                                        <button type="button" id="remove-logo" class="file-remove" aria-label="Hapus logo">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                                <line x1="6" y1="6" x2="18" y2="18"></line>
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                                <small class="form-help">Format: JPG, PNG, GIF, WEBP. Maksimal 2MB</small>
                                <span class="form-error" id="store_logo-error"></span>
                            </div>

                            <div class="form-group full-width">
                                <label for="store_description" class="form-label">Deskripsi Toko</label>
                                <div id="store-editor-container"></div>
                                <textarea id="store_description" name="store_description" style="display:none;"></textarea>
                                <span class="form-error" id="store_description-error"></span>
                            </div>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-primary btn-block full-width">
                        <span class="btn-text">Daftar</span>
                        <span class="btn-spinner"></span>
                    </button>
                    </form>
                </div>

                <div class="auth-footer">
                    <p>Sudah punya akun? <a href="/login">Masuk</a></p>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Modal Alert Component -->
<?php include __DIR__ . '/../components/modal_alert.php'; ?>
<?php include __DIR__ . '/../components/toast.php'; ?>

<link rel="stylesheet" href="/css/modal_alert.css">
<script src="https://cdn.quilljs.com/1.3.6/quill.js"></script>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/modal_alert.js"></script>
<script src="/js/register.js"></script>
</body>
</html>
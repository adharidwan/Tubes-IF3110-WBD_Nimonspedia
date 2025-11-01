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
    <title>Login - Nimonspedia</title>
    <link rel="stylesheet" href="/css/main.css">
</head>
<body>

<div class="auth-wrapper">
    <div class="auth-container">
        <!-- Left Side - Brand -->
        <div class="auth-left">
            <div class="auth-brand">
                <div class="auth-logo">
                    <img src="/image/logo.png" alt="Nimonspedia Logo">
                </div>
                <p class="auth-tagline">Jual Beli Mudah Hanya di Nimonspedia</p>
                <p class="auth-description">
                    Gabung dan rasakan kemudahan bertransaksi di Nimonspedia. 
                    Belanja produk dari berbagai toko atau buka toko sendiri!
                </p>
            </div>
        </div>

        <!-- Right Side - Form -->
        <div class="auth-right">
            <div class="auth-card">
                <a href="/" class="auth-logo-link" title="Kembali ke Beranda">
                    <img src="/image/logo.png" alt="Nimonspedia Logo">
                </a>
                <div class="auth-header">
                    <h1 class="auth-title">Selamat Datang</h1>
                    <p class="auth-subtitle">Masuk untuk melanjutkan</p>
                </div>
                
                <div class="auth-body">
                    <div id="message"></div>
                    
                    <form id="loginForm" class="auth-form">
                        <div class="form-group">
                            <label for="email" class="form-label">Email</label>
                            <input type="email" id="email" name="email" class="form-control" required>
                            <span class="form-error" id="email-error"></span>
                        </div>

                        <div class="form-group">
                            <label for="password" class="form-label">Password</label>
                            <div class="password-input-group">
                                <input type="password" id="password" name="password" class="form-control" required>
                                <button type="button" class="password-toggle" id="togglePassword">
                                    <img src="/image/icon/eye.svg" alt="Show password" class="password-icon">
                                </button>
                            </div>
                            <span class="form-error" id="password-error"></span>
                        </div>

                        <button type="submit" class="btn btn-primary btn-block">
                            <span class="btn-text">Masuk</span>
                            <span class="btn-spinner"></span>
                        </button>
                    </form>
                </div>

                <div class="auth-footer">
                    <p>Belum punya akun? <a href="/register">Daftar sekarang</a></p>
                </div>
            </div>
        </div>
    </div>
</div>

<?php include __DIR__ . '/../components/toast.php'; ?>
<script src="/js/global-error-handler.js"></script>
<script src="/js/ajax-helper.js"></script>
<script src="/js/login.js"></script>
</body>
</html>

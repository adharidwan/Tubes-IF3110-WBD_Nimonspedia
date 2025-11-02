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
    <meta name="description" content="Masuk ke akun Nimonspedia Anda untuk mulai berbelanja atau mengelola toko Anda.">
    <meta name="theme-color" content="#4F46E5">

    <link rel="manifest" href="/manifest.json">
    <link rel="icon" type="image/png" href="/image/logo.png">

    <link rel="stylesheet" href="/css/main.css">
</head>
<body>

<div class="auth-wrapper">
    <a href="/" class="back-button" title="Kembali ke Beranda" aria-label="Kembali ke Beranda">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
    </a>
    <div class="auth-container">
        <!-- Left Side - Brand -->
        <div class="auth-left">
            <div class="auth-brand">
                <a href="/" class="auth-logo" title="Kembali ke Beranda">
                    <img src="/image/logo.png" alt="Nimonspedia Logo">
                </a>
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
                                <button type="button" class="password-toggle" id="togglePassword" aria-label="Tampilkan password">
                                    <img src="/image/icon/eye.svg" alt="" class="password-icon" aria-hidden="true">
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

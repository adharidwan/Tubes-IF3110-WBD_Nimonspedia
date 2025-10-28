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
        <div class="auth-card">
            <div class="auth-header">
                <div class="auth-logo">Nimonspedia</div>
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
                                <span class="password-icon">'icon'</span> <!-- ganti icon -->
                            </button>
                        </div>
                        <span class="form-error" id="password-error"></span>
                    </div>

                    <button type="submit" class="btn btn-primary btn-block">
                        <span class="btn-text">Masuk</span>
                        <span class="btn-spinner" style="display: none;">⌛</span>
                    </button>
                </form>
            </div>

            <div class="auth-footer">
                <p>Belum punya akun? <a href="/register">Daftar sekarang</a></p>
            </div>
        </div>
    </div>
</div>

<script src="/js/login.js"></script>
</body>
</html>

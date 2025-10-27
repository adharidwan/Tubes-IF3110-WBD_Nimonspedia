<?php

namespace App\Http\Middleware;

use App\Helpers\Session;

class AuthMiddleware {
    public static function requireAuth() {
        Session::start();
        
        if (!Session::isLoggedIn()) {
            header('Location: /resources/views/auth/login_test.php');
            exit();
        }
    }

    public static function requireBuyer() {
        self::requireAuth();
        
        if (!Session::isBuyer()) {
            header('Location: /resources/views/auth/login_test.php');
            exit();
        }
    }

    public static function requireSeller() {
        self::requireAuth();
        
        if (!Session::isSeller()) {
            header('Location: /resources/views/auth/login_test.php');
            exit();
        }
    }

    public static function redirectIfAuthenticated() {
        Session::start();
        
        if (Session::isLoggedIn()) {
            if (Session::isBuyer()) {
                header('Location: /resources/views/buyer/home.php');
            } else {
                header('Location: /resources/views/seller/dashboard.php');
            }
            exit();
        }
    }
}

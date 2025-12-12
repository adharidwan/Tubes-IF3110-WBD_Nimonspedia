<?php

namespace App\Helpers;

class Session {
    private const SESSION_LIFETIME = 1800; // 30 minutes
    
    public static function start() {
        if (session_status() === PHP_SESSION_NONE) {
            // If output already started, log and bail to avoid header warnings
            if (headers_sent($file, $line)) {
                error_log("Session start blocked: headers already sent at {$file}:{$line}");
                return;
            }

            // Security configurations
            ini_set('session.cookie_httponly', 1);
            ini_set('session.use_only_cookies', 1);
            ini_set('session.cookie_secure', isset($_SERVER['HTTPS']) ? 1 : 0);
            // Respect bootstrap/app.php cookie params (Lax); keep consistent
            ini_set('session.cookie_samesite', 'Lax');
            
            session_start();
            
            // Check session timeout
            self::checkTimeout();
        }
    }
    
    public static function regenerate() {
        self::start();
        session_regenerate_id(true);
    }
    
    private static function checkTimeout() {
        if (self::has('last_activity')) {
            $elapsed = time() - self::get('last_activity');
            if ($elapsed > self::SESSION_LIFETIME) {
                self::destroy();
                return false;
            }
        }
        self::set('last_activity', time());
        return true;
    }

    public static function destroy() {
        self::start();
        session_unset();
        session_destroy();
    }

    public static function set($key, $value) {
        self::start();
        $_SESSION[$key] = $value;
    }

    public static function get($key, $default = null) {
        self::start();
        return $_SESSION[$key] ?? $default;
    }

    public static function has($key) {
        self::start();
        return isset($_SESSION[$key]);
    }

    public static function remove($key) {
        self::start();
        if (isset($_SESSION[$key])) {
            unset($_SESSION[$key]);
        }
    }

    public static function isLoggedIn() {
        return self::has('user_id') && self::has('role');
    }

    public static function getUserId() {
        return self::get('user_id');
    }

    public static function getRole() {
        return self::get('role');
    }

    public static function isBuyer() {
        return self::getRole() === 'BUYER';
    }

    public static function isSeller() {
        return self::getRole() === 'SELLER';
    }

    public static function setFlash($key, $message) {
        self::set('flash_' . $key, $message);
    }

    public static function getFlash($key) {
        $message = self::get('flash_' . $key);
        self::remove('flash_' . $key);
        return $message;
    }

    public static function hasFlash($key) {
        return self::has('flash_' . $key);
    }
}

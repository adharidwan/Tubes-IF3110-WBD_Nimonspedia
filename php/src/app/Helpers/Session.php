<?php

namespace App\Helpers;

class Session {
    public static function start() {
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }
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

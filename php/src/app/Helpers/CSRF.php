<?php

namespace App\Helpers;

class CSRF {
    private const TOKEN_NAME = 'csrf_token';
    private const TOKEN_LIFETIME = 3600; // 1 hour
    
    public static function generateToken() {
        Session::start();
        
        if (!Session::has(self::TOKEN_NAME) || self::isTokenExpired()) {
            $token = bin2hex(random_bytes(32));
            Session::set(self::TOKEN_NAME, $token);
            Session::set(self::TOKEN_NAME . '_time', time());
        }
        
        return Session::get(self::TOKEN_NAME);
    }
    
    public static function getToken() {
        Session::start();
        return Session::get(self::TOKEN_NAME);
    }
    
    public static function validateToken($token) {
        Session::start();
        
        if (!$token || !Session::has(self::TOKEN_NAME)) {
            return false;
        }
        
        if (self::isTokenExpired()) {
            return false;
        }
        
        return hash_equals(Session::get(self::TOKEN_NAME), $token);
    }
    
    private static function isTokenExpired() {
        if (!Session::has(self::TOKEN_NAME . '_time')) {
            return true;
        }
        
        $tokenTime = Session::get(self::TOKEN_NAME . '_time');
        return (time() - $tokenTime) > self::TOKEN_LIFETIME;
    }
    
    public static function getTokenFromRequest() {
        if (isset($_SERVER['HTTP_X_CSRF_TOKEN'])) {
            return $_SERVER['HTTP_X_CSRF_TOKEN'];
        }
        
        if (isset($_POST['csrf_token'])) {
            return $_POST['csrf_token'];
        }
        
        $json = json_decode(file_get_contents('php://input'), true);
        if (isset($json['csrf_token'])) {
            return $json['csrf_token'];
        }
        
        return null;
    }
    
    public static function verifyRequest() {
        $token = self::getTokenFromRequest();
        
        if (!self::validateToken($token)) {
            http_response_code(403);
            header('Content-Type: application/json');
            echo json_encode([
                'success' => false,
                'message' => 'Invalid CSRF token'
            ]);
            exit;
        }
        
        return true;
    }
    
    public static function field() {
        $token = self::generateToken();
        return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars($token) . '">';
    }
    
    public static function metaTag() {
        $token = self::generateToken();
        return '<meta name="csrf-token" content="' . htmlspecialchars($token) . '">';
    }
    
    public static function regenerateToken() {
        Session::start();
        $token = bin2hex(random_bytes(32));
        Session::set(self::TOKEN_NAME, $token);
        Session::set(self::TOKEN_NAME . '_time', time());
        return $token;
    }
}

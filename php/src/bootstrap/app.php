<?php

spl_autoload_register(function ($class) {
    $prefix = 'App\\';
    $base_dir = __DIR__ . '/../app/';
    
    $len = strlen($prefix);
    if (strncmp($prefix, $class, $len) !== 0) {
        return;
    }
    
    $relative_class = substr($class, $len);
    $file = $base_dir . str_replace('\\', '/', $relative_class) . '.php';
    
    if (file_exists($file)) {
        require_once $file;
    }
});

require_once __DIR__ . '/../config/database.php';

use App\Helpers\Session;

// Load .env file if not in environment
if (!getenv('REDIS_HOST')) {
    $envFile = __DIR__ . '/../../.env';
    if (file_exists($envFile)) {
        $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        foreach ($lines as $line) {
            if (strpos(trim($line), '#') === 0) continue;
            if (strpos($line, '=') === false) continue;
            
            list($name, $value) = explode('=', $line, 2);
            $name = trim($name);
            $value = trim($value);
            $value = trim($value, '"\'');
            
            if (!getenv($name)) {
                putenv("$name=$value");
            }
        }
    }
}

// Only setup session for web requests, not CLI
if (php_sapi_name() !== 'cli') {
    try {
        $redisHandler = new \App\Helpers\RedisSessionHandler();
        session_set_save_handler($redisHandler, true);
        error_log("Redis session handler registered");
    } catch (Exception $e) {
        error_log("Redis session handler failed: " . $e->getMessage());
        error_log("Falling back to file-based sessions");
    }

    $sessionLifetime = (int) (getenv('PHP_SESSION_LIFETIME') ?: 3600);

    ini_set('session.gc_maxlifetime', $sessionLifetime);
    ini_set('session.cookie_lifetime', $sessionLifetime);

    session_set_cookie_params([
        'lifetime' => $sessionLifetime,
        'path' => '/',
        'domain' => '',
        'secure' => false,
        'httponly' => true,
        'samesite' => 'Lax'
    ]);

    session_name('PHPSESSID');
    
    Session::start();
}

if (getenv('APP_ENV') === 'development') {
    error_reporting(E_ALL);
    ini_set('display_errors', 1);
} else {
    error_reporting(E_ALL & ~E_DEPRECATED & ~E_STRICT);
    ini_set('display_errors', 0);
}

date_default_timezone_set('Asia/Jakarta');

if (!function_exists('base_path')) {
    function base_path($path = '') {
        return __DIR__ . '/../' . ltrim($path, '/');
    }
}

if (!function_exists('public_path')) {
    function public_path($path = '') {
        return __DIR__ . '/../public/' . ltrim($path, '/');
    }
}

if (!function_exists('view')) {
    function view($view, $data = []) {
        extract($data);
        $viewPath = __DIR__ . '/../resources/views/' . str_replace('.', '/', $view) . '.php';
        
        if (file_exists($viewPath)) {
            require_once $viewPath;
        } else {
            $viewPath = __DIR__ . '/../views/' . str_replace('.', '/', $view) . '.php';
            if (file_exists($viewPath)) {
                require_once $viewPath;
            } else {
                throw new Exception("View not found: {$view}");
            }
        }
    }
}

if (!function_exists('redirect')) {
    function redirect($url) {
        header("Location: {$url}");
        exit();
    }
}

if (!function_exists('old')) {
    function old($key, $default = '') {
        return Session::get('old_' . $key, $default);
    }
}

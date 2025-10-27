<?php

// PSR-4 Autoloader
spl_autoload_register(function ($class) {
    // Convert namespace to file path
    // App\Models\User -> app/Models/User.php
    
    $prefix = 'App\\';
    $base_dir = __DIR__ . '/../app/';
    
    // Check if class uses the namespace prefix
    $len = strlen($prefix);
    if (strncmp($prefix, $class, $len) !== 0) {
        // No, move to the next registered autoloader
        return;
    }
    
    // Get the relative class name
    $relative_class = substr($class, $len);
    
    // Replace namespace separator with directory separator
    $file = $base_dir . str_replace('\\', '/', $relative_class) . '.php';
    
    // If the file exists, require it
    if (file_exists($file)) {
        require_once $file;
    }
});

// Load config and other core files
require_once __DIR__ . '/../config/database.php';

// Start session
use App\Helpers\Session;
Session::start();

// Error reporting (change in production)
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Set timezone
date_default_timezone_set('Asia/Jakarta');

// Define base path helper
if (!function_exists('base_path')) {
    function base_path($path = '') {
        return __DIR__ . '/../' . ltrim($path, '/');
    }
}

// Define public path helper
if (!function_exists('public_path')) {
    function public_path($path = '') {
        return __DIR__ . '/../public/' . ltrim($path, '/');
    }
}

// Define view helper
if (!function_exists('view')) {
    function view($view, $data = []) {
        extract($data);
        $viewPath = __DIR__ . '/../resources/views/' . str_replace('.', '/', $view) . '.php';
        
        if (file_exists($viewPath)) {
            require_once $viewPath;
        } else {
            // Fallback to old views folder
            $viewPath = __DIR__ . '/../views/' . str_replace('.', '/', $view) . '.php';
            if (file_exists($viewPath)) {
                require_once $viewPath;
            } else {
                throw new Exception("View not found: {$view}");
            }
        }
    }
}

// Define redirect helper
if (!function_exists('redirect')) {
    function redirect($url) {
        header("Location: {$url}");
        exit();
    }
}

// Define old input helper (for form repopulation)
if (!function_exists('old')) {
    function old($key, $default = '') {
        return Session::get('old_' . $key, $default);
    }
}

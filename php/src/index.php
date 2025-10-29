<?php

require_once __DIR__ . '/bootstrap/app.php';
require_once __DIR__ . '/routes/web.php';

use App\Helpers\Session;

Session::start();

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$viewRoutes = [
    '/' => __DIR__ . '/resources/views/home.php',
    '/login' => __DIR__ . '/resources/views/auth/login.php',
    '/register' => __DIR__ . '/resources/views/auth/register.php',
    '/buyer/home' => __DIR__ . '/resources/views/buyer/home.php',
    '/seller/dashboard' =>  function() {
        \App\Http\Middleware\AuthMiddleware::requireSeller();
        require __DIR__ . '/resources/views/seller/dashboard.php';
    },
    '/seller/products' => function() {
        \App\Http\Middleware\AuthMiddleware::requireSeller();
        require __DIR__ . '/resources/views/seller/products.php';
    },
    '/seller/products/add' => function() {
        \App\Http\Middleware\AuthMiddleware::requireSeller();
        require __DIR__ . '/resources/views/seller/product_form.php';
    },
    '/seller/products/edit' => function() {
        // Halaman form akan cek query string ?id=...
        \App\Http\Middleware\AuthMiddleware::requireSeller();
        require __DIR__ . '/resources/views/seller/product_form.php';
    },
    '/seller/orders' => function() {
        \App\Http\Middleware\AuthMiddleware::requireSeller();
        require __DIR__ . '/resources/views/seller/orders.php';
    },
];

// Check if it's an API route
if (strpos($uri, '/api/') === 0) {
    Router::dispatch();
    exit;
}

// Check view routes
if (isset($viewRoutes[$uri])) {
    if (is_callable($viewRoutes[$uri])) {
        $viewRoutes[$uri]();
    } else {
        require $viewRoutes[$uri];
    }
} else {
    http_response_code(404);
    echo '404 - Page Not Found';
}

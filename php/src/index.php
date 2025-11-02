<?php

require_once __DIR__ . '/bootstrap/app.php';
require_once __DIR__ . '/routes/web.php';

use App\Helpers\Session;

Session::start();

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$viewRoutes = [
    '/' => __DIR__ . '/resources/views/home.php',
    '/about' => __DIR__ . '/resources/views/about.php',
    '/login' => __DIR__ . '/resources/views/auth/login.php',
    '/register' => __DIR__ . '/resources/views/auth/register.php',
    '/buyer/home' => __DIR__ . '/resources/views/buyer/home.php',
    '/buyer/cart' => __DIR__ . '/resources/views/buyer/cart.php',
    '/buyer/profile' => __DIR__ . '/resources/views/buyer/profile.php',
    '/buyer/checkout' => __DIR__ . '/resources/views/buyer/checkout.php',
    '/buyer/orders' => __DIR__ . '/resources/views/buyer/order.php',
    '/seller/dashboard' => __DIR__ . '/resources/views/seller/dashboard.php',
    '/seller/products' => __DIR__ . '/resources/views/seller/products.php',
    '/seller/products/add' => __DIR__ . '/resources/views/seller/product_form.php',
    '/seller/products/edit' => __DIR__ . '/resources/views/seller/product_form.php',
    '/seller/orders' => __DIR__ . '/resources/views/seller/orders.php',
    '/seller/profile' => __DIR__ . '/resources/views/seller/profile.php',
];

if (preg_match('#^/product/(\d+)$#', $uri, $matches)) {
    $_GET['id'] = $matches[1];
    require __DIR__ . '/resources/views/product/product_detail.php';
    exit;
}

if (preg_match('#^/buyer/product/(\d+)$#', $uri, $matches)) {
    $_GET['id'] = $matches[1];
    require __DIR__ . '/resources/views/product/product_detail.php';
    exit;
}

if (preg_match('#^/store/(\d+)$#', $uri, $matches)) {
    $_GET['id'] = $matches[1];
    require __DIR__ . '/resources/views/buyer/store.php';
    exit;
}

// Handle guest store detail (TODO)

// Check if it's an API route
if (strpos($uri, '/api/') === 0) {
    Router::dispatch();
    exit;
}

// Serve matching view
if (isset($viewRoutes[$uri])) {
    require $viewRoutes[$uri];
} else {
    http_response_code(404);
    echo '404 - Page Not Found';
}

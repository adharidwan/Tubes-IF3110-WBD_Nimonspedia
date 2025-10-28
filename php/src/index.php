<?php

require_once __DIR__ . '/bootstrap/app.php';

use App\Helpers\Session;

Session::start();

$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

$routes = [
    '/' => __DIR__ . '/resources/views/home.php',
    '/login' => __DIR__ . '/resources/views/auth/login.php',
    '/register' => __DIR__ . '/resources/views/auth/register.php',
    '/buyer/home' => __DIR__ . '/resources/views/buyer/home.php',
    '/seller/dashboard' => __DIR__ . '/resources/views/seller/dashboard.php',
];

if (isset($routes[$uri])) {
    if (is_callable($routes[$uri])) {
        $routes[$uri]();
    } else {
        require $routes[$uri];
    }
} else {
    http_response_code(404);
    echo '404 - Page Not Found';
}

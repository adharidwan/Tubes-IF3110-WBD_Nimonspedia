<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProductController;
use App\Http\Middleware\AuthMiddleware;
use App\Http\Controllers\CartController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\SellerController;
use App\Http\Controllers\SellerController;
use App\Http\Controllers\SellerProductController;
use App\Http\Controllers\SellerOrderController;

class Router {
    private static $routes = [];

    public static function post($uri, $controller, $action) {
        self::$routes['POST'][$uri] = ['controller' => $controller, 'action' => $action];
    }

    public static function get($uri, $controller, $action) {
        self::$routes['GET'][$uri] = ['controller' => $controller, 'action' => $action];
    }

    public static function put($uri, $controller, $action) {
        self::$routes['PUT'][$uri] = ['controller' => $controller, 'action' => $action];
    }

    public static function delete($uri, $controller, $action) {
        self::$routes['DELETE'][$uri] = ['controller' => $controller, 'action' => $action];
    }

    public static function dispatch() {
        $method = $_SERVER['REQUEST_METHOD'];
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

        if ($method === 'POST' && isset($_POST['_method'])) {
            $method = strtoupper($_POST['_method']);
        }

        // Cek route dengan parameter (misal /api/products/5)
        foreach (self::$routes[$method] ?? [] as $routeUri => $route) {
            $pattern = preg_replace('#\{[a-zA-Z0-9_]+\}#', '([a-zA-Z0-9_-]+)', $routeUri);
            if (preg_match("#^{$pattern}$#", $uri, $matches)) {
                array_shift($matches);
                $controller = new $route['controller']();
                $action = $route['action'];
                return $controller->$action(...$matches);
            }
        }

        // Cek route tanpa parameter
        if (isset(self::$routes[$method][$uri])) {
            $route = self::$routes[$method][$uri];
            $controller = new $route['controller']();
            $action = $route['action'];
            return $controller->$action();
        }

        http_response_code(404);
        echo "404 Not Found";
        return false;
    }
}


Router::post('/api/auth/login', AuthController::class, 'login');
Router::post('/api/auth/register', AuthController::class, 'register');
Router::get('/api/auth/logout', AuthController::class, 'logout');
Router::post('/api/auth/logout', AuthController::class, 'logout');


Router::get('/api/products', ProductController::class, 'index');          
Router::get('/api/products/{id}', ProductController::class, 'show');       
Router::post('/api/products', ProductController::class, 'store');          
Router::put('/api/products/{id}', ProductController::class, 'update');     
Router::delete('/api/products/{id}', ProductController::class, 'destroy');
Router::get('/api/products/search', ProductController::class, 'search');  

Router::post('/api/cart', ProductController::class, 'addToCart');
Router::get('/api/cart', CartController::class, 'index');
Router::post('/api/cart/update', CartController::class, 'update');
Router::post('/api/cart/remove', CartController::class, 'remove');
Router::post('/api/cart/clear', CartController::class, 'clear');

Router::get('/api/orders', OrderController::class, 'index');
Router::post('/api/orders/checkout', OrderController::class, 'checkout');

Router::get('/api/seller/dashboard', SellerController::class, 'getDashboardData');

Router::get('/api/categories', SellerProductController::class, 'getCategories');
Router::get('/api/seller/products', SellerProductController::class, 'index');
Router::post('/api/seller/products', SellerProductController::class, 'store');
Router::post('/api/seller/products/{id}', SellerProductController::class, 'update'); 
Router::delete('/api/seller/products/{id}', SellerProductController::class, 'destroy');

Router::get('/api/seller/orders', SellerOrderController::class, 'index');
Router::get('/api/seller/orders/{id}', SellerOrderController::class, 'show');
Router::post('/api/seller/orders/{id}/approve', SellerOrderController::class, 'approve');
Router::post('/api/seller/orders/{id}/reject', SellerOrderController::class, 'reject');
Router::post('/api/seller/orders/{id}/ship', SellerOrderController::class, 'ship');

if (basename($_SERVER['PHP_SELF']) === 'web.php') {
    Router::dispatch();
}
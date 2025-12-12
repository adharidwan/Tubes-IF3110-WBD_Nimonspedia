<?php

use App\Http\Controllers\AuctionController;
use App\Http\Controllers\AuctionBidController;
use App\Http\Controllers\BuyerStoreController;
use App\Http\Controllers\BuyerOrderController;
use App\Http\Controllers\BuyerController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BuyerProductController;
use App\Http\Controllers\CartController;
use App\Http\Controllers\SellerController;
use App\Http\Controllers\SellerProductController;
use App\Http\Controllers\SellerOrderController;
use App\Http\Controllers\SellerExportController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SellerAuctionController;
use App\Http\Controllers\ReviewController;
use App\Http\Controllers\FeatureFlagController;
use App\Http\Middleware\AuthMiddleware;
use App\Http\Middleware\CSRFMiddleware;

class Router {
    private static $routes = [];

    public static function post($uri, $controller, $action, $middleware = []) {
        self::$routes['POST'][$uri] = ['controller' => $controller, 'action' => $action, 'middleware' => $middleware];
    }

    public static function get($uri, $controller, $action, $middleware = []) {
        self::$routes['GET'][$uri] = ['controller' => $controller, 'action' => $action, 'middleware' => $middleware];
    }

    public static function put($uri, $controller, $action, $middleware = []) {
        self::$routes['PUT'][$uri] = ['controller' => $controller, 'action' => $action, 'middleware' => $middleware];
    }

    public static function delete($uri, $controller, $action, $middleware = []) {
        self::$routes['DELETE'][$uri] = ['controller' => $controller, 'action' => $action, 'middleware' => $middleware];
    }

    public static function dispatch() {
        $method = $_SERVER['REQUEST_METHOD'];
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

        // Cek route dengan parameter (misal /api/products/5)
        foreach (self::$routes[$method] ?? [] as $routeUri => $route) {
            $pattern = preg_replace('#\{[a-zA-Z0-9_]+\}#', '([a-zA-Z0-9_-]+)', $routeUri);
            if (preg_match("#^{$pattern}$#", $uri, $matches)) {
                array_shift($matches);
                
                // Run middleware
                if (!empty($route['middleware'])) {
                    foreach ($route['middleware'] as $middleware) {
                        $middlewareInstance = new $middleware();
                        $middlewareInstance->handle();
                    }
                }
                
                $controller = new $route['controller']();
                $action = $route['action'];
                return $controller->$action(...$matches);
            }
        }

        // Cek route tanpa parameter
        if (isset(self::$routes[$method][$uri])) {
            $route = self::$routes[$method][$uri];
            
            // Run middleware
            if (!empty($route['middleware'])) {
                foreach ($route['middleware'] as $middleware) {
                    $middlewareInstance = new $middleware();
                    $middlewareInstance->handle();
                }
            }
            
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
Router::get('/api/auth/logout', AuthController::class, 'logout', [AuthMiddleware::class]);
Router::post('/api/auth/logout', AuthController::class, 'logout', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::get('/api/auth/check', AuthController::class, 'checkAuth');

Router::get('/api/products', BuyerProductController::class, 'index');
Router::get('/api/products/search', BuyerProductController::class, 'search');
Router::get('/api/products/suggestions', BuyerProductController::class, 'suggestions');
Router::get('/api/products/{id}', BuyerProductController::class, 'show');       
Router::post('/api/products', BuyerProductController::class, 'store', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV         
Router::put('/api/products/{id}', BuyerProductController::class, 'update', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV    
Router::delete('/api/products/{id}', BuyerProductController::class, 'destroy', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV  
Router::get('/api/products/{id}/reviews', ReviewController::class, 'list');
Router::get('/api/products/{id}/reviews/summary', ReviewController::class, 'summary');
Router::post('/api/reviews', ReviewController::class, 'store', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/reviews/{id}/reply', ReviewController::class, 'reply', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/reviews/{id}/hide', ReviewController::class, 'hide'); // CSRF DISABLED FOR DEV
Router::post('/api/reviews/{id}/unhide', ReviewController::class, 'unhide'); // CSRF DISABLED FOR DEV

Router::post('/api/cart', CartController::class, 'add', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::get('/api/cart', CartController::class, 'index', [AuthMiddleware::class]);
Router::post('/api/cart/update', CartController::class, 'update', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/cart/update-selection', CartController::class, 'updateSelection', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/cart/remove', CartController::class, 'remove', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/cart/clear', CartController::class, 'clear', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::get('/api/cart/count', CartController::class, 'getCount');
Router::get('/api/feature-flags/me', FeatureFlagController::class, 'current', [AuthMiddleware::class]);

Router::get('/api/orders', OrderController::class, 'index', [AuthMiddleware::class]);
Router::post('/api/orders/checkout', OrderController::class, 'checkout', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV


Router::get('/api/seller/dashboard', SellerController::class, 'getDashboardData', [AuthMiddleware::class]);

Router::get('/api/seller/products', SellerProductController::class, 'index', [AuthMiddleware::class]);
Router::post('/api/seller/products', SellerProductController::class, 'store', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/seller/products/{id}', SellerProductController::class, 'update', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::delete('/api/seller/products/{id}', SellerProductController::class, 'destroy', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV

Router::get('/api/seller/auctions', SellerAuctionController::class, 'index', [AuthMiddleware::class]);
Router::post('/api/seller/auctions', SellerAuctionController::class, 'create', [AuthMiddleware::class]);
Router::post('/api/seller/auctions/{id}/cancel', SellerAuctionController::class, 'cancel', [AuthMiddleware::class]);
Router::post('/api/seller/auctions/{id}/stop', SellerAuctionController::class, 'stop', [AuthMiddleware::class]);

Router::get('/api/seller/orders', SellerOrderController::class, 'index', [AuthMiddleware::class]);
Router::get('/api/seller/orders/{id}', SellerOrderController::class, 'show', [AuthMiddleware::class]);
Router::post('/api/seller/orders/{id}/approve', SellerOrderController::class, 'approve', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/seller/orders/{id}/reject', SellerOrderController::class, 'reject', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/seller/orders/{id}/ship', SellerOrderController::class, 'ship', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV

// Seller Export
Router::get('/api/seller/export', SellerExportController::class, 'exportPerformanceData', [AuthMiddleware::class]);

Router::get('/api/buyer/orders', BuyerOrderController::class, 'index', [AuthMiddleware::class]);
Router::get('/api/buyer/orders/{id}', BuyerOrderController::class, 'show', [AuthMiddleware::class]);
Router::post('/api/buyer/orders/checkout', BuyerOrderController::class, 'checkout', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/buyer/orders/{id}/confirm-receipt', BuyerOrderController::class, 'confirmReceipt', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV

Router::get('/api/categories', CategoryController::class, 'getAll');

Router::get('/api/profile', ProfileController::class, 'show', [AuthMiddleware::class]);
Router::post('/api/profile/update', ProfileController::class, 'update', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/profile/store/update', ProfileController::class, 'updateStore', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/profile/password', ProfileController::class, 'changePassword', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV

Router::get('/api/reviews', ReviewController::class, 'index');

Router::get('/api/buyer/balance', BuyerController::class, 'getBalance', [AuthMiddleware::class]);
Router::post('/api/buyer/topup', BuyerController::class, 'topUp', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV

Router::get('/api/buyer/stores/{id}', BuyerStoreController::class, 'show');
Router::get('/api/buyer/stores/{id}/products', BuyerStoreController::class, 'getProducts');

Router::get('/api/auctions', AuctionController::class, 'list');
Router::get('/api/auctions/{id}', AuctionController::class, 'detail');
Router::get('/api/auctions/{id}/bids', AuctionBidController::class, 'loadMore');
Router::post('/api/auctions/{id}/bid', AuctionBidController::class, 'placeBid', [AuthMiddleware::class]); // CSRF DISABLED FOR DEV
Router::post('/api/auctions/{id}/auto-order', AuctionController::class, 'createOrderAfterAuction'); // CSRF DISABLED FOR DEV

// Auth API (untuk Node.js WebSocket verification)
Router::get('/api/auth/verify-session', AuthController::class, 'verifySession');

if (basename($_SERVER['PHP_SELF']) === 'web.php') {
    Router::dispatch();
}

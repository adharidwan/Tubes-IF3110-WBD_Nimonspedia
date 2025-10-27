<?php

use App\Http\Controllers\AuthController;
use App\Http\Middleware\AuthMiddleware;

class Router {
    private static $routes = [];
    
    public static function post($uri, $controller, $action) {
        self::$routes['POST'][$uri] = ['controller' => $controller, 'action' => $action];
    }
    
    public static function get($uri, $controller, $action) {
        self::$routes['GET'][$uri] = ['controller' => $controller, 'action' => $action];
    }
    
    public static function dispatch() {
        $method = $_SERVER['REQUEST_METHOD'];
        $uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
        
        if (isset(self::$routes[$method][$uri])) {
            $route = self::$routes[$method][$uri];
            $controller = new $route['controller']();
            $action = $route['action'];
            
            return $controller->$action();
        }
        
        return false;
    }
}

// Auth Routes
Router::post('/api/auth/login', AuthController::class, 'login');
Router::post('/api/auth/register', AuthController::class, 'register');
Router::get('/api/auth/logout', AuthController::class, 'logout');
Router::post('/api/auth/logout', AuthController::class, 'logout');

if (basename($_SERVER['PHP_SELF']) === 'web.php') {
    Router::dispatch();
}

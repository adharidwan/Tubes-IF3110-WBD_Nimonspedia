<?php

/**
 * API Entry Point
 * Handle all API requests through routing
 */

require_once __DIR__ . '/../bootstrap/app.php';

use App\Http\Controllers\AuthController;

$action = $_GET['action'] ?? '';

if (in_array($action, ['login', 'register', 'logout'])) {
    $controller = new AuthController();
    
    switch ($action) {
        case 'login':
            $controller->login();
            break;
        case 'register':
            $controller->register();
            break;
        case 'logout':
            $controller->logout();
            break;
    }
} else {
    http_response_code(404);
    header('Content-Type: application/json');
    echo json_encode([
        'success' => false,
        'message' => 'Invalid action'
    ]);
}


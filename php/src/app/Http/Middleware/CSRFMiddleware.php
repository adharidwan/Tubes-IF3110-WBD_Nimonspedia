<?php

namespace App\Http\Middleware;

use App\Helpers\CSRF;

class CSRFMiddleware {
    public function handle() {
        $method = $_SERVER['REQUEST_METHOD'];
        
        if (in_array($method, ['POST', 'PUT', 'DELETE', 'PATCH'])) {
            CSRF::verifyRequest();
        }
        
        return true;
    }
}

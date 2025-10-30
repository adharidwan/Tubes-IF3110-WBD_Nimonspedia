<?php

namespace App\Http\Middleware;

use App\Helpers\Session;

class AuthMiddleware {
    public static function requireAuth() {
        Session::start();
        
        if (!Session::isLoggedIn()) {
            header('Location: /login');
            exit();
        }
    }

    public static function requireBuyer() {
        self::requireAuth();
        
        if (!Session::isBuyer()) {
            header('Location: /login');
            exit();
        }
    }

    public static function requireSeller() {
        self::requireAuth();
        
        if (!Session::isSeller()) {
            header('Location: /login');
            exit();
        }
    }

    public static function redirectIfAuthenticated() {
        Session::start();
        
        if (Session::isLoggedIn()) {
            if (Session::isBuyer()) {
                header('Location: /buyer/home');
            } else {
                header('Location: /seller/dashboard');
            }
            exit();
        }
    }

    public function handle() {
      if (!Session::isLoggedIn()) {
         http_response_code(401);
         header('Content-Type: application/json');
         echo json_encode([
              'success' => false, 
              'message' => 'Unauthorized'
          ]);
          exit();
      }
  }
}

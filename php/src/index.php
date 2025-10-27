<?php

// Bootstrap the application
require_once __DIR__ . '/bootstrap/app.php';

use App\Helpers\Session;

// Redirect to appropriate page based on authentication status
if (Session::isLoggedIn()) {
    if (Session::isBuyer()) {
        redirect('/resources/views/buyer/home.php');
    } else {
        redirect('/resources/views/seller/dashboard.php');
    }
} else {
    redirect('/resources/views/auth/login_test.php');
}

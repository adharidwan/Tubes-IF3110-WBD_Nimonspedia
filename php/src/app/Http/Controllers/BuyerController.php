<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\User;
use App\Helpers\Session;
use App\Helpers\Validation;

class BuyerController {
    private $order;
    private $user;
    private $validation;

    public function __construct() {
        $this->order = new Order();
        $this->user = new User();
        $this->validation = new Validation();
    }

    public function dashboard() {
        header('Content-Type: application/json');

        $buyerId = Session::get('user_id');
        if (!$buyerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        $orders = $this->order->getOrdersByBuyer($buyerId);
        $totalOrders = count($orders);
        $totalSpent = 0;

        foreach ($orders as $o) {
            $totalSpent += $o['total_price'];
        }

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => [
                'total_orders' => $totalOrders,
                'total_spent' => $totalSpent,
                'recent_orders' => array_slice($orders, 0, 5),
            ]
        ]);
    }

    public function orders() {
        header('Content-Type: application/json');

        $buyerId = Session::get('user_id');
        if (!$buyerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        $orders = $this->order->getOrdersByBuyer($buyerId);
        foreach ($orders as &$order) {
            $order['items'] = $this->order->getOrderItems($order['order_id']);
        }

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => $orders
        ]);
    }

    public function profile() {
        header('Content-Type: application/json');

        $buyerId = Session::get('user_id');
        if (!$buyerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        $profile = $this->user->findById($buyerId);
        if (!$profile) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Profile not found']);
            return;
        }

        unset($profile['password']); // Strip password pas ke FE

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => $profile
        ]);
    }

    public function updateProfile() {
        header('Content-Type: application/json');

        $buyerId = Session::get('user_id');
        if (!$buyerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        $name = $_POST['name'] ?? null;
        $address = $_POST['address'] ?? null;
        $phone = $_POST['phone'] ?? null;

        $this->validation->validateRequired($name, 'Name');
        $this->validation->validateRequired($address, 'Address');
        $this->validation->validateRequired($phone, 'Phone');

        if ($this->validation->hasErrors()) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => $this->validation->getFirstError(),
                'errors' => $this->validation->getErrors()
            ]);
            return;
        }

        $success = $this->user->updateProfile($buyerId, $name, $address, $phone);

        if ($success) {
            http_response_code(200);
            echo json_encode(['success' => true, 'message' => 'Profile updated successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to update profile']);
        }
    }
}

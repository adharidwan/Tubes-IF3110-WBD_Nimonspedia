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

    public function getBalance() {
        header('Content-Type: application/json');

        $buyerId = Session::get('user_id');
        if (!$buyerId) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Unauthorized'
            ]);
            return;
        }

        try {
            $user = new User();
            $data = $user->findById($buyerId);

            if (!$data) {
                http_response_code(404);
                echo json_encode([
                    'success' => false,
                    'message' => 'User not found'
                ]);
                return;
            }

            $balance = isset($data['balance']) ? (int)$data['balance'] : 0;

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'balance' => $balance
            ]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to get balance'
            ]);
        }
    }

    public function topUp() {
        header('Content-Type: application/json');

        $buyerId = Session::get('user_id');
        if (!$buyerId) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'Unauthorized'
            ]);
            return;
        }

        // Get JSON input
        $input = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($input['amount'])) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Amount is required'
            ]);
            return;
        }

        $amount = intval($input['amount']);

        // Validate amount
        if ($amount <= 0) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Amount must be greater than 0'
            ]);
            return;
        }

        if ($amount < 10000) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Minimum top-up amount is Rp 10.000'
            ]);
            return;
        }

        if ($amount > 10000000) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Maximum top-up amount is Rp 10.000.000'
            ]);
            return;
        }

        try {
            $user = new User();
            $success = $user->adjustBalance($buyerId, $amount);

            if ($success) {
                // Get updated balance
                $userData = $user->findById($buyerId);
                $newBalance = isset($userData['balance']) ? (int)$userData['balance'] : 0;

                http_response_code(200);
                echo json_encode([
                    'success' => true,
                    'message' => 'Top-up successful',
                    'balance' => $newBalance
                ]);
            } else {
                http_response_code(500);
                echo json_encode([
                    'success' => false,
                    'message' => 'Failed to process top-up'
                ]);
            }
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to process top-up: ' . $e->getMessage()
            ]);
        }
    }

}

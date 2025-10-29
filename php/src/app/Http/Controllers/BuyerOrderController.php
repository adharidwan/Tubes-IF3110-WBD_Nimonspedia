<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Cart;
use App\Helpers\Session;
use App\Helpers\Validation;

class OrderController {
    private $order;
    private $cart;
    private $validation;

    public function __construct() {
        $this->order = new Order();
        $this->cart = new Cart();
        $this->validation = new Validation();
    }

    public function index() {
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
        echo json_encode(['success' => true, 'data' => $orders]);
    }

    public function checkout() {
        header('Content-Type: application/json');

        $buyerId = Session::get('user_id');
        if (!$buyerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        $user = $this->order->getUserAddress($buyerId);
        $shippingAddress = $user['address'] ?? null;
        if (!$shippingAddress) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Shipping address not found']);
            return;
        }

        $cartItems = $this->cart->getByBuyerId($buyerId);
        if (empty($cartItems)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Cart is empty']);
            return;
        }

        $groupedByStore = [];
        foreach ($cartItems as $item) {
            $groupedByStore[$item['store_id']][] = $item;
        }

        $createdOrders = [];
        foreach ($groupedByStore as $storeId => $items) {
            $totalPrice = 0;
            foreach ($items as $i) {
                $totalPrice += $i['price'] * $i['quantity'];
            }

            $orderId = $this->order->createOrder($buyerId, $storeId, $totalPrice, $shippingAddress);
            foreach ($items as $i) {
                $this->order->addItem($orderId, $i['product_id'], $i['quantity'], $i['price']);
            }

            $createdOrders[] = [
                'order_id' => $orderId,
                'store_id' => $storeId,
                'total_price' => $totalPrice
            ];
        }

        $this->cart->clear($buyerId);

        http_response_code(201);
        echo json_encode([
            'success' => true,
            'message' => 'Orders created successfully',
            'orders' => $createdOrders
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Helpers\Session;
use App\Helpers\Validation;
use Exception;

class CartController {
    private $cart;
    private $validation;

    public function __construct() {
        $this->cart = new Cart();
        $this->validation = new Validation();
    }

    public function index() {
        header('Content-Type: application/json');
        try {
            $buyerId = Session::get('user_id');
            if (!$buyerId) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Unauthorized']);
                return;
            }

            $items = $this->cart->getByBuyerId($buyerId);
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $items]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to fetch cart']);
        }
    }

    public function update() {
        header('Content-Type: application/json');
        try {
            $buyerId = Session::get('user_id');
            if (!$buyerId) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Unauthorized']);
                return;
            }

            $productId = $_POST['product_id'] ?? null;
            $quantity = (int)($_POST['quantity'] ?? 1);

            $this->validation->validateRequired($productId, 'Product ID');
            $this->validation->validateRequired($quantity, 'Quantity');

            if ($this->validation->hasErrors()) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => $this->validation->getFirstError(),
                    'errors' => $this->validation->getErrors()
                ]);
                return;
            }

            $this->cart->updateQuantity($buyerId, $productId, $quantity);
            http_response_code(200);
            echo json_encode(['success' => true, 'message' => 'Cart updated']);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to update cart']);
        }
    }

    public function remove() {
        header('Content-Type: application/json');
        try {
            $buyerId = Session::get('user_id');
            if (!$buyerId) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Unauthorized']);
                return;
            }

            $productId = $_POST['product_id'] ?? null;
            $this->validation->validateRequired($productId, 'Product ID');

            if ($this->validation->hasErrors()) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => $this->validation->getFirstError(),
                    'errors' => $this->validation->getErrors()
                ]);
                return;
            }

            $this->cart->remove($buyerId, $productId);
            http_response_code(200);
            echo json_encode(['success' => true, 'message' => 'Item removed']);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to remove item']);
        }
    }

    public function clear() {
        header('Content-Type: application/json');
        try {
            $buyerId = Session::get('user_id');
            if (!$buyerId) {
                http_response_code(401);
                echo json_encode(['success' => false, 'message' => 'Unauthorized']);
                return;
            }

            $this->cart->clear($buyerId);
            http_response_code(200);
            echo json_encode(['success' => true, 'message' => 'Cart cleared']);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to clear cart']);
        }
    }
}

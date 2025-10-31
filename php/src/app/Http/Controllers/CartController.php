<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Helpers\Session;
use App\Helpers\Validation;

class CartController {
    private $cart;
    private $validation;

    public function __construct() {
        $this->cart = new Cart();
        $this->validation = new Validation();
    }

    private function requireBuyer() {
        $buyerId = Session::get('user_id');
        if (!$buyerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            exit();
        }
        return $buyerId;
    }

    private function getJsonInput() {
        $input = json_decode(file_get_contents('php://input'), true);
        return $input ?? [];
    }

    public function index() {
        header('Content-Type: application/json');
        $buyerId = $this->requireBuyer();
        
        try {
            $items = $this->cart->getByBuyerId($buyerId);
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $items]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to load cart',
                'error' => $e->getMessage()
            ]);
        }
    }

    public function add() {
        header('Content-Type: application/json');
        $buyerId = $this->requireBuyer();
        
        $input = $this->getJsonInput();
        $productId = $input['product_id'] ?? null;
        $quantity = (int)($input['quantity'] ?? 1);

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

        $stockCheck = $this->cart->checkStock($productId, $quantity);
        if (!$stockCheck['success']) {
            http_response_code(400);
            echo json_encode($stockCheck);
            return;
        }

        $this->cart->add($buyerId, $productId, $quantity);
        http_response_code(201);
        echo json_encode(['success' => true, 'message' => 'Item added to cart']);
    }

    public function update() {
        header('Content-Type: application/json');
        $buyerId = $this->requireBuyer();
        
        $input = $this->getJsonInput();
        $productId = $input['product_id'] ?? null;
        $quantity = (int)($input['quantity'] ?? 1);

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

        $stockCheck = $this->cart->checkStock($productId, $quantity);
        if (!$stockCheck['success']) {
            http_response_code(400);
            echo json_encode($stockCheck);
            return;
        }

        $this->cart->updateQuantity($buyerId, $productId, $quantity);
        http_response_code(200);
        echo json_encode(['success' => true, 'message' => 'Cart updated']);
    }

    public function remove() {
        header('Content-Type: application/json');
        $buyerId = $this->requireBuyer();
        
        $input = $this->getJsonInput();
        $productId = $input['product_id'] ?? null;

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
    }

    public function clear() {
        header('Content-Type: application/json');
        $buyerId = $this->requireBuyer();
        $this->cart->clear($buyerId);
        http_response_code(200);
        echo json_encode(['success' => true, 'message' => 'Cart cleared']);
    }

    public function getCount() {
        header('Content-Type: application/json');
        
        $userId = Session::get('user_id');
        
        if (!$userId) {
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'count' => 0
            ]);
            return;
        }
        
        try {
            $items = $this->cart->getByBuyerId($userId);
            $totalCount = 0;
            
            foreach ($items as $item) {
                $totalCount += $item['quantity'];
            }
            
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'count' => $totalCount
            ]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to get cart count'
            ]);
        }
    }
    
    public function updateSelection() {
        header('Content-Type: application/json');
        $buyerId = $this->requireBuyer();
        
        $input = $this->getJsonInput();
        $productId = $input['product_id'] ?? null;
        $isSelected = isset($input['is_selected']) ? (bool)$input['is_selected'] : true;

        if (!$productId) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Product ID is required'
            ]);
            return;
        }

        try {
            $this->cart->updateSelection($buyerId, $productId, $isSelected);
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'message' => 'Selection updated'
            ]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to update selection'
            ]);
        }
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Cart;
use App\Helpers\Session;
use App\Helpers\Validation;
use Exception;

class BuyerProductController {
    private $db;
    private $validation;

    public function __construct() {
        $database = new \Database();
        $this->db = $database->getConnection();
        $this->validation = new Validation();
    }

    public function index() {
        header('Content-Type: application/json');
        try {
            $product = new Product();
            $products = $product->getAll();

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $products
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch products'
            ]);
        }
    }

    public function show($id) {
        header('Content-Type: application/json');
        try {
            $product = new Product();
            $result = $product->findById($id);

            if (!$result) {
                http_response_code(404);
                echo json_encode([
                    'success' => false,
                    'message' => 'Product not found'
                ]);
                return;
            }

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $result
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch product detail'
            ]);
        }
    }

    public function search() {
        header('Content-Type: application/json');
        try {
            $keyword = $_GET['q'] ?? '';
            $product = new Product();
            $results = $product->search($keyword);

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'query' => $keyword,
                'data' => $results
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Search failed'
            ]);
        }
    }

    public function addToCart() {
        header('Content-Type: application/json');
        try {
            $buyerId = Session::get('user_id');
            if (!$buyerId) {
                http_response_code(401);
                echo json_encode([
                    'success' => false,
                    'message' => 'Unauthorized'
                ]);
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

            $cart = new Cart();
            $cart->add($buyerId, $productId, $quantity);

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'message' => 'Product added to cart'
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to add to cart'
            ]);
        }
    }
}


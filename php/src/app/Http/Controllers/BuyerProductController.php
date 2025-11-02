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
            $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
            $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 12;
            
            if (!in_array($limit, [4, 8, 12, 16, 20])) {
                $limit = 12;
            }
            
            $offset = ($page - 1) * $limit;
            
            $search = isset($_GET['search']) ? trim($_GET['search']) : '';
            
            $category_ids = [];
            // Check array first, then string
            if (isset($_GET['category_id']) && is_array($_GET['category_id'])) {
                $category_ids = array_map('intval', array_filter($_GET['category_id']));
            } elseif (isset($_GET['category_id']) && $_GET['category_id'] !== '') {
                $category_ids = [intval($_GET['category_id'])];
            }
            
            $min_price = isset($_GET['min_price']) && $_GET['min_price'] !== '' ? max(0, intval($_GET['min_price'])) : null;
            $max_price = isset($_GET['max_price']) && $_GET['max_price'] !== '' ? max(0, intval($_GET['max_price'])) : null;
            
            // Validasi: jika min_price > max_price, swap
            if ($min_price !== null && $max_price !== null && $min_price > $max_price) {
                $temp = $min_price;
                $min_price = $max_price;
                $max_price = $temp;
            }
            
            $product = new Product();
            
            $totalCount = $product->getCount($search, $category_ids, $min_price, $max_price);
            $totalPages = ceil($totalCount / $limit);
            
            $products = $product->getPaginated($page, $limit, $search, $category_ids, $min_price, $max_price);

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $products,
                'pagination' => [
                    'current_page' => $page,
                    'per_page' => $limit,
                    'total' => $totalCount,
                    'total_pages' => $totalPages,
                    'has_prev' => $page > 1,
                    'has_next' => $page < $totalPages
                ]
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch products',
                'error' => $e->getMessage()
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
                'data' => $results,
                'count' => count($results),
                'powered_by' => 'Elasticsearch'
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Search failed',
                'error' => $e->getMessage()
            ]);
        }
    }

    /**
     * Get autocomplete suggestions
     */
    public function suggestions() {
        header('Content-Type: application/json');
        try {
            $input = $_GET['q'] ?? '';
            
            if (strlen($input) < 2) {
                http_response_code(200);
                echo json_encode([
                    'success' => true,
                    'suggestions' => []
                ]);
                return;
            }
            
            $searchService = new \App\Services\ProductSearchService();
            $suggestions = $searchService->suggest($input, 10);

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'suggestions' => $suggestions
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to get suggestions'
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


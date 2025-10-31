<?php

namespace App\Http\Controllers;

use App\Models\Store;
use App\Models\Product;

class BuyerStoreController {
    private $store;
    private $product;

    public function __construct() {
        $this->store = new Store();
        $this->product = new Product();
    }

    public function show($storeId) {
        header('Content-Type: application/json');

        try {
            if (!$this->store->getById($storeId)) {
                http_response_code(404);
                echo json_encode([
                    'success' => false,
                    'message' => 'Store not found'
                ]);
                return;
            }

            $storeData = [
                'store_id' => $this->store->store_id,
                'store_name' => $this->store->store_name,
                'store_description' => $this->store->store_description,
                'store_logo_path' => $this->store->store_logo_path,
                'created_at' => $this->store->created_at
            ];

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $storeData
            ]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch store'
            ]);
        }
    }

    public function getProducts($storeId) {
        header('Content-Type: application/json');

        try {
            $search = $_GET['search'] ?? '';
            $minPrice = isset($_GET['min_price']) && $_GET['min_price'] !== '' ? (int)$_GET['min_price'] : null;
            $maxPrice = isset($_GET['max_price']) && $_GET['max_price'] !== '' ? (int)$_GET['max_price'] : null;

            $categoryIds = null;
            if (isset($_GET['category_id'])) {
                if (is_array($_GET['category_id'])) {
                    $categoryIds = array_map('intval', array_filter($_GET['category_id']));
                } else {
                    $categoryIds = [intval($_GET['category_id'])];
                }
            }

            $products = $this->product->getByStoreId($storeId, $search, $categoryIds, $minPrice, $maxPrice);

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $products
            ]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch products'
            ]);
        }
    }
}
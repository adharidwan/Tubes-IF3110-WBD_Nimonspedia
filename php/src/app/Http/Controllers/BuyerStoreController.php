<?php

namespace App\Http\Controllers;

use App\Models\Store;
use App\Models\Product;
use App\Services\ProductSearchService;

class BuyerStoreController {
    private $store;
    private $product;
    private $searchService;

    public function __construct() {
        $this->store = new Store();
        $this->product = new Product();
        $this->searchService = new ProductSearchService();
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

            // Use Elasticsearch for search if search query is provided
            if (!empty($search)) {
                $filters = [
                    'store_id' => (int)$storeId,
                    'size' => 1000 // Get all matching results for client-side pagination
                ];
                
                if ($categoryIds) {
                    $filters['category_ids'] = $categoryIds;
                }
                
                if ($minPrice !== null) {
                    $filters['min_price'] = $minPrice;
                }
                
                if ($maxPrice !== null) {
                    $filters['max_price'] = $maxPrice;
                }
                
                $searchResults = $this->searchService->search($search, $filters);
                
                // Extract products array from search results
                $products = $searchResults['products'] ?? [];
                
                // Transform Elasticsearch results to match database format
                $formattedProducts = array_map(function($product) {
                    return [
                        'product_id' => $product['product_id'],
                        'product_name' => $product['product_name'],
                        'price' => $product['price'],
                        'stock' => $product['stock'],
                        'main_image_path' => $product['main_image_path'],
                        'category_name' => isset($product['categories']) && is_array($product['categories']) 
                            ? implode(', ', $product['categories']) 
                            : ''
                    ];
                }, $products);
                
                http_response_code(200);
                echo json_encode([
                    'success' => true,
                    'data' => $formattedProducts
                ]);
                return;
            }

            // Fall back to regular database query if no search term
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
                'message' => 'Failed to fetch products',
                'error' => $e->getMessage()
            ]);
        }
    }
}
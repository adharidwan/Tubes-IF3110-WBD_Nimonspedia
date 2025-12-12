<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Cart;
use App\Helpers\Session;
use App\Helpers\Validation;
use Exception;
use Redis;

class BuyerProductController {
    private $validation;
    private $redis;
    private $cacheEnabled = true;
    private $conn;
    private $featureKeys = ['checkout_enabled', 'chat_enabled', 'auction_enabled'];

    public function __construct() {

        // Validation
        $this->validation = new Validation();
        $database = new \Database();
        $this->conn = $database->getConnection();

        try {
            error_log("Attempting Redis connection");

            $this->redis = new Redis();
            $this->redis->connect(
                getenv('REDIS_HOST') ?: 'redis',
                getenv('REDIS_PORT') ?: 6379,
                2.0
            );

            $redisPassword = getenv('REDIS_PASSWORD');
            if (!empty($redisPassword)) {
                $this->redis->auth($redisPassword);
            }

            $this->redis->ping();
            error_log("Redis connected successfully");

        } catch (\Throwable $e) {
            error_log("Redis connection failed: " . $e->getMessage());
            $this->cacheEnabled = false;
            $this->redis = null;
        }
    }

    private function getCached($key) {
        if (!$this->cacheEnabled || !$this->redis) return null;

        try {
            $result = $this->redis->get($key);

            if ($result === false) {
                error_log("CACHE MISS for key: $key");
                return null;
            }

            error_log("CACHE HIT for key: $key");
            return $result;

        } catch (Exception $e) {
            return null;
        }
    }

    private function setCache($key, $value, $ttl = 60) {
        if (!$this->cacheEnabled || !$this->redis) return false;

        try {
            $this->redis->setex($key, $ttl, $value);
            return true;

        } catch (Exception $e) {
            return false;
        }
    }

    /**
     * Ambil flag efektif (user + global) untuk satu fitur.
     */
    private function getEffectiveFeatureFlag($userId, $featureName) {
        if (!in_array($featureName, $this->featureKeys, true)) {
            throw new \InvalidArgumentException("Unknown feature flag: {$featureName}");
        }

        // Global flag (user_id IS NULL)
        $stmtGlobal = $this->conn->prepare("
            SELECT is_enabled, reason
            FROM user_feature_access
            WHERE user_id IS NULL AND feature_name = :feature
            ORDER BY updated_at DESC
            LIMIT 1
        ");
        $stmtGlobal->execute([':feature' => $featureName]);
        $globalRow = $stmtGlobal->fetch();

        // User specific flag
        $stmtUser = $this->conn->prepare("
            SELECT is_enabled, reason
            FROM user_feature_access
            WHERE user_id = :user_id AND feature_name = :feature
            ORDER BY updated_at DESC
            LIMIT 1
        ");
        $stmtUser->execute([
            ':user_id' => $userId,
            ':feature' => $featureName
        ]);
        $userRow = $stmtUser->fetch();

        // Global flag is the highest priority - if disabled, feature is disabled regardless of user flag
        $globalEnabled = (is_array($globalRow) && array_key_exists('is_enabled', $globalRow)) ? (bool) $globalRow['is_enabled'] : true;
        
        // If global flag is disabled, feature is disabled (highest priority)
        if (!$globalEnabled) {
            return [
                'is_enabled' => false,
                'reason' => is_array($globalRow) ? ($globalRow['reason'] ?? null) : null,
                'source' => 'global'
            ];
        }
        
        // Only check user flag if global flag is enabled
        $userEnabled = (is_array($userRow) && array_key_exists('is_enabled', $userRow)) ? (bool) $userRow['is_enabled'] : true;
        
        // If user flag is disabled, feature is disabled
        if (!$userEnabled) {
            return [
                'is_enabled' => false,
                'reason' => is_array($userRow) ? ($userRow['reason'] ?? null) : null,
                'source' => 'user'
            ];
        }
        
        // Both global and user flags are enabled
        return [
            'is_enabled' => true,
            'reason' => null,
            'source' => 'default'
        ];
    }

    /**
     * Pastikan fitur aktif; jika tidak, hentikan request dengan 403.
     */
    private function enforceFeatureFlag($userId, $featureName, $friendlyName) {
        try {
            $flag = $this->getEffectiveFeatureFlag($userId, $featureName);
        } catch (\Exception $e) {
            error_log("Feature flag check error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to validate feature flag']);
            return false;
        }

        if (!$flag['is_enabled']) {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'message' => "{$friendlyName} sedang dinonaktifkan",
                'reason' => $flag['reason'],
                'source' => $flag['source']
            ]);
            return false;
        }

        return true;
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
            if (isset($_GET['category_id']) && is_array($_GET['category_id'])) {
                $category_ids = array_map('intval', array_filter($_GET['category_id']));
            } elseif (isset($_GET['category_id']) && $_GET['category_id'] !== '') {
                $category_ids = [intval($_GET['category_id'])];
            }
            
            $min_price = isset($_GET['min_price']) && $_GET['min_price'] !== '' ? max(0, intval($_GET['min_price'])) : null;
            $max_price = isset($_GET['max_price']) && $_GET['max_price'] !== '' ? max(0, intval($_GET['max_price'])) : null;
            
            // Validasi: jika min_price > max_price, swap
            if ($min_price !== null && $max_price !== null && $min_price > $max_price) {
                [$min_price, $max_price] = [$max_price, $min_price];
            }

            $cacheKey = "products:index:" . md5(json_encode([
                'page' => $page,
                'limit' => $limit,
                'search' => $search,
                'category_ids' => $category_ids,
                'min_price' => $min_price,
                'max_price' => $max_price
            ]));

            if ($cached = $this->getCached($cacheKey)) {
                http_response_code(200);
                echo $cached;
                return;
            }
            
            $product = new Product();
            
            $totalCount = $product->getCount($search, $category_ids, $min_price, $max_price);
            $totalPages = ceil($totalCount / $limit);
            
            $products = $product->getPaginated($page, $limit, $search, $category_ids, $min_price, $max_price);

            $response = json_encode([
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

            $this->setCache($cacheKey, $response, 60);

            http_response_code(200);
            echo $response;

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
            $cacheKey = "products:detail:$id";

            if ($cached = $this->getCached($cacheKey)) {
                http_response_code(200);
                echo $cached;
                return;
            }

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

            $response = json_encode(['success' => true, 'data' => $result]);
            $this->setCache($cacheKey, $response, 60);

            http_response_code(200);
            echo $response;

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
            $keyword = trim($_GET['q'] ?? '');
            $cacheKey = "products:search:" . md5($keyword);

            if ($cached = $this->getCached($cacheKey)) {
                http_response_code(200);
                echo $cached;
                return;
            }

            $product = new Product();
            $results = $product->search($keyword);

            $response = json_encode([
                'success' => true,
                'query' => $keyword,
                'data' => $results,
                'count' => count($results),
                'powered_by' => 'Elasticsearch'
            ]);

            $this->setCache($cacheKey, $response, 60);

            http_response_code(200);
            echo $response;

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Search failed',
                'error' => $e->getMessage()
            ]);
        }
    }

    public function suggestions() {
        header('Content-Type: application/json');
        try {
            $input = trim($_GET['q'] ?? '');

            if (strlen($input) < 2) {
                echo json_encode(['success' => true, 'suggestions' => []]);
                return;
            }

            $cacheKey = "products:suggest:" . md5($input);

            if ($cached = $this->getCached($cacheKey)) {
                echo $cached;
                return;
            }

            $searchService = new \App\Services\ProductSearchService();
            $suggestions = $searchService->suggest($input, 10);

            $response = json_encode(['success' => true, 'suggestions' => $suggestions]);

            $this->setCache($cacheKey, $response, 60);

            http_response_code(200);
            echo $response;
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

            if (!$this->enforceFeatureFlag($buyerId, 'checkout_enabled', 'Checkout')) {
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

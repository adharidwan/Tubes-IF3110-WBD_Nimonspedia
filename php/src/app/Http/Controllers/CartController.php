<?php

namespace App\Http\Controllers;

use App\Models\Cart;
use App\Helpers\Session;
use App\Helpers\Validation;

class CartController {
    private $cart;
    private $validation;
    private $conn;
    private $featureKeys = ['checkout_enabled', 'chat_enabled', 'auction_enabled'];

    public function __construct() {
        $this->cart = new Cart();
        $this->validation = new Validation();
        $database = new \Database();
        $this->conn = $database->getConnection();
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
        $buyerId = $this->requireBuyer();
        
        // Block if checkout feature flag is off
        if (!$this->enforceFeatureFlag($buyerId, 'checkout_enabled', 'Checkout')) {
            return;
        }
        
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
        if (!$this->enforceFeatureFlag($buyerId, 'checkout_enabled', 'Checkout')) {
            return;
        }
        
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

        $stockCheck = $this->cart->checkStock($productId, $quantity, $buyerId);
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
        if (!$this->enforceFeatureFlag($buyerId, 'checkout_enabled', 'Checkout')) {
            return;
        }
        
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
        if (!$this->enforceFeatureFlag($buyerId, 'checkout_enabled', 'Checkout')) {
            return;
        }
        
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
        if (!$this->enforceFeatureFlag($buyerId, 'checkout_enabled', 'Checkout')) {
            return;
        }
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
        
        // Check feature flag - if disabled, return 0 count to hide badge
        try {
            $flag = $this->getEffectiveFeatureFlag($userId, 'checkout_enabled');
            if (!$flag['is_enabled']) {
                http_response_code(200);
                echo json_encode([
                    'success' => true,
                    'count' => 0
                ]);
                return;
            }
        } catch (\Exception $e) {
            // If feature flag check fails, default to allowing (for backward compatibility)
            error_log("Feature flag check error in getCount: " . $e->getMessage());
        }
        
        try {
            $items = $this->cart->getByBuyerId($userId);
            $uniqueCount = count($items);
            
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'count' => $uniqueCount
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
        if (!$this->enforceFeatureFlag($buyerId, 'checkout_enabled', 'Checkout')) {
            return;
        }
        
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

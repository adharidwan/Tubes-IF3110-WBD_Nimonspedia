<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Cart;
use App\Models\User;
use App\Models\Store;
use App\Models\Product;
use App\Models\Review;
use App\Helpers\Session;
use App\Helpers\Validation;
use App\Helpers\RateLimiter;
use App\Helpers\PushNotifier;

class BuyerOrderController {
    private $order;
    private $cart;
    private $user;
    private $store;
    private $product;
    private $review;
    private $validation;
    private $conn;
    private $featureKeys = ['checkout_enabled', 'chat_enabled', 'auction_enabled'];

    public function __construct() {
        $this->order = new Order();
        $this->cart = new Cart();
        $this->user = new User();
        $this->store = new Store();
        $this->product = new Product();
        $this->review = new Review();
        $this->validation = new Validation();
        $database = new \Database();
        $this->conn = $database->getConnection();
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

    private function requireBuyer() {
        $userId = Session::get('user_id');
        $role = Session::get('role');
        
        if (!$userId || $role !== 'BUYER') {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'message' => 'Access denied. Buyer only.'
            ]);
            exit();
        }
        
        return $userId;
    }

    public function index() {
        header('Content-Type: application/json');
        
        $buyerId = $this->requireBuyer();

        try {
            $orders = $this->order->getOrdersByBuyer($buyerId);
            
            foreach ($orders as &$order) {
                $order['items'] = $this->order->getOrderItems($order['order_id']);
            }

            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $orders]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch orders'
            ]);
        }
    }

    public function show($orderId) {
        header('Content-Type: application/json');
        
        $buyerId = $this->requireBuyer();

        try {
            $order = $this->order->getOrderByIdForBuyer($orderId);
            
            if (!$order) {
                http_response_code(404);
                echo json_encode([
                    'success' => false,
                    'message' => 'Order not found'
                ]);
                return;
            }

            if ($order['buyer_id'] != $buyerId) {
                http_response_code(403);
                echo json_encode([
                    'success' => false,
                    'message' => 'Access denied'
                ]);
                return;
            }

            $order['items'] = $this->order->getOrderItemsWithDetails($orderId);
            
            // Attach review status for each item
            if (!empty($order['items']) && $order['status'] === 'received') {
                $productIds = array_column($order['items'], 'product_id');
                $reviewStatus = $this->review->getReviewStatusForItems($buyerId, $orderId, $productIds);
                
                foreach ($order['items'] as &$item) {
                    $item['has_review'] = $reviewStatus[$item['product_id']] ?? false;
                }
            }

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $order
            ]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch order'
            ]);
        }
    }

    public function checkout() {
        header('Content-Type: application/json');
        
        $buyerId = $this->requireBuyer();

        // Block if checkout feature flag is off (global or user)
        if (!$this->enforceFeatureFlag($buyerId, 'checkout_enabled', 'Checkout')) {
            return;
        }

        // Rate limiting: 10 checkout attempts per minute per user
        $rateLimitKey = 'checkout_' . $buyerId;
        
        if (!RateLimiter::isAllowed($rateLimitKey, 10, 60)) {
            $retryAfter = RateLimiter::getRetryAfter($rateLimitKey, 60);
            http_response_code(429);
            echo json_encode([
                'success' => false,
                'message' => "Terlalu banyak percobaan checkout. Coba lagi dalam {$retryAfter} detik.",
                'retry_after' => $retryAfter
            ]);
            return;
        }

        try {
            $this->conn->beginTransaction();

            $userData = $this->user->findById($buyerId);
            
            if (!$userData) {
                $this->conn->rollBack();
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'User not found']);
                return;
            }

            $shippingAddress = $userData['address'] ?? null;
            
            if (!$shippingAddress) {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Shipping address not found']);
                return;
            }

            $cartItems = $this->cart->getSelectedItems($buyerId);
            
            if (empty($cartItems)) {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'No items selected for checkout']);
                return;
            }

            $stockErrors = [];
            foreach ($cartItems as $item) {
                $productData = $this->product->findById($item['product_id']);
                
                if (!$productData) {
                    $stockErrors[] = [
                        'product_name' => $item['product_name'] ?? 'Unknown',
                        'message' => 'Produk tidak ditemukan'
                    ];
                    continue;
                }
                
                if ($productData['stock'] < $item['quantity']) {
                    $stockErrors[] = [
                        'product_name' => $productData['product_name'],
                        'requested' => $item['quantity'],
                        'available' => $productData['stock'],
                        'message' => "Stock tidak cukup. Tersedia: {$productData['stock']}, Diminta: {$item['quantity']}"
                    ];
                }
            }
            
            // If any stock issues, reject checkout immediately
            if (!empty($stockErrors)) {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => 'Beberapa produk stock-nya tidak mencukupi',
                    'stock_errors' => $stockErrors
                ]);
                return;
            }

            $groupedByStore = [];
            $grandTotal = 0;
            
            foreach ($cartItems as $item) {
                $groupedByStore[$item['store_id']][] = $item;
            }

            foreach ($groupedByStore as $storeId => $items) {
                $storeTotal = 0;
                foreach ($items as $i) {
                    $storeTotal += $i['price'] * $i['quantity'];
                }
                $grandTotal += $storeTotal;
            }

            $adminFee = (int)ceil($grandTotal * 0.01);
            $totalPayment = $grandTotal + $adminFee;

            if ($userData['balance'] < $totalPayment) {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => 'Insufficient balance',
                    'required' => $totalPayment,
                    'current_balance' => (int)$userData['balance']
                ]);
                return;
            }

            $this->user->adjustBalance($buyerId, -$totalPayment);

            $createdOrders = [];
            
            foreach ($groupedByStore as $storeId => $items) {
                $storeTotal = 0;
                foreach ($items as $i) {
                    $storeTotal += $i['price'] * $i['quantity'];
                }

                $orderId = $this->order->createOrder($buyerId, $storeId, $storeTotal, $shippingAddress);
                
                foreach ($items as $i) {
                    $this->order->addItem($orderId, $i['product_id'], $i['quantity'], $i['price']);
                    
                    $stockReduced = $this->product->reduceStock($i['product_id'], $i['quantity']);
                    
                    if (!$stockReduced) {
                        throw new \Exception("Failed to reduce stock for product {$i['product_name']}. Stock mungkin sudah habis.");
                    }
                }

                $createdOrders[] = [
                    'order_id' => $orderId,
                    'store_id' => $storeId,
                    'total_price' => $storeTotal
                ];
            }

            $this->cart->clearSelected($buyerId);

            $this->conn->commit();

            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => 'Orders created successfully',
                'orders' => $createdOrders,
                'total_payment' => $totalPayment,
                'admin_fee' => $adminFee
            ]);

        } catch (\Exception $e) {
            $this->conn->rollBack();
            error_log("Checkout error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to process checkout'
            ]);
        }
    }

    public function confirmReceipt($orderId) {
        header('Content-Type: application/json');
        
        $buyerId = $this->requireBuyer();

        try {
            $this->conn->beginTransaction();

            $order = $this->order->getOrderByIdForBuyer($orderId);
            
            if (!$order) {
                $this->conn->rollBack();
                http_response_code(404);
                echo json_encode([
                    'success' => false,
                    'message' => 'Order not found'
                ]);
                return;
            }

            if ($order['buyer_id'] != $buyerId) {
                $this->conn->rollBack();
                http_response_code(403);
                echo json_encode([
                    'success' => false,
                    'message' => 'Access denied'
                ]);
                return;
            }

            if ($order['status'] !== 'on_delivery') {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => 'Order tidak dapat dikonfirmasi. Status order: ' . $order['status']
                ]);
                return;
            }

            $updated = $this->order->updateOrderStatus($orderId, $order['store_id'], 'received', 'received_at');

            if (!$updated) {
                throw new \Exception('Failed to update order status');
            }

            $storeModel = new \App\Models\Store();
            $balanceUpdated = $storeModel->adjustBalance($order['store_id'], $order['total_price']);

            if (!$balanceUpdated) {
                throw new \Exception('Failed to update store balance');
            }

            $this->conn->commit();

            // Push notification to seller/store owner
            $storeInfo = $storeModel->getStoreById($order['store_id']);
            if ($storeInfo && isset($storeInfo['user_id'])) {
                PushNotifier::send(
                    $storeInfo['user_id'],
                    [
                        'title' => "Pesanan #{$orderId} diterima",
                        'body' => 'Buyer telah mengonfirmasi pesanan, saldo toko ditambahkan.',
                        'url' => '/seller/orders',
                        'tag' => "order-{$orderId}-received",
                        'data' => [
                            'type' => 'order',
                            'status' => 'received',
                            'order_id' => (int) $orderId
                        ]
                    ],
                    'order'
                );
            }

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'message' => 'Terima kasih! Pesanan telah dikonfirmasi diterima.'
            ]);

        } catch (\Exception $e) {
            $this->conn->rollBack();
            error_log("Confirm receipt error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to confirm receipt'
            ]);
        }
    }
}
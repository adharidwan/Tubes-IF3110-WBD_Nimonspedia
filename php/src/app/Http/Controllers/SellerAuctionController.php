<?php

namespace App\Http\Controllers;

use App\Models\Auction;
use App\Models\AuctionBid;
use App\Helpers\Session;
use App\Models\Order;

class SellerAuctionController {
    private $auction;
    private $bid;
    private $order;
    private $conn;
    private $featureKeys = ['checkout_enabled', 'chat_enabled', 'auction_enabled'];

    public function __construct() {
        $this->auction = new Auction();
        $this->bid = new AuctionBid();
        $this->order = new Order();
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    private function requireSeller() {
        $userId = Session::get('user_id');
        $role = Session::get('role');
        if (!$userId || $role !== 'SELLER') {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Hanya seller yang dapat mengakses fitur ini']);
            return false;
        }
        return $userId;
    }

    private function getEffectiveFeatureFlag($userId, $featureName) {
        if (!in_array($featureName, $this->featureKeys, true)) {
            throw new \InvalidArgumentException("Unknown feature flag: {$featureName}");
        }

        $stmtGlobal = $this->conn->prepare("
            SELECT is_enabled, reason
            FROM user_feature_access
            WHERE user_id IS NULL AND feature_name = :feature
            ORDER BY updated_at DESC
            LIMIT 1
        ");
        $stmtGlobal->execute([':feature' => $featureName]);
        $globalRow = $stmtGlobal->fetch();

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

    private function normalizeAuctionDates($auction) {
        if (!is_array($auction)) {
            return $auction;
        }
        $tz = new \DateTimeZone(date_default_timezone_get());

        foreach (['start_time', 'end_time', 'created_at'] as $field) {
            if (!empty($auction[$field])) {
                try {
                    $dt = new \DateTime($auction[$field], $tz);
                    $auction[$field] = $dt->format(\DateTime::ATOM);
                } catch (\Exception $e) {
                    // Keep original value if conversion fails
                }
            }
        }

        return $auction;
    }

    public function index() {
        header('Content-Type: application/json');

        $sellerId = $this->requireSeller();
        if (!$sellerId) return;
        if (!$this->enforceFeatureFlag($sellerId, 'auction_enabled', 'Auction')) {
            return;
        }

        try {
            $data = $this->auction->getSellerAuctions($sellerId);
            $data = array_map(fn ($a) => $this->normalizeAuctionDates($a), $data);
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $data
            ]);
        } catch (\Exception $e) {
            error_log("Seller auctions list error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Gagal memuat daftar lelang']);
        }
    }

    public function create() {
        header('Content-Type: application/json');

        $sellerId = $this->requireSeller();
        if (!$sellerId) return;
        if (!$this->enforceFeatureFlag($sellerId, 'auction_enabled', 'Auction')) {
            return;
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $productId = intval($input['product_id'] ?? 0);
        $quantity = intval($input['quantity'] ?? 0);
        $startingPrice = intval($input['starting_price'] ?? 0);
        $minIncrement = intval($input['min_increment'] ?? 0);
        $startTimeStr = $input['start_time'] ?? null;  
        $tzOffset = intval($input['timezone_offset_minutes'] ?? 0);

        if ($productId <= 0 || $quantity <= 0 || $startingPrice <= 0 || $minIncrement <= 0 || !$startTimeStr) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Input tidak lengkap atau tidak valid']);
            return;
        }

        try {
            // Handle timezone offset
            $offsetMinutes = -1 * $tzOffset;
            $offsetHours = intdiv($offsetMinutes, 60);
            $offsetRemainder = abs($offsetMinutes - ($offsetHours * 60));
            $offsetString = sprintf('%+03d:%02d', $offsetHours, $offsetRemainder);

            $clientTz = new \DateTimeZone($offsetString);
            $startTime = \DateTime::createFromFormat('Y-m-d\TH:i', $startTimeStr, $clientTz)
                ?: new \DateTime($startTimeStr, $clientTz);

            // Convert to server timezone
            $startTime->setTimezone(new \DateTimeZone(date_default_timezone_get()));

            $now = new \DateTime('now', new \DateTimeZone(date_default_timezone_get()));

            if ($startTime <= $now) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Start time harus di masa depan']);
                return;
            }

        } catch (\Exception $e) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Format start time tidak valid']);
            return;
        }

        if ($this->auction->hasActiveAuctionBySeller($sellerId)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Anda hanya dapat memiliki 1 lelang aktif']);
            return;
        }

        try {
            $auctionId = $this->auction->createSellerAuction(
                $sellerId,
                $productId,
                $quantity,
                $startingPrice,
                $minIncrement,
                $startTime
            );

            $auction = $this->auction->getById($auctionId);
            $auction = $this->normalizeAuctionDates($auction);

            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => 'Auction berhasil dibuat',
                'data' => $auction
            ]);

        } catch (\InvalidArgumentException $e) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        } catch (\Exception $e) {
            error_log("Create auction error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Gagal membuat auction']);
        }
    }



    public function cancel($auction_id) {
        header('Content-Type: application/json');

        $sellerId = $this->requireSeller();
        if (!$sellerId) return;
        if (!$this->enforceFeatureFlag($sellerId, 'auction_enabled', 'Auction')) {
            return;
        }

        $auction = $this->auction->getById($auction_id);
        if (!$auction) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Auction not found']);
            return;
        }

        if (!$this->auction->belongsToSeller($auction_id, $sellerId)) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Anda tidak memiliki akses ke auction ini']);
            return;
        }

        if (!in_array($auction['status'], ['scheduled', 'active'], true)) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Auction tidak dapat dibatalkan (status tidak valid)'
            ]);
            return;
        }

        $bidCount = $this->bid->countBids($auction_id);
        if ($bidCount > 0) {
            http_response_code(400);
            echo json_encode([
                'success' => false,
                'message' => 'Cannot cancel auction with existing bids'
            ]);
            return;
        }

        $this->auction->setStatus($auction_id, 'cancelled');

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Auction cancelled successfully'
        ]);
    }


    public function stop($auction_id) {
        header('Content-Type: application/json');

        $sellerId = $this->requireSeller();
        if (!$sellerId) return;
        if (!$this->enforceFeatureFlag($sellerId, 'auction_enabled', 'Auction')) {
            return;
        }

        $auction = $this->auction->getById($auction_id);
        if (!$auction) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Auction not found']);
            return;
        }

        if (!$this->auction->belongsToSeller($auction_id, $sellerId)) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Anda tidak memiliki akses ke auction ini']);
            return;
        }

        if ($auction['status'] !== 'active') {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Auction tidak aktif']);
            return;
        }

        $this->auction->forceEnd($auction_id);

        // Auto create order if there is a winner
        $latest = $this->auction->getById($auction_id);
        if ($latest && !empty($latest['winner_id'])) {
            try {
                $this->order->createOrderForAuction($latest);
            } catch (\Exception $e) {
                error_log("Failed to auto-create order after stop: " . $e->getMessage());
            }
        }

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Auction stopped successfully'
        ]);
    }
}


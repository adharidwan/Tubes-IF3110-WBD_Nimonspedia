<?php
namespace App\Http\Controllers;
use App\Models\Auction;
use App\Models\AuctionBid;
use App\Helpers\Session;
use App\Models\Order;

class AuctionController {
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
    
    public function list() {
        header('Content-Type: application/json');
        $userId = Session::get('user_id', null);
        if (!$this->enforceFeatureFlag($userId, 'auction_enabled', 'Auction')) {
            return;
        }
      
        $status = $_GET['status'] ?? null;
        $search = $_GET['search'] ?? null;
        $page  = intval($_GET['page'] ?? 1);
        $limit = intval($_GET['limit'] ?? 12);
        
        if ($limit <= 0) $limit = 12;
        if ($page < 1) $page = 1;
        
        $offset = ($page - 1) * $limit;
        
        // Get total count
        $total = $this->auction->getCount($status, $search);
        
        // Get paginated data
        $data = $this->auction->getAll($status, $search, $offset, $limit);
        
        // Calculate total pages
        $totalPages = (int) ceil($total / $limit);
        
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => $data,
            'total' => $total,
            'page' => $page,
            'pageSize' => $limit,
            'totalPages' => $totalPages
        ]);
    }
    
    public function detail($auction_id) {
        header('Content-Type: application/json');

        $userId = Session::get('user_id', null);
        if (!$this->enforceFeatureFlag($userId, 'auction_enabled', 'Auction')) {
            return;
        }

        $auction = $this->auction->getById($auction_id);

        if (!$auction) {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'message' => 'Auction not found'
            ]);
            return;
        }

        $topBid = $this->bid->getTopBid($auction_id);
        $recentBids = $this->bid->getRecentBids($auction_id, 10);
        $effectiveCurrent = max(
            intval($auction['current_price'] ?? 0),
            intval($auction['starting_price'] ?? 0),
            intval($topBid['bid_amount'] ?? 0)
        );

        $auction['current_price'] = $effectiveCurrent;
        $auction['bidder_count'] = $this->bid->countBids($auction_id);
        $auction['winner_name'] = $auction['winner_name'] ?? null;
        $auction['is_winner'] = ($userId && $userId == ($auction['winner_id'] ?? null));

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => [
                'auction' => $auction,
                'bids' => $recentBids
            ]
        ]);
    }

    public function createOrderAfterAuction($auction_id) {
        header("Content-Type: application/json");

        try {
            error_log("[AuctionController] Auto-order request for auction_id: " . $auction_id);
            
            $auction = $this->auction->getById($auction_id);

            if (!$auction) {
                error_log("[AuctionController] Auction not found: " . $auction_id);
                http_response_code(404);
                echo json_encode(["success" => false, "message" => "Auction not found"]);
                return;
            }

            if ($auction['status'] !== 'ended') {
                error_log("[AuctionController] Auction not ended. Status: " . ($auction['status'] ?? 'unknown'));
                http_response_code(400);
                echo json_encode(["success" => false, "message" => "Auction not ended"]);
                return;
            }

            if (!$auction['winner_id']) {
                error_log("[AuctionController] No winner for auction: " . $auction_id);
                http_response_code(400);
                echo json_encode(["success" => false, "message" => "No winner"]);
                return;
            }

            error_log("[AuctionController] Creating order for auction: " . $auction_id . ", winner: " . $auction['winner_id']);
            $orderId = $this->order->createOrderForAuction($auction);

            error_log("[AuctionController] Order created successfully. Order ID: " . $orderId . " for auction: " . $auction_id);
            http_response_code(200);
            echo json_encode([
                "success" => true,
                "order_id" => $orderId
            ]);
        } catch (\Exception $e) {
            error_log("[AuctionController] Auto order error for auction " . $auction_id . ": " . $e->getMessage());
            error_log("[AuctionController] Stack trace: " . $e->getTraceAsString());
            http_response_code(500);
            echo json_encode([
                "success" => false,
                "message" => "Failed to auto-create order",
                "reason" => $e->getMessage()
            ]);
        }
    }

}

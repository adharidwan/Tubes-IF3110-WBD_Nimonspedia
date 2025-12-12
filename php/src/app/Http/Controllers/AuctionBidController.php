<?php

namespace App\Http\Controllers;

use App\Models\Auction;
use App\Models\AuctionBid;
use App\Helpers\Session;

class AuctionBidController {
    private $bid;
    private $conn;
    private $featureKeys = ['checkout_enabled', 'chat_enabled', 'auction_enabled'];
    private $auction;

    public function __construct() {
        $this->bid = new AuctionBid();
        $database = new \Database();
        $this->conn = $database->getConnection();
        $this->auction = new Auction();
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

    public function loadMore($auction_id) {
        header('Content-Type: application/json');

        try {
            $userId = Session::get('user_id', null);
            if (!$this->enforceFeatureFlag($userId, 'auction_enabled', 'Auction')) {
                return;
            }

            $auctionIdInt = intval($auction_id);
            if ($auctionIdInt <= 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Invalid auction id']);
                return;
            }

            $limit  = intval($_GET['limit'] ?? 10);
            $offset = intval($_GET['offset'] ?? 0);

            if ($limit <= 0) $limit = 10;
            if ($offset < 0) $offset = 0;

            $bids = $this->bid->getPaginatedBids($auctionIdInt, $limit, $offset);

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $bids
            ]);
        } catch (\Exception $e) {
            error_log("GET /api/auctions/{$auction_id}/bids error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to load bids']);
        }
    }

    public function placeBid($auction_id) {
        header('Content-Type: application/json');

        $userId = Session::get('user_id');
        $role = Session::get('role');

        if (!$userId || $role !== 'BUYER') {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Only buyers can bid']);
            return;
        }

        if (!$this->enforceFeatureFlag($userId, 'auction_enabled', 'Auction')) {
            return;
        }

        $input = json_decode(file_get_contents('php://input'), true) ?? [];
        $amount = isset($input['amount']) ? intval($input['amount']) : 0;

        if ($amount <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Invalid bid amount']);
            return;
        }

        try {
            $this->conn->beginTransaction();

            // Lock auction row
            $stmtAuction = $this->conn->prepare("
                SELECT *
                FROM auctions
                WHERE auction_id = :id
                FOR UPDATE
            ");
            $stmtAuction->execute([':id' => $auction_id]);
            $auction = $stmtAuction->fetch(\PDO::FETCH_ASSOC);
            if (!$auction) {
                $this->conn->rollBack();
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Auction not found']);
                return;
            }

            if ($auction['status'] !== 'active') {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Auction is not active']);
                return;
            }

            $now = new \DateTime('now');
            if ($auction['end_time'] && $now > new \DateTime($auction['end_time'])) {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Auction already ended']);
                return;
            }

            $currentPrice = intval($auction['current_price'] ?? $auction['starting_price']);
            $minIncrement = intval($auction['min_increment'] ?? 0);
            $minBid = $currentPrice + $minIncrement;

            if ($amount < $minBid) {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => "Minimum bid is Rp {$minBid}"]);
                return;
            }

            // Lock user balance
            $stmtBalance = $this->conn->prepare("
                SELECT balance
                FROM users
                WHERE user_id = :user_id
                FOR UPDATE
            ");
            $stmtBalance->execute([':user_id' => $userId]);
            $userRow = $stmtBalance->fetch(\PDO::FETCH_ASSOC);

            $prevTop = $this->bid->getTopBid($auction_id);
            $previousAmountFromUser = ($prevTop && isset($prevTop['bidder_id']) && intval($prevTop['bidder_id']) === $userId)
                ? intval($prevTop['bid_amount'])
                : 0;
            $netCharge = $amount - $previousAmountFromUser;

            if ($netCharge <= 0) {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Bid baru harus lebih besar dari bid sebelumnya']);
                return;
            }

            $availableBalance = intval($userRow['balance'] ?? 0);
            if (!$userRow || $availableBalance < $netCharge) {
                $this->conn->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Insufficient balance']);
                return;
            }

            $stmtDeduct = $this->conn->prepare("
                UPDATE users
                SET balance = balance - :amount
                WHERE user_id = :user_id
            ");
            $stmtDeduct->execute([
                ':amount' => $netCharge,
                ':user_id' => $userId
            ]);

            if ($prevTop && isset($prevTop['bidder_id']) && intval($prevTop['bidder_id']) !== $userId) {
                $stmtRefund = $this->conn->prepare("
                    UPDATE users
                    SET balance = balance + :amount
                    WHERE user_id = :user_id
                ");
                $stmtRefund->execute([
                    ':amount' => intval($prevTop['bid_amount']),
                    ':user_id' => intval($prevTop['bidder_id'])
                ]);
            }

            $newBid = $this->bid->addBid($auction_id, $userId, $amount);
            $this->auction->updateCurrentPrice($auction_id, $amount, $userId);

            $this->conn->commit();

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'message' => 'Bid placed',
                'data' => $newBid
            ]);
        } catch (\Exception $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            if ($e instanceof \PDOException) {
                $sqlState = $e->getCode();
                if ($sqlState === '55P03') { 
                    http_response_code(503);
                    echo json_encode(['success' => false, 'message' => 'Auction sedang sibuk, coba lagi.']);
                    return;
                }
                if ($sqlState === '57014') { 
                    http_response_code(503);
                    echo json_encode(['success' => false, 'message' => 'Proses bid timeout, coba lagi.']);
                    return;
                }
            }

            error_log("Place bid error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to place bid']);
        }
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Auction;
use App\Models\AuctionBid;
use App\Helpers\Session;

class SellerAuctionController {
    private $auction;
    private $bid;
    private $conn;
    private $featureKeys = ['checkout_enabled', 'chat_enabled', 'auction_enabled'];

    public function __construct() {
        $this->auction = new Auction();
        $this->bid = new AuctionBid();
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    private function getEffectiveFeatureFlag($userId, $featureName) {
        if (!in_array($featureName, $this->featureKeys, true)) {
            throw new \InvalidArgumentException("Unknown feature flag: {$featureName}");
        }

        $stmtGlobal = $this->conn->prepare("
            SELECT is_enabled, reason
            FROM user_feature_access
            WHERE user_id IS NULL AND feature_name = :feature
            LIMIT 1
        ");
        $stmtGlobal->execute([':feature' => $featureName]);
        $globalRow = $stmtGlobal->fetch();

        $stmtUser = $this->conn->prepare("
            SELECT is_enabled, reason
            FROM user_feature_access
            WHERE user_id = :user_id AND feature_name = :feature
            LIMIT 1
        ");
        $stmtUser->execute([
            ':user_id' => $userId,
            ':feature' => $featureName
        ]);
        $userRow = $stmtUser->fetch();

        $globalEnabled = (is_array($globalRow) && array_key_exists('is_enabled', $globalRow)) ? (bool) $globalRow['is_enabled'] : true;
        $userEnabled = (is_array($userRow) && array_key_exists('is_enabled', $userRow)) ? (bool) $userRow['is_enabled'] : true;

        $isEnabled = (bool) ($globalEnabled && $userEnabled);
        $reason = null;
        $source = 'default';

        if (!$isEnabled) {
            if (!$globalEnabled) {
                $reason = is_array($globalRow) ? ($globalRow['reason'] ?? null) : null;
                $source = 'global';
            } else {
                $reason = is_array($userRow) ? ($userRow['reason'] ?? null) : null;
                $source = 'user';
            }
        }

        return [
            'is_enabled' => $isEnabled,
            'reason' => $reason,
            'source' => $source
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

    public function cancel($auction_id) {
        header('Content-Type: application/json');

        $sellerId = Session::get('user_id');
        if (!$sellerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }
        if (!$this->enforceFeatureFlag($sellerId, 'auction_enabled', 'Auction')) {
            return;
        }

        $auction = $this->auction->getById($auction_id);
        if (!$auction) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Auction not found']);
            return;
        }

        $bidCount = $this->bid->countBids($auction_id);
        if ($bidCount > 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Cannot cancel auction with existing bids']);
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

        $sellerId = Session::get('user_id');
        if (!$sellerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }
        if (!$this->enforceFeatureFlag($sellerId, 'auction_enabled', 'Auction')) {
            return;
        }

        $auction = $this->auction->getById($auction_id);
        if (!$auction) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Auction not found']);
            return;
        }

        $this->auction->forceEnd($auction_id);

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Auction stopped successfully'
        ]);
    }
}


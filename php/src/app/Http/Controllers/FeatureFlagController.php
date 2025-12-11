<?php

namespace App\Http\Controllers;

use App\Helpers\Session;

class FeatureFlagController {
    private $conn;
    private $featureKeys = ['checkout_enabled', 'chat_enabled', 'auction_enabled'];

    public function __construct() {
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
            LIMIT 1
        ");
        $stmtGlobal->execute([':feature' => $featureName]);
        $globalRow = $stmtGlobal->fetch();

        // User specific flag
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

    /**
     * Ambil semua flag efektif untuk user yang sedang login.
     */
    public function current() {
        header('Content-Type: application/json');

        $userId = Session::get('user_id', null);
        if (!$userId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        try {
            $flags = [];
            foreach ($this->featureKeys as $key) {
                $flags[$key] = $this->getEffectiveFeatureFlag($userId, $key);
            }

            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $flags]);
        } catch (\Exception $e) {
            error_log("FeatureFlagController error: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Failed to fetch feature flags']);
        }
    }
}


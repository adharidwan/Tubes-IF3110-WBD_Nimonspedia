<?php

namespace App\Models;

class Review {
    private $conn;
    private $table = 'reviews';

    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    public function getSummary($productId) {
        $summaryStmt = $this->conn->prepare("
            SELECT 
                COUNT(*) AS total,
                COALESCE(AVG(rating), 0) AS average
            FROM {$this->table}
            WHERE product_id = :pid AND is_hidden = FALSE
        ");
        $summaryStmt->execute([':pid' => $productId]);
        $summary = $summaryStmt->fetch(\PDO::FETCH_ASSOC) ?: ['total' => 0, 'average' => 0];

        $breakdownStmt = $this->conn->prepare("
            SELECT rating, COUNT(*) AS count
            FROM {$this->table}
            WHERE product_id = :pid AND is_hidden = FALSE
            GROUP BY rating
        ");
        $breakdownStmt->execute([':pid' => $productId]);
        $breakdownRows = $breakdownStmt->fetchAll(\PDO::FETCH_ASSOC);

        $breakdown = [
            5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0,
        ];
        foreach ($breakdownRows as $row) {
            $rate = (int)$row['rating'];
            if (isset($breakdown[$rate])) {
                $breakdown[$rate] = (int)$row['count'];
            }
        }

        return [
            'total' => (int)$summary['total'],
            'average' => round((float)$summary['average'], 2),
            'breakdown' => $breakdown,
        ];
    }

    public function getReviews($productId, $page = 1, $limit = 5, $includeHidden = false) {
        $offset = ($page - 1) * $limit;

        $query = "
            SELECT r.*, u.name AS buyer_name, s.store_name
            FROM {$this->table} r
            JOIN users u ON r.buyer_id = u.user_id
            JOIN stores s ON r.store_id = s.store_id
            WHERE r.product_id = :pid
        ";
        if (!$includeHidden) {
            $query .= " AND r.is_hidden = FALSE";
        }
        $query .= " ORDER BY r.created_at DESC LIMIT :limit OFFSET :offset";

        $stmt = $this->conn->prepare($query);
        $stmt->bindValue(':pid', (int)$productId, \PDO::PARAM_INT);
        $stmt->bindValue(':limit', (int)$limit, \PDO::PARAM_INT);
        $stmt->bindValue(':offset', (int)$offset, \PDO::PARAM_INT);
        $stmt->execute();
        $rows = $stmt->fetchAll(\PDO::FETCH_ASSOC);

        return array_map(function ($row) {
            $row['rating'] = (int)$row['rating'];
            $row['is_hidden'] = (bool)$row['is_hidden'];
            $row['photos'] = $this->decodePhotos($row['photos']);
            return $row;
        }, $rows);
    }

    public function getAllReviews($filters = []) {
        $page = isset($filters['page']) ? max(1, (int)$filters['page']) : 1;
        $limit = isset($filters['limit']) ? max(1, min(50, (int)$filters['limit'])) : 10;
        $offset = ($page - 1) * $limit;

        $query = "
            SELECT r.*, p.product_name, s.store_name, u.name AS buyer_name
            FROM {$this->table} r
            JOIN products p ON r.product_id = p.product_id
            JOIN stores s ON r.store_id = s.store_id
            JOIN users u ON r.buyer_id = u.user_id
            WHERE 1=1
        ";

        $params = [];

        if (!empty($filters['store_id'])) {
            $query .= " AND r.store_id = :store_id";
            $params[':store_id'] = $filters['store_id'];
        }

        // Public access: only show visible
        $includeHidden = !empty($filters['include_hidden']);
        if (!$includeHidden) {
            $query .= " AND r.is_hidden = FALSE";
        }

        // Admin might filter by product_id or buyer_id etc.
        if (!empty($filters['search'])) {
            $query .= " AND (p.product_name ILIKE :search OR r.content ILIKE :search)";
            $params[':search'] = "%{$filters['search']}%";
        }

        $query .= " ORDER BY r.created_at DESC LIMIT :limit OFFSET :offset";
        $params[':limit'] = $limit;
        $params[':offset'] = $offset;

        $stmt = $this->conn->prepare($query);
        foreach ($params as $key => $val) {
            $stmt->bindValue($key, $val, is_int($val) ? \PDO::PARAM_INT : \PDO::PARAM_STR);
        }
        $stmt->execute();
        $rows = $stmt->fetchAll(\PDO::FETCH_ASSOC);

        return array_map(function ($row) {
            $row['rating'] = (int)$row['rating'];
            $row['is_hidden'] = (bool)$row['is_hidden'];
            $row['photos'] = $this->decodePhotos($row['photos']);
            return $row;
        }, $rows);
    }

    public function countAllReviews($filters = []) {
        $query = "
            SELECT COUNT(*)
            FROM {$this->table} r
            JOIN products p ON r.product_id = p.product_id
            WHERE 1=1
        ";
        $params = [];

        if (!empty($filters['store_id'])) {
            $query .= " AND r.store_id = :store_id";
            $params[':store_id'] = $filters['store_id'];
        }

        $includeHidden = !empty($filters['include_hidden']);
        if (!$includeHidden) {
            $query .= " AND r.is_hidden = FALSE";
        }

        if (!empty($filters['search'])) {
            $query .= " AND (p.product_name ILIKE :search OR r.content ILIKE :search)";
            $params[':search'] = "%{$filters['search']}%";
        }

        $stmt = $this->conn->prepare($query);
        $stmt->execute($params);
        return (int)$stmt->fetchColumn();
    }


    public function createReview(array $data) {
        $stmt = $this->conn->prepare("
            INSERT INTO {$this->table}
                (product_id, store_id, order_id, buyer_id, rating, content, photos)
            VALUES
                (:product_id, :store_id, :order_id, :buyer_id, :rating, :content, :photos)
            RETURNING review_id, created_at
        ");

        $stmt->execute([
            ':product_id' => (int)$data['product_id'],
            ':store_id' => (int)$data['store_id'],
            ':order_id' => (int)$data['order_id'],
            ':buyer_id' => (int)$data['buyer_id'],
            ':rating' => (int)$data['rating'],
            ':content' => $data['content'],
            ':photos' => json_encode($data['photos'] ?? []),
        ]);

        $row = $stmt->fetch(\PDO::FETCH_ASSOC);
        return $row ? (int)$row['review_id'] : null;
    }

    public function hasReview($buyerId, $productId, $orderId) {
        $stmt = $this->conn->prepare("
            SELECT review_id FROM {$this->table}
            WHERE buyer_id = :buyer_id AND product_id = :pid AND order_id = :oid
            LIMIT 1
        ");
        $stmt->execute([
            ':buyer_id' => $buyerId,
            ':pid' => $productId,
            ':oid' => $orderId,
        ]);
        return (bool)$stmt->fetchColumn();
    }

    /**
     * Check review status for multiple order items at once
     * Returns array of [product_id => has_review] mapping
     */
    public function getReviewStatusForItems($buyerId, $orderId, array $productIds) {
        if (empty($productIds)) {
            return [];
        }

        $placeholders = implode(',', array_fill(0, count($productIds), '?'));
        $stmt = $this->conn->prepare("
            SELECT product_id, review_id
            FROM {$this->table}
            WHERE buyer_id = ? AND order_id = ? AND product_id IN ($placeholders)
        ");
        
        $params = array_merge([$buyerId, $orderId], $productIds);
        $stmt->execute($params);
        
        $results = $stmt->fetchAll(\PDO::FETCH_ASSOC);
        $statusMap = [];
        
        foreach ($productIds as $pid) {
            $statusMap[$pid] = false;
        }
        
        foreach ($results as $row) {
            $statusMap[(int)$row['product_id']] = !empty($row['review_id']);
        }
        
        return $statusMap;
    }

    public function findEligibleOrder($buyerId, $productId) {
        $stmt = $this->conn->prepare("
            SELECT oi.order_id, o.status, o.store_id, o.received_at
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.order_id
            WHERE oi.product_id = :pid
                AND o.buyer_id = :buyer_id
                AND o.status = 'received'
            ORDER BY o.received_at DESC NULLS LAST, o.created_at DESC
            LIMIT 1
        ");
        $stmt->execute([
            ':pid' => $productId,
            ':buyer_id' => $buyerId,
        ]);
        return $stmt->fetch(\PDO::FETCH_ASSOC) ?: null;
    }

    public function findById($reviewId) {
        $stmt = $this->conn->prepare("SELECT * FROM {$this->table} WHERE review_id = :rid LIMIT 1");
        $stmt->execute([':rid' => $reviewId]);
        $row = $stmt->fetch(\PDO::FETCH_ASSOC);
        if (!$row) return null;
        $row['photos'] = $this->decodePhotos($row['photos']);
        return $row;
    }

    public function findOrderForBuyerProduct($buyerId, $productId, $orderId) {
        $stmt = $this->conn->prepare("
            SELECT oi.order_id, o.status, o.store_id
            FROM order_items oi
            JOIN orders o ON oi.order_id = o.order_id
            WHERE oi.product_id = :pid
              AND o.order_id = :oid
              AND o.buyer_id = :buyer_id
              AND o.status = 'received'
            LIMIT 1
        ");
        $stmt->execute([
            ':pid' => $productId,
            ':oid' => $orderId,
            ':buyer_id' => $buyerId,
        ]);
        return $stmt->fetch(\PDO::FETCH_ASSOC) ?: null;
    }

    public function sellerReply($reviewId, $storeId, $reply) {
        $stmt = $this->conn->prepare("
            UPDATE {$this->table}
            SET seller_reply = :reply, seller_reply_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
            WHERE review_id = :rid AND store_id = :store_id
        ");
        return $stmt->execute([
            ':reply' => $reply,
            ':rid' => $reviewId,
            ':store_id' => $storeId,
        ]);
    }

    public function adminReply($reviewId, $reply) {
        $stmt = $this->conn->prepare("
            UPDATE {$this->table}
            SET admin_reply = :reply, admin_reply_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
            WHERE review_id = :rid
        ");
        return $stmt->execute([
            ':reply' => $reply,
            ':rid' => $reviewId,
        ]);
    }

    public function hide($reviewId, $adminId, $reason = null) {
        $stmt = $this->conn->prepare("
            UPDATE {$this->table}
            SET is_hidden = TRUE, hidden_by = :admin_id, hidden_reason = :reason, updated_at = CURRENT_TIMESTAMP
            WHERE review_id = :rid
        ");
        return $stmt->execute([
            ':admin_id' => $adminId,
            ':reason' => $reason,
            ':rid' => $reviewId,
        ]);
    }

    public function unhide($reviewId, $adminId = null) {
        $stmt = $this->conn->prepare("
            UPDATE {$this->table}
            SET is_hidden = FALSE, hidden_by = :admin_id, hidden_reason = NULL, updated_at = CURRENT_TIMESTAMP
            WHERE review_id = :rid
        ");
        return $stmt->execute([
            ':admin_id' => $adminId,
            ':rid' => $reviewId,
        ]);
    }

    private function decodePhotos($photos) {
        if (is_array($photos)) return $photos;
        if (!$photos) return [];
        $decoded = json_decode($photos, true);
        return is_array($decoded) ? $decoded : [];
    }
}



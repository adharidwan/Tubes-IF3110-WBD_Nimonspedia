<?php

namespace App\Models;

use App\Config\Database;

class AuctionBid {
    private $conn;
    private $table = 'auction_bids';

    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    public function getRecentBids($auction_id, $limit = 10) {
        $stmt = $this->conn->prepare("
            SELECT b.*, u.name AS bidder_name
            FROM auction_bids b
            JOIN users u ON u.user_id = b.bidder_id
            WHERE auction_id = ?
            ORDER BY bid_time DESC
            LIMIT ?
        ");
        $stmt->execute([$auction_id, $limit]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function getPaginatedBids($auction_id, $limit = 10, $offset = 0) {
        $stmt = $this->conn->prepare("
            SELECT b.*, u.name AS bidder_name
            FROM auction_bids b
            JOIN users u ON u.user_id = b.bidder_id
            WHERE auction_id = ?
            ORDER BY bid_time DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->bindValue(1, $auction_id, \PDO::PARAM_INT);
        $stmt->bindValue(2, $limit, \PDO::PARAM_INT);
        $stmt->bindValue(3, $offset, \PDO::PARAM_INT);

        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function countBids($auction_id) {
        $stmt = $this->conn->prepare("
            SELECT COUNT(*) AS total
            FROM auction_bids
            WHERE auction_id = ?
        ");
        $stmt->execute([$auction_id]);
        $row = $stmt->fetch(\PDO::FETCH_ASSOC);
        return intval($row['total'] ?? 0);
    }

    public function addBid($auction_id, $bidder_id, $bid_amount) {
        $stmt = $this->conn->prepare("
            INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, bid_time)
            VALUES (:auction_id, :bidder_id, :bid_amount, NOW())
            RETURNING bid_id, auction_id, bidder_id, bid_amount, bid_time
        ");
        $stmt->execute([
            ':auction_id' => $auction_id,
            ':bidder_id' => $bidder_id,
            ':bid_amount' => $bid_amount
        ]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }

    public function getTopBid($auction_id) {
        $stmt = $this->conn->prepare("
            SELECT bid_amount, bidder_id
            FROM auction_bids
            WHERE auction_id = :auction_id
            ORDER BY bid_amount DESC, bid_time DESC
            LIMIT 1
        ");
        $stmt->execute([':auction_id' => $auction_id]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }
}


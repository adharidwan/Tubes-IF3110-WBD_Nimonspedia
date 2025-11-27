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
}


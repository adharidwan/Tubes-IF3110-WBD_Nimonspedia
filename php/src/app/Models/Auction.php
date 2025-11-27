<?php

namespace App\Models;

use App\Config\Database;

class Auction {
    private $conn;
    private $table = 'auction';

    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    public function getAll($status = null, $search = null, $offset = 0, $limit = 10) {
        $query = "SELECT a.*, p.name AS product_name, p.image AS product_image,
                         (SELECT COUNT(*) FROM auction_bids WHERE auction_id = a.auction_id) AS bidder_count
                  FROM auctions a
                  JOIN products p ON p.product_id = a.product_id
                  WHERE 1=1";

        if ($status) $query .= " AND a.status = :status";
        if ($search) $query .= " AND p.name LIKE :search";

        $query .= " ORDER BY a.start_time ASC LIMIT :offset, :limit";

        $stmt = $this->conn->prepare($query);

        if ($status) $stmt->bindValue(":status", $status);
        if ($search) $stmt->bindValue(":search", "%$search%");
        $stmt->bindValue(":offset", $offset, \PDO::PARAM_INT);
        $stmt->bindValue(":limit", $limit, \PDO::PARAM_INT);

        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function getById($auction_id) {
        $stmt = $this->conn->prepare("
            SELECT a.*, p.name AS product_name, p.description, p.image
            FROM auctions a
            JOIN products p ON p.product_id = a.product_id
            WHERE a.auction_id = ?
        ");
        $stmt->execute([$auction_id]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }
}


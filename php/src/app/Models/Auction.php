<?php
namespace App\Models;
use App\Config\Database;

class Auction {
    private $conn;
    private $table = 'auctions';
    
    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }
    
    public function getCount($status = null, $search = null) {
        $query = "SELECT COUNT(*) as total
                  FROM auctions a
                  JOIN products p ON p.product_id = a.product_id
                  WHERE 1=1";
        
        if ($status) $query .= " AND a.status = :status";
        if ($search) $query .= " AND p.product_name ILIKE :search";
        
        $stmt = $this->conn->prepare($query);
        if ($status) $stmt->bindValue(":status", $status);
        if ($search) $stmt->bindValue(":search", "%$search%");
        $stmt->execute();
        
        return (int) $stmt->fetch(\PDO::FETCH_ASSOC)['total'];
    }
    
    public function getAll($status = null, $search = null, $offset = 0, $limit = 10) {
        $query = "SELECT a.*, p.product_name AS product_name, p.main_image_path AS product_image,
                         (SELECT COUNT(*) FROM auction_bids WHERE auction_id = a.auction_id) AS bidder_count
                  FROM auctions a
                  JOIN products p ON p.product_id = a.product_id
                  WHERE 1=1";
        
        if ($status) $query .= " AND a.status = :status";
        if ($search) $query .= " AND p.product_name ILIKE :search";
        $query .= " ORDER BY a.start_time ASC LIMIT :limit OFFSET :offset";
        
        $stmt = $this->conn->prepare($query);
        if ($status) $stmt->bindValue(":status", $status);
        if ($search) $stmt->bindValue(":search", "%$search%");
        $stmt->bindValue(":limit", $limit, \PDO::PARAM_INT);
        $stmt->bindValue(":offset", $offset, \PDO::PARAM_INT);
        $stmt->execute();
        
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
    
    public function getById($auction_id) {
        $stmt = $this->conn->prepare("
            SELECT a.*, 
                   p.product_name AS product_name, 
                   p.description AS product_description,
                   p.main_image_path AS product_image
            FROM auctions a
            JOIN products p ON p.product_id = a.product_id
            WHERE a.auction_id = ?
        ");
        $stmt->execute([$auction_id]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }
    
    public function setStatus($auction_id, $status) {
        $stmt = $this->conn->prepare("
            UPDATE auctions 
            SET status = :status
            WHERE auction_id = :id
        ");
        $stmt->execute([
            ":status" => $status,
            ":id" => $auction_id
        ]);
    }
    
    public function forceEnd($auction_id) {
        $stmt = $this->conn->prepare("
            UPDATE auctions
            SET status = 'ended', end_time = NOW()
            WHERE auction_id = ?
        ");
        $stmt->execute([$auction_id]);
    }

    public function updateCurrentPrice($auction_id, $amount, $winner_id) {
        $stmt = $this->conn->prepare("
            UPDATE auctions
            SET current_price = :amount, winner_id = :winner_id
            WHERE auction_id = :auction_id
        ");
        $stmt->execute([
            ':amount' => $amount,
            ':winner_id' => $winner_id,
            ':auction_id' => $auction_id
        ]);
    }
}

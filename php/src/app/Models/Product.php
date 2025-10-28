<?php

namespace App\Models;

use PDO;
use PDOException;
use Exception;

class Product
{
    private $conn;
    private $table = 'products';

    public $product_id;
    public $store_id;
    public $product_name;
    public $description;
    public $price;
    public $stock;
    public $created_at;
    public $updated_at;
    public $deleted_at;

    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    public function getAll() {
        $query = "SELECT * FROM {$this->table} WHERE deleted_at IS NULL ORDER BY created_at DESC";
        $stmt = $this->conn->prepare($query);
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function findById($id) {
        $query = "SELECT * FROM {$this->table} WHERE product_id = :id AND deleted_at IS NULL LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public function search($keyword) {
        $query = "SELECT * FROM {$this->table} WHERE product_name ILIKE :keyword AND deleted_at IS NULL ORDER BY created_at DESC";
        $stmt = $this->conn->prepare($query);
        $like = "%{$keyword}%";
        $stmt->bindParam(':keyword', $like);
        $stmt->execute();
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function reduceStock($productId, $qty) {
        $query = "UPDATE {$this->table} SET stock = stock - :qty WHERE product_id = :id AND stock >= :qty";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':qty', $qty);
        $stmt->bindParam(':id', $productId);
        return $stmt->execute();
    }
}


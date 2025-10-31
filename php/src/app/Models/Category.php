<?php

namespace App\Models;

use \PDO;
use Exception;

class Category {
    private $conn;
    private $table = 'categories';

    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    //ambil smua kategori
    public function getAll() {
        try {
            $query = "SELECT category_id, name as category_name FROM " . $this->table . " ORDER BY name ASC";
            $stmt = $this->conn->prepare($query);
            $stmt->execute();
            return $stmt->fetchAll(\PDO::FETCH_ASSOC);
        } catch (Exception $e) {
            error_log("Category getAll error: " . $e->getMessage());
            return [];
        }
    }
}

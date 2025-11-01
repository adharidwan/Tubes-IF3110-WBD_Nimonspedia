<?php

namespace App\Models;

use \PDO;
use \PDOException;
use Exception;

class Store {
    private $conn;
    private $table = 'stores';

    public $store_id;
    public $user_id;
    public $store_name;
    public $store_description;
    public $store_logo_path;
    public $balance;
    public $created_at;
    public $updated_at;

    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    public function storeNameExists() {
        $query = "SELECT store_id FROM " . $this->table . " 
                  WHERE LOWER(TRIM(store_name)) = LOWER(TRIM(:store_name)) 
                  LIMIT 1";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_name', $this->store_name);
        $stmt->execute();

        return $stmt->rowCount() > 0;
    }

    public function storeNameExistsExcept($excludeStoreId) {
        $query = "SELECT store_id FROM " . $this->table . " 
                  WHERE LOWER(TRIM(store_name)) = LOWER(TRIM(:store_name)) 
                  AND store_id != :exclude_id
                  LIMIT 1";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_name', $this->store_name);
        $stmt->bindParam(':exclude_id', $excludeStoreId);
        $stmt->execute();

        return $stmt->rowCount() > 0;
    }

    public function create() {
        $query = "INSERT INTO " . $this->table . " 
                  (user_id, store_name, store_description, store_logo_path, balance) 
                  VALUES (:user_id, :store_name, :store_description, :store_logo_path, :balance) 
                  RETURNING store_id";

        try {
            $stmt = $this->conn->prepare($query);

            $stmt->bindParam(':user_id', $this->user_id);
            $stmt->bindParam(':store_name', $this->store_name);
            $stmt->bindParam(':store_description', $this->store_description);
            $stmt->bindParam(':store_logo_path', $this->store_logo_path);
            $stmt->bindParam(':balance', $this->balance);

            if ($stmt->execute()) {
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                $this->store_id = $result['store_id'];
                return true;
            }

            return false;
        } catch (PDOException $e) {
            error_log("Store create error: " . $e->getMessage());
            throw new Exception("Failed to create store");
        }
    }

    public function update() {
        $query = "UPDATE " . $this->table . " 
                  SET store_name = :store_name, 
                      store_description = :store_description, 
                      store_logo_path = :store_logo_path,
                      updated_at = CURRENT_TIMESTAMP 
                  WHERE store_id = :store_id";

        try {
            $stmt = $this->conn->prepare($query);

            $stmt->bindParam(':store_name', $this->store_name);
            $stmt->bindParam(':store_description', $this->store_description);
            $stmt->bindParam(':store_logo_path', $this->store_logo_path);
            $stmt->bindParam(':store_id', $this->store_id);

            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("Store update error: " . $e->getMessage());
            return false;
        }
    }

    public function getByUserId($user_id) {
        $query = "SELECT store_id, user_id, store_name, store_description, store_logo_path, balance, created_at, updated_at 
                  FROM " . $this->table . " 
                  WHERE user_id = :user_id 
                  LIMIT 1";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':user_id', $user_id);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            
            $this->store_id = $row['store_id'];
            $this->user_id = $row['user_id'];
            $this->store_name = $row['store_name'];
            $this->store_description = $row['store_description'];
            $this->store_logo_path = $row['store_logo_path'];
            $this->balance = $row['balance'];
            $this->created_at = $row['created_at'];
            $this->updated_at = $row['updated_at'];
            
            return true;
        }

        return false;
    }

    public function getById($store_id) {
        $query = "SELECT store_id, user_id, store_name, store_description, store_logo_path, balance, created_at, updated_at 
                  FROM " . $this->table . " 
                  WHERE store_id = :store_id 
                  LIMIT 1";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_id', $store_id);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            
            $this->store_id = $row['store_id'];
            $this->user_id = $row['user_id'];
            $this->store_name = $row['store_name'];
            $this->store_description = $row['store_description'];
            $this->store_logo_path = $row['store_logo_path'];
            $this->balance = $row['balance'];
            $this->created_at = $row['created_at'];
            $this->updated_at = $row['updated_at'];
            
            return true;
        }

        return false;
    }

    // Return store as array by ID
    public function getStoreById($store_id) {
        try {
            $query = "SELECT store_id, user_id, store_name, store_description, store_logo_path, balance, created_at, updated_at 
                      FROM " . $this->table . " 
                      WHERE store_id = :store_id 
                      LIMIT 1";

            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':store_id', $store_id, PDO::PARAM_INT);
            $stmt->execute();

            if ($stmt->rowCount() > 0) {
                return $stmt->fetch(PDO::FETCH_ASSOC);
            }

            return null;
        } catch (PDOException $e) {
            error_log("Store getStoreById error: " . $e->getMessage());
            return null;
        }
    }

    public function findByUserId($user_id) {
        try {
            $query = "SELECT store_id, user_id, store_name, store_description, store_logo_path, balance, created_at, updated_at 
                      FROM " . $this->table . " 
                      WHERE user_id = :user_id 
                      LIMIT 1";

            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            $stmt->execute();

            if ($stmt->rowCount() > 0) {
                return $stmt->fetch(PDO::FETCH_ASSOC);
            }

            return null;
        } catch (PDOException $e) {
            error_log("Store findByUserId error: " . $e->getMessage());
            return null;
        }
    }

    public function updateFields($store_id, $data) {
        $allowedFields = ['store_name', 'store_description', 'store_logo_path'];
        $setClauses = [];
        $params = [':store_id' => $store_id];

        foreach ($data as $field => $value) {
            if (in_array($field, $allowedFields)) {
                $setClauses[] = "$field = :$field";
                $params[":$field"] = $value;
            }
        }

        if (empty($setClauses)) {
            return false;
        }

        $query = "UPDATE " . $this->table . " 
                  SET " . implode(', ', $setClauses) . ", 
                      updated_at = CURRENT_TIMESTAMP 
                  WHERE store_id = :store_id";

        try {
            $stmt = $this->conn->prepare($query);
            return $stmt->execute($params);
        } catch (PDOException $e) {
            error_log("Store updateFields error: " . $e->getMessage());
            return false;
        }
    }

    public function adjustBalance($store_id, $amount) {
        $query = "UPDATE " . $this->table . " 
                  SET balance = balance + :amount 
                  WHERE store_id = :store_id";

        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':amount', $amount, PDO::PARAM_INT);
            $stmt->bindParam(':store_id', $store_id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("Store adjustBalance error: " . $e->getMessage());
            return false;
        }
    }
}

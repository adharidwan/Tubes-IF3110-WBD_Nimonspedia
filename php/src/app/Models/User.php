<?php

namespace App\Models;

use PDO;
use PDOException;
use Exception;

class User {
    private $conn;
    private $table = 'users';

    public $user_id;
    public $email;
    public $password;
    public $role;
    public $name;
    public $address;
    public $balance;
    public $created_at;
    public $updated_at;

    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    public function emailExists() {
        $query = "SELECT user_id, email, password, role, name, address, balance, created_at, updated_at 
                  FROM " . $this->table . " 
                  WHERE email = :email 
                  LIMIT 1";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':email', $this->email);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            
            $this->user_id = $row['user_id'];
            $this->email = $row['email'];
            $this->password = $row['password'];
            $this->role = $row['role'];
            $this->name = $row['name'];
            $this->address = $row['address'];
            $this->balance = $row['balance'];
            $this->created_at = $row['created_at'];
            $this->updated_at = $row['updated_at'];
            
            return true;
        }

        return false;
    }

    public function create() {
        $query = "INSERT INTO " . $this->table . " 
                  (email, password, role, name, address, balance) 
                  VALUES (:email, :password, :role, :name, :address, :balance) 
                  RETURNING user_id";

        try {
            $stmt = $this->conn->prepare($query);

            $stmt->bindParam(':email', $this->email);
            $stmt->bindParam(':password', $this->password);
            $stmt->bindParam(':role', $this->role);
            $stmt->bindParam(':name', $this->name);
            $stmt->bindParam(':address', $this->address);
            $stmt->bindParam(':balance', $this->balance);

            if ($stmt->execute()) {
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                $this->user_id = $result['user_id'];
                return true;
            }

            return false;
        } catch (PDOException $e) {
            error_log("User create error: " . $e->getMessage());
            throw new Exception("Failed to create user");
        }
    }

    public function update() {
        $query = "UPDATE " . $this->table . " 
                  SET name = :name, 
                      address = :address, 
                      updated_at = CURRENT_TIMESTAMP 
                  WHERE user_id = :user_id";

        try {
            $stmt = $this->conn->prepare($query);

            $stmt->bindParam(':name', $this->name);
            $stmt->bindParam(':address', $this->address);
            $stmt->bindParam(':user_id', $this->user_id);

            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("User update error: " . $e->getMessage());
            return false;
        }
    }

    public function updatePassword($new_password) {
        $query = "UPDATE " . $this->table . " 
                  SET password = :password, 
                      updated_at = CURRENT_TIMESTAMP 
                  WHERE user_id = :user_id";

        try {
            $stmt = $this->conn->prepare($query);

            $stmt->bindParam(':password', $new_password);
            $stmt->bindParam(':user_id', $this->user_id);

            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("User password update error: " . $e->getMessage());
            return false;
        }
    }

    public function delete() {
        $query = "DELETE FROM " . $this->table . " WHERE user_id = :user_id";

        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':user_id', $this->user_id);

            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("User delete error: " . $e->getMessage());
            return false;
        }
    }

    public function getById($user_id) {
        $query = "SELECT user_id, email, password, role, name, address, balance, created_at, updated_at 
                  FROM " . $this->table . " 
                  WHERE user_id = :user_id 
                  LIMIT 1";

        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':user_id', $user_id);
        $stmt->execute();

        if ($stmt->rowCount() > 0) {
            $row = $stmt->fetch(PDO::FETCH_ASSOC);
            
            $this->user_id = $row['user_id'];
            $this->email = $row['email'];
            $this->password = $row['password'];
            $this->role = $row['role'];
            $this->name = $row['name'];
            $this->address = $row['address'];
            $this->balance = $row['balance'];
            $this->created_at = $row['created_at'];
            $this->updated_at = $row['updated_at'];
            
            return true;
        }

        return false;
    }

    public function adjustBalance($user_id, $amount) {
        $query = "UPDATE " . $this->table . " 
                  SET balance = balance + :amount 
                  WHERE user_id = :user_id";

        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':amount', $amount, PDO::PARAM_INT);
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("User adjustBalance error: " . $e->getMessage());
            throw new Exception("Gagal mengupdate balance user");
        }
    }
}

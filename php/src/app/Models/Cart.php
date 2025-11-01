<?php
namespace App\Models;
class Cart {
    private $conn;
    private $table = 'cart_items';
    
    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }
    
    public function getByBuyerId($buyerId) {
        try {
            $query = "
                SELECT 
                    c.cart_item_id, 
                    c.product_id, 
                    c.quantity,
                    c.is_selected,
                    p.product_name AS name, 
                    p.price, 
                    p.main_image_path AS image_url, 
                    p.stock,
                    p.store_id,
                    s.store_name,
                    (p.price * c.quantity) AS total_price
                FROM {$this->table} c
                JOIN products p ON c.product_id = p.product_id
                JOIN stores s ON p.store_id = s.store_id
                WHERE c.buyer_id = :buyer_id
                ORDER BY c.created_at DESC
            ";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':buyer_id', $buyerId);
            $stmt->execute();
            return $stmt->fetchAll(\PDO::FETCH_ASSOC);
        } catch (\Exception $e) {
            error_log('Cart getByBuyerId error: ' . $e->getMessage());
            throw $e;
        }
    }
    
    public function add($buyerId, $productId, $quantity) {
        $checkQuery = "SELECT cart_item_id, quantity FROM {$this->table} WHERE buyer_id = :buyer_id AND product_id = :product_id";
        $checkStmt = $this->conn->prepare($checkQuery);
        $checkStmt->execute([
            ':buyer_id' => $buyerId,
            ':product_id' => $productId
        ]);
        $existing = $checkStmt->fetch(\PDO::FETCH_ASSOC);
        
        if ($existing) {
            $newQty = $existing['quantity'] + $quantity;
            $updateQuery = "UPDATE {$this->table} SET quantity = :quantity WHERE cart_item_id = :id";
            $updateStmt = $this->conn->prepare($updateQuery);
            return $updateStmt->execute([
                ':quantity' => $newQty,
                ':id' => $existing['cart_item_id']
            ]);
        } else {
            $insertQuery = "INSERT INTO {$this->table} (buyer_id, product_id, quantity, created_at) VALUES (:buyer_id, :product_id, :quantity, NOW())";
            $insertStmt = $this->conn->prepare($insertQuery);
            return $insertStmt->execute([
                ':buyer_id' => $buyerId,
                ':product_id' => $productId,
                ':quantity' => $quantity
            ]);
        }
    }
    
    public function updateQuantity($buyerId, $productId, $quantity) {
        $query = "UPDATE {$this->table} SET quantity = :quantity WHERE buyer_id = :buyer_id AND product_id = :product_id";
        $stmt = $this->conn->prepare($query);
        return $stmt->execute([
            ':quantity' => $quantity,
            ':buyer_id' => $buyerId,
            ':product_id' => $productId
        ]);
    }
    
    public function remove($buyerId, $productId) {
        $query = "DELETE FROM {$this->table} WHERE buyer_id = :buyer_id AND product_id = :product_id";
        $stmt = $this->conn->prepare($query);
        return $stmt->execute([
            ':buyer_id' => $buyerId,
            ':product_id' => $productId
        ]);
    }
    
    public function clear($buyerId) {
        $query = "DELETE FROM {$this->table} WHERE buyer_id = :buyer_id";
        $stmt = $this->conn->prepare($query);
        return $stmt->execute([':buyer_id' => $buyerId]);
    }
    
    public function checkStock($productId, $quantity, $buyerId = null) {
        $stmt = $this->conn->prepare("SELECT stock FROM products WHERE product_id = :product_id");
        $stmt->execute([':product_id' => $productId]);
        $product = $stmt->fetch(\PDO::FETCH_ASSOC);
        
        if (!$product) {
            return ['success' => false, 'message' => 'Product not found'];
        }
        
        // If buyerId provided, check existing quantity in cart
        $existingQty = 0;
        if ($buyerId) {
            $cartStmt = $this->conn->prepare("SELECT quantity FROM {$this->table} WHERE buyer_id = :buyer_id AND product_id = :product_id");
            $cartStmt->execute([':buyer_id' => $buyerId, ':product_id' => $productId]);
            $cartItem = $cartStmt->fetch(\PDO::FETCH_ASSOC);
            if ($cartItem) {
                $existingQty = $cartItem['quantity'];
            }
        }
        
        // Check total quantity (existing + new)
        $totalQty = $existingQty + $quantity;
        if ($totalQty > $product['stock']) {
            return [
                'success' => false, 
                'message' => "Stok tidak mencukupi. Maksimal {$product['stock']}, sudah ada {$existingQty} di keranjang"
            ];
        }
        
        return ['success' => true];
    }
    
    public function updateSelection($buyerId, $productId, $isSelected) {
        $query = "UPDATE {$this->table} SET is_selected = :is_selected WHERE buyer_id = :buyer_id AND product_id = :product_id";
        $stmt = $this->conn->prepare($query);
        return $stmt->execute([
            ':is_selected' => $isSelected ? 'true' : 'false',
            ':buyer_id' => $buyerId,
            ':product_id' => $productId
        ]);
    }
    
    public function getSelectedItems($buyerId) {
        try {
            $query = "
                SELECT 
                    c.cart_item_id, 
                    c.product_id, 
                    c.quantity,
                    c.is_selected,
                    p.product_name AS name, 
                    p.price, 
                    p.main_image_path AS image_url, 
                    p.stock,
                    p.store_id,
                    s.store_name,
                    (p.price * c.quantity) AS total_price
                FROM {$this->table} c
                JOIN products p ON c.product_id = p.product_id
                JOIN stores s ON p.store_id = s.store_id
                WHERE c.buyer_id = :buyer_id AND c.is_selected = TRUE
                ORDER BY c.created_at DESC
            ";
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':buyer_id', $buyerId);
            $stmt->execute();
            return $stmt->fetchAll(\PDO::FETCH_ASSOC);
        } catch (\Exception $e) {
            error_log('Cart getSelectedItems error: ' . $e->getMessage());
            throw $e;
        }
    }
    
    public function clearSelected($buyerId) {
        $query = "DELETE FROM {$this->table} WHERE buyer_id = :buyer_id AND is_selected = TRUE";
        $stmt = $this->conn->prepare($query);
        return $stmt->execute([':buyer_id' => $buyerId]);
    }
}

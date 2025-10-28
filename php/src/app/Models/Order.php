<?php

namespace App\Models;

class Order {
    private $conn;
    private $orderTable = 'orders';
    private $itemTable = 'order_items';

    public function __construct() {
        $database = new \Database();
        $this->conn = $database->getConnection();
    }

    public function createOrder($buyerId, $storeId, $totalPrice, $shippingAddress) {
        $query = "
            INSERT INTO {$this->orderTable} (buyer_id, store_id, total_price, shipping_address)
            VALUES (:buyer_id, :store_id, :total_price, :shipping_address)
            RETURNING order_id
        ";
        $stmt = $this->conn->prepare($query);
        $stmt->execute([
            ':buyer_id' => $buyerId,
            ':store_id' => $storeId,
            ':total_price' => $totalPrice,
            ':shipping_address' => $shippingAddress
        ]);
        return $stmt->fetchColumn();
    }

    public function addItem($orderId, $productId, $quantity, $price) {
        $subtotal = $price * $quantity;
        $query = "
            INSERT INTO {$this->itemTable} (order_id, product_id, quantity, price_at_order, subtotal)
            VALUES (:order_id, :product_id, :quantity, :price_at_order, :subtotal)
        ";
        $stmt = $this->conn->prepare($query);
        return $stmt->execute([
            ':order_id' => $orderId,
            ':product_id' => $productId,
            ':quantity' => $quantity,
            ':price_at_order' => $price,
            ':subtotal' => $subtotal
        ]);
    }

    public function getOrdersByBuyer($buyerId) {
        $query = "
            SELECT o.order_id, o.total_price, o.status, o.created_at, s.store_name
            FROM {$this->orderTable} o
            JOIN stores s ON o.store_id = s.store_id
            WHERE o.buyer_id = :buyer_id
            ORDER BY o.created_at DESC
        ";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':buyer_id', $buyerId);
        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function getOrderItems($orderId) {
        $query = "
            SELECT oi.product_id, p.product_name, oi.quantity, oi.price_at_order, oi.subtotal
            FROM {$this->itemTable} oi
            JOIN products p ON oi.product_id = p.product_id
            WHERE oi.order_id = :order_id
        ";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':order_id', $orderId);
        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function getUserAddress($userId) {
        $stmt = $this->conn->prepare("SELECT address FROM users WHERE user_id = :id");
        $stmt->bindParam(':id', $userId);
        $stmt->execute();
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }
}

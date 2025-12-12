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

    public function getStoreOrderCountByStatus($store_id, $status) {
        $query = "SELECT COUNT(order_id) as total 
                  FROM " . $this->orderTable . " 
                  WHERE store_id = :store_id AND status = :status";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_id', $store_id);
        $stmt->bindParam(':status', $status);
        $stmt->execute();
        
        return $stmt->fetchColumn();
    }

    public function getTotalRevenue($store_id) {
        $query = "SELECT SUM(total_price) as total 
                  FROM " . $this->orderTable . " 
                  WHERE store_id = :store_id AND status = 'received'";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_id', $store_id);
        $stmt->execute();
        
        return $stmt->fetchColumn();
    }

    public function getOrdersByStoreId($store_id, $filter_status = '', $search = '') {
        $query = "
            SELECT 
                o.order_id, o.created_at, o.total_price, o.status,
                u.name as buyer_name
            FROM {$this->orderTable} o
            JOIN users u ON o.buyer_id = u.user_id
            WHERE o.store_id = :store_id
        ";

        if (!empty($filter_status)) {
            $query .= " AND o.status = :status";
        }

        if (!empty($search)) {
            if (is_numeric($search)) {
                $query .= " AND o.order_id = :search_id";
            } else {
                $query .= " AND u.name ILIKE :search_name";
            }
        }

        $query .= " ORDER BY o.created_at DESC";

        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':store_id', $store_id, \PDO::PARAM_INT);

            if (!empty($filter_status)) {
                $stmt->bindParam(':status', $filter_status);
            }
            if (!empty($search)) {
                if (is_numeric($search)) {
                    $stmt->bindParam(':search_id', $search, \PDO::PARAM_INT);
                } else {
                    $search_param = "%{$search}%";
                    $stmt->bindParam(':search_name', $search_param);
                }
            }
            
            $stmt->execute();
            return $stmt->fetchAll(\PDO::FETCH_ASSOC);
        } catch (\PDOException $e) {
            error_log("Order getOrdersByStoreId error: " . $e->getMessage());
            return [];
        }
    }

    public function getOrdersByStoreIdPaginated($store_id, $page = 1, $limit = 12, $filter_status = '', $search = '') {
        $offset = ($page - 1) * $limit;
        
        $query = "
            SELECT 
                o.order_id, o.created_at, o.total_price, o.status,
                u.name as buyer_name
            FROM {$this->orderTable} o
            JOIN users u ON o.buyer_id = u.user_id
            WHERE o.store_id = :store_id
        ";

        if (!empty($filter_status)) {
            $query .= " AND o.status = :status";
        }

        if (!empty($search)) {
            if (is_numeric($search)) {
                $query .= " AND o.order_id = :search_id";
            } else {
                $query .= " AND u.name ILIKE :search_name";
            }
        }

        $query .= " ORDER BY o.created_at DESC LIMIT :limit OFFSET :offset";

        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':store_id', $store_id, \PDO::PARAM_INT);
            $stmt->bindParam(':limit', $limit, \PDO::PARAM_INT);
            $stmt->bindParam(':offset', $offset, \PDO::PARAM_INT);

            if (!empty($filter_status)) {
                $stmt->bindParam(':status', $filter_status);
            }
            if (!empty($search)) {
                if (is_numeric($search)) {
                    $stmt->bindParam(':search_id', $search, \PDO::PARAM_INT);
                } else {
                    $search_param = "%{$search}%";
                    $stmt->bindParam(':search_name', $search_param);
                }
            }
            
            $stmt->execute();
            $orders = $stmt->fetchAll(\PDO::FETCH_ASSOC);
            
            // Get product summary for each order
            foreach ($orders as &$order) {
                $itemsQuery = "
                    SELECT p.product_name, oi.quantity
                    FROM {$this->itemTable} oi
                    JOIN products p ON oi.product_id = p.product_id
                    WHERE oi.order_id = :order_id
                ";
                $itemStmt = $this->conn->prepare($itemsQuery);
                $itemStmt->execute([':order_id' => $order['order_id']]);
                $order['products'] = $itemStmt->fetchAll(\PDO::FETCH_ASSOC);
            }
            
            return $orders;
        } catch (\PDOException $e) {
            error_log("Order getOrdersByStoreIdPaginated error: " . $e->getMessage());
            return [];
        }
    }

    public function getOrderCountByStoreId($store_id, $filter_status = '', $search = '') {
        $query = "
            SELECT COUNT(o.order_id) as total
            FROM {$this->orderTable} o
            JOIN users u ON o.buyer_id = u.user_id
            WHERE o.store_id = :store_id
        ";

        if (!empty($filter_status)) {
            $query .= " AND o.status = :status";
        }

        if (!empty($search)) {
            if (is_numeric($search)) {
                $query .= " AND o.order_id = :search_id";
            } else {
                $query .= " AND u.name ILIKE :search_name";
            }
        }

        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':store_id', $store_id, \PDO::PARAM_INT);

            if (!empty($filter_status)) {
                $stmt->bindParam(':status', $filter_status);
            }
            if (!empty($search)) {
                if (is_numeric($search)) {
                    $stmt->bindParam(':search_id', $search, \PDO::PARAM_INT);
                } else {
                    $search_param = "%{$search}%";
                    $stmt->bindParam(':search_name', $search_param);
                }
            }
            
            $stmt->execute();
            return $stmt->fetchColumn();
        } catch (\PDOException $e) {
            error_log("Order getOrderCountByStoreId error: " . $e->getMessage());
            return 0;
        }
    }

    public function getOrderDetailsForSeller($order_id, $store_id) {
        $orderQuery = "
            SELECT 
                o.*, u.name as buyer_name, u.email as buyer_email
            FROM {$this->orderTable} o
            JOIN users u ON o.buyer_id = u.user_id
            WHERE o.order_id = :order_id AND o.store_id = :store_id
        ";
        $stmt = $this->conn->prepare($orderQuery);
        $stmt->execute([':order_id' => $order_id, ':store_id' => $store_id]);
        $order = $stmt->fetch(\PDO::FETCH_ASSOC);

        if (!$order) {
            return null;
        }

        $itemsQuery = "
            SELECT 
                oi.quantity, oi.price_at_order, oi.subtotal,
                p.product_name, p.main_image_path
            FROM {$this->itemTable} oi
            JOIN products p ON oi.product_id = p.product_id
            WHERE oi.order_id = :order_id
        ";
        $stmt = $this->conn->prepare($itemsQuery);
        $stmt->execute([':order_id' => $order_id]);
        $items = $stmt->fetchAll(\PDO::FETCH_ASSOC);
        
        $order['items'] = $items;
        return $order;
    }

    public function getOrderById($order_id, $store_id) {
        $query = "SELECT order_id, buyer_id, total_price, status 
                  FROM {$this->orderTable} 
                  WHERE order_id = :order_id AND store_id = :store_id
                  LIMIT 1";
        $stmt = $this->conn->prepare($query);
        $stmt->execute([':order_id' => $order_id, ':store_id' => $store_id]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }

    public function getItemsByOrderId($order_id) {
        $query = "SELECT product_id, quantity FROM {$this->itemTable} WHERE order_id = :order_id";
        $stmt = $this->conn->prepare($query);
        $stmt->execute([':order_id' => $order_id]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function updateOrderStatus($order_id, $store_id, $new_status, $timestamp_field = null) {
        $query = "UPDATE {$this->orderTable} SET status = :status";
        
        if ($timestamp_field) {
            // $timestamp_field harus di-whitelist untuk keamanan
            $allowed_fields = ['confirmed_at', /* 'delivery_time', */ 'received_at']; // delivery_time di set terpisah
            if (in_array($timestamp_field, $allowed_fields)) {
                 $query .= ", $timestamp_field = CURRENT_TIMESTAMP";
            }
        }
        
        $query .= " WHERE order_id = :order_id AND store_id = :store_id";

        $stmt = $this->conn->prepare($query);
        return $stmt->execute([
            ':status' => $new_status,
            ':order_id' => $order_id,
            ':store_id' => $store_id
        ]);
    }

    public function setRejectReason($order_id, $store_id, $reason) {
        $query = "UPDATE {$this->orderTable} SET reject_reason = :reason 
                  WHERE order_id = :order_id AND store_id = :store_id";
        $stmt = $this->conn->prepare($query);
        return $stmt->execute([':reason' => $reason, ':order_id' => $order_id, ':store_id' => $store_id]);
    }

    public function setDeliveryTime($order_id, $store_id, $delivery_time) {
        // Pastikan format YYYY-MM-DD
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $delivery_time)) {
             throw new Exception('Format tanggal delivery_time tidak valid (YYYY-MM-DD)');
        }
        $query = "UPDATE {$this->orderTable} SET delivery_time = :delivery_time 
                  WHERE order_id = :order_id AND store_id = :store_id";
        $stmt = $this->conn->prepare($query);
        // Bind sebagai string
        return $stmt->execute([':delivery_time' => $delivery_time, ':order_id' => $order_id, ':store_id' => $store_id]);
    }

    public function getOrderByIdForBuyer($order_id) {
        $query = "
            SELECT o.order_id, o.buyer_id, o.store_id, o.total_price, o.status, 
                o.shipping_address, o.created_at, o.confirmed_at, o.delivery_time, 
                o.received_at, o.reject_reason,
                s.store_name, s.store_logo_path
            FROM {$this->orderTable} o
            JOIN stores s ON o.store_id = s.store_id
            WHERE o.order_id = :order_id
            LIMIT 1
        ";
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute([':order_id' => $order_id]);
        return $stmt->fetch(\PDO::FETCH_ASSOC);
    }

    public function getOrderItemsWithDetails($orderId) {
        $query = "
            SELECT oi.product_id, oi.quantity, oi.price_at_order, oi.subtotal,
                p.product_name, p.main_image_path
            FROM {$this->itemTable} oi
            JOIN products p ON oi.product_id = p.product_id
            WHERE oi.order_id = :order_id
        ";
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute([':order_id' => $orderId]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function hasPendingOrdersWithProduct($product_id) {
        $query = "
            SELECT COUNT(*) as count
            FROM {$this->itemTable} oi
            JOIN {$this->orderTable} o ON oi.order_id = o.order_id
            WHERE oi.product_id = :product_id 
            AND o.status IN ('waiting_approval', 'approved', 'on_delivery')
        ";
        
        $stmt = $this->conn->prepare($query);
        $stmt->execute([':product_id' => $product_id]);
        $result = $stmt->fetch(\PDO::FETCH_ASSOC);
        return (int)$result['count'] > 0;
    }
  
    public function createOrderForAuction($auction) {
        $check = $this->conn->prepare("
            SELECT order_id FROM auction_orders
            WHERE auction_id = :auction_id
            LIMIT 1
        ");
        $check->execute([':auction_id' => $auction['auction_id']]);
        $existing = $check->fetchColumn();

        if ($existing) {
            return $existing;
        }

        try {
            $this->conn->beginTransaction();

            $stmt = $this->conn->prepare("SELECT address FROM users WHERE user_id = :uid");
            $stmt->execute([':uid' => $auction['winner_id']]);
            $user = $stmt->fetch(\PDO::FETCH_ASSOC);

            $shippingAddress = $user['address'] ?? 'Unknown address';

            $stmt = $this->conn->prepare("
                INSERT INTO orders
                    (buyer_id, store_id, total_price, shipping_address, status)
                VALUES
                    (:buyer_id, :store_id, :total_price, :shipping_address, 'approved')
                RETURNING order_id
            ");

            $stmt->execute([
                ':buyer_id' => $auction['winner_id'],
                ':store_id' => $auction['store_id'],
                ':total_price' => $auction['current_price'],
                ':shipping_address' => $shippingAddress
            ]);

            $orderId = $stmt->fetchColumn();

            $link = $this->conn->prepare("
                INSERT INTO auction_orders (auction_id, order_id)
                VALUES (:auction_id, :order_id)
            ");
            $link->execute([
                ':auction_id' => $auction['auction_id'],
                ':order_id' => $orderId
            ]);

            $itemStmt = $this->conn->prepare("
                INSERT INTO order_items
                    (order_id, product_id, quantity, price_at_order, subtotal)
                VALUES
                    (:order_id, :product_id, :qty, :price, :subtotal)
            ");

            // Use auction_quantity from getById result, fallback to quantity if not found
            $quantity = $auction['auction_quantity'] ?? $auction['quantity'] ?? 1;
            
            $itemStmt->execute([
                ':order_id' => $orderId,
                ':product_id' => $auction['product_id'],
                ':qty' => $quantity,
                ':price' => $auction['current_price'],
                ':subtotal' => $auction['current_price'] * $quantity
            ]);

            $stockStmt = $this->conn->prepare("
                UPDATE products
                SET stock = stock - :qty
                WHERE product_id = :pid AND stock >= :qty
            ");
            $stockStmt->execute([
                ':qty' => $quantity,
                ':pid' => $auction['product_id']
            ]);

            if ($stockStmt->rowCount() === 0) {
                throw new \Exception('Stock tidak mencukupi untuk produk ' . $auction['product_id']);
            }

            $this->conn->commit();

            return $orderId;
        } catch (\Exception $e) {
            if ($this->conn->inTransaction()) {
                $this->conn->rollBack();
            }

            throw $e;
        }
    }

}

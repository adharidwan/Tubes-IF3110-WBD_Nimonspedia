<?php

namespace App\Models;

use \PDO;
use \PDOException;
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
    public $main_image_path;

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
        $query = "
            SELECT 
                p.*, 
                s.store_name, 
                s.store_description,
                STRING_AGG(DISTINCT c.name, ', ') as category_names,
                STRING_AGG(DISTINCT ci.category_id::text, ',') as category_ids,
                EXISTS(
                    SELECT 1 FROM auctions a 
                    WHERE a.product_id = p.product_id 
                      AND a.status IN ('active', 'scheduled')
                ) AS has_active_auction,
                (
                    SELECT a.auction_id 
                    FROM auctions a 
                    WHERE a.product_id = p.product_id 
                      AND a.status IN ('active', 'scheduled')
                    ORDER BY a.start_time ASC
                    LIMIT 1
                ) AS active_auction_id
            FROM {$this->table} p
            JOIN stores s ON p.store_id = s.store_id
            LEFT JOIN category_items ci ON p.product_id = ci.product_id
            LEFT JOIN categories c ON ci.category_id = c.category_id
            WHERE p.product_id = :id AND p.deleted_at IS NULL 
            GROUP BY p.product_id, s.store_id
        ";
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':id', $id);
        $stmt->execute();
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
    /**
     * Smart search using Elasticsearch with fallback to database
     */
    public function search($keyword) {
        // Try Elasticsearch first
        try {
            $searchService = new \App\Services\ProductSearchService();
            if ($searchService->isAvailable()) {
                $result = $searchService->search($keyword);
                return $result['products'];
            }
        } catch (\Exception $e) {
            error_log("Elasticsearch search failed, falling back to database: " . $e->getMessage());
        }
        
        // Fallback to database search
        $query = "SELECT p.*, s.store_name, s.store_id 
                  FROM {$this->table} p
                  LEFT JOIN stores s ON p.store_id = s.store_id
                  WHERE p.product_name ILIKE :keyword 
                    AND p.deleted_at IS NULL 
                  ORDER BY p.created_at DESC";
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

    public function getStoreProductCount($store_id) {
        $query = "SELECT COUNT(product_id) as total 
                  FROM " . $this->table . " 
                  WHERE store_id = :store_id AND deleted_at IS NULL";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_id', $store_id);
        $stmt->execute();
        
        return $stmt->fetchColumn();
    }

    public function getLowStockCount($store_id, $threshold = 10) {
        $query = "SELECT COUNT(product_id) as total 
                  FROM " . $this->table . " 
                  WHERE store_id = :store_id AND stock < :threshold AND deleted_at IS NULL";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_id', $store_id);
        $stmt->bindParam(':threshold', $threshold);
        $stmt->execute();
        
        return $stmt->fetchColumn();
    }

    public function getByStoreId($store_id, $search = '', $category_ids = null, $min_price = null, $max_price = null, $sort = 'created_at_desc') {
        $query = "
            SELECT 
                p.product_id, p.product_name, p.price, p.stock, p.main_image_path,
                EXISTS(
                    SELECT 1 FROM auctions a 
                    WHERE a.product_id = p.product_id 
                      AND a.status IN ('active', 'scheduled')
                ) AS has_active_auction,
                (
                    SELECT a.auction_id 
                    FROM auctions a 
                    WHERE a.product_id = p.product_id 
                      AND a.status IN ('active', 'scheduled')
                    ORDER BY a.start_time ASC
                    LIMIT 1
                ) AS active_auction_id,
                STRING_AGG(DISTINCT c.name, ', ') as category_names
            FROM " . $this->table . " p
            LEFT JOIN category_items ci ON p.product_id = ci.product_id
            LEFT JOIN categories c ON ci.category_id = c.category_id
            WHERE p.store_id = :store_id 
            AND p.deleted_at IS NULL
        ";

        $params = [':store_id' => (int)$store_id];

        if (!empty($search)) {
            $query .= " AND p.product_name ILIKE :search";
            $params[':search'] = "%{$search}%";
        }
        
        if (!empty($category_ids) && is_array($category_ids)) {
            $placeholders = [];
            foreach ($category_ids as $index => $cid) {
                $placeholder = ":cat_id_{$index}";
                $placeholders[] = $placeholder;
                $params[$placeholder] = (int)$cid;
            }
            $query .= " AND c.category_id IN (" . implode(',', $placeholders) . ")";
        }
        
        if ($min_price !== null) {
            $query .= " AND p.price >= :min_price";
            $params[':min_price'] = (int)$min_price;
        }
        
        if ($max_price !== null) {
            $query .= " AND p.price <= :max_price";
            $params[':max_price'] = (int)$max_price;
        }
        
        $query .= " GROUP BY p.product_id, p.product_name, p.price, p.stock, p.main_image_path";
        
        $allowedSorts = [
            'created_at_desc' => 'p.created_at DESC',
            'created_at_asc' => 'p.created_at ASC',
            'name_asc' => 'p.product_name ASC',
            'name_desc' => 'p.product_name DESC',
            'price_asc' => 'p.price ASC',
            'price_desc' => 'p.price DESC',
            'stock_asc' => 'p.stock ASC',
            'stock_desc' => 'p.stock DESC'
        ];
        
        $orderBy = $allowedSorts[$sort] ?? 'p.created_at DESC';
        $query .= " ORDER BY " . $orderBy;

        try {
            $stmt = $this->conn->prepare($query);
            
            foreach ($params as $key => $value) {
                if (is_int($value)) {
                    $stmt->bindValue($key, $value, PDO::PARAM_INT);
                } else {
                    $stmt->bindValue($key, $value);
                }
            }
            
            $stmt->execute();
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
        } catch (PDOException $e) {
            error_log("Product getByStoreId error: " . $e->getMessage());
            error_log("Query: " . $query);
            error_log("Params: " . print_r($params, true));
            return [];
        }
    }

    public function create($data) {
        $query = "
            INSERT INTO " . $this->table . " 
            (store_id, product_name, description, price, stock, main_image_path)
            VALUES 
            (:store_id, :product_name, :description, :price, :stock, :main_image_path)
            RETURNING product_id
        ";

        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':store_id', $data['store_id']);
            $stmt->bindParam(':product_name', $data['product_name']);
            $stmt->bindParam(':description', $data['description']);
            $stmt->bindParam(':price', $data['price']);
            $stmt->bindParam(':stock', $data['stock']);
            $stmt->bindParam(':main_image_path', $data['main_image_path']);
            
            if ($stmt->execute()) {
                $result = $stmt->fetch(PDO::FETCH_ASSOC);
                return $result['product_id'];
            }
            return false;
        } catch (PDOException $e) {
            error_log("Product create error: " . $e->getMessage());
            throw new Exception("Gagal membuat produk");
        }
    }

    public function setCategories($product_id, $category_ids) {
        if (!is_array($category_ids)) {
            $category_ids = [$category_ids];
        }
        
        $this->conn->prepare("DELETE FROM category_items WHERE product_id = :pid")
                ->execute([':pid' => $product_id]);
        
        if (!empty($category_ids)) {
            $query = "INSERT INTO category_items (category_id, product_id) VALUES (:cid, :pid)";
            $stmt = $this->conn->prepare($query);
            
            foreach ($category_ids as $category_id) {
                $stmt->execute([
                    ':cid' => (int)$category_id,
                    ':pid' => (int)$product_id
                ]);
            }
        }
        
        return true;
    }

    public function update($product_id, $store_id, $data) {
        $query = "
            UPDATE " . $this->table . " SET 
                product_name = :product_name,
                description = :description,
                price = :price,
                stock = :stock
        ";
        // Hanya update gambar jika ada gambar baru
        if (isset($data['main_image_path'])) {
            $query .= ", main_image_path = :main_image_path";
        }
        $query .= " WHERE product_id = :product_id AND store_id = :store_id";

        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':product_name', $data['product_name']);
            $stmt->bindParam(':description', $data['description']);
            $stmt->bindParam(':price', $data['price']);
            $stmt->bindParam(':stock', $data['stock']);
            $stmt->bindParam(':product_id', $product_id);
            $stmt->bindParam(':store_id', $store_id);

            if (isset($data['main_image_path'])) {
                $stmt->bindParam(':main_image_path', $data['main_image_path']);
            }
            
            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("Product update error: " . $e->getMessage());
            throw new Exception("Gagal mengupdate produk");
        }
    }

    public function softDelete($product_id, $store_id) {
        $query = "
            UPDATE " . $this->table . " 
            SET deleted_at = CURRENT_TIMESTAMP 
            WHERE product_id = :product_id AND store_id = :store_id
        ";
        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':product_id', $product_id);
            $stmt->bindParam(':store_id', $store_id);
            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("Product softDelete error: " . $e->getMessage());
            throw new Exception("Gagal menghapus produk");
        }
    }

    public function adjustStock($product_id, $quantity_change) {
        // Validasi: pastikan stok tidak menjadi negatif jika mengurangi
        if ($quantity_change < 0) {
            $checkQuery = "SELECT stock FROM {$this->table} WHERE product_id = :product_id";
            $checkStmt = $this->conn->prepare($checkQuery);
            $checkStmt->bindParam(':product_id', $product_id, PDO::PARAM_INT);
            $checkStmt->execute();
            $currentStock = $checkStmt->fetchColumn();
            
            if ($currentStock === false || $currentStock < abs($quantity_change)) {
                 // throw new Exception("Stok tidak mencukupi untuk product_id: {$product_id}");
                 // Atau return false agar bisa ditangani controllernya
                 error_log("Stok tidak mencukupi untuk product_id: {$product_id}. Stok saat ini: {$currentStock}, Perubahan: {$quantity_change}");
                 return false;
            }
        }

        $query = "UPDATE " . $this->table . " 
                  SET stock = stock + :quantity 
                  WHERE product_id = :product_id";
        
        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':quantity', $quantity_change, PDO::PARAM_INT);
            $stmt->bindParam(':product_id', $product_id, PDO::PARAM_INT);
            return $stmt->execute();
        } catch (PDOException $e) {
            error_log("Product adjustStock error: " . $e->getMessage());
            throw new Exception("Gagal mengupdate stok produk");
        }
    }

    public function getCount($search = '', $category_ids = null, $min_price = null, $max_price = null) {
        // Use INNER JOIN when filtering by category to ensure only products with those categories are counted
        $join_type = ($category_ids && is_array($category_ids) && count($category_ids) > 0) ? "INNER" : "LEFT";
        
        $query = "SELECT COUNT(DISTINCT p.product_id) as total 
                  FROM {$this->table} p
                  {$join_type} JOIN category_items ci ON p.product_id = ci.product_id
                  LEFT JOIN stores s ON p.store_id = s.store_id
                  WHERE p.deleted_at IS NULL";
        
        $params = [];
        
        if (!empty($search)) {
            $query .= " AND (p.product_name ILIKE :search OR s.store_name ILIKE :search)";
            $params[':search'] = "%{$search}%";
        }
        
        if ($category_ids && is_array($category_ids) && count($category_ids) > 0) {
            $placeholders = [];
            foreach ($category_ids as $index => $cat_id) {
                $key = ":category_id_{$index}";
                $placeholders[] = $key;
                $params[$key] = $cat_id;
            }
            $query .= " AND ci.category_id IN (" . implode(', ', $placeholders) . ")";
        }
        
        if ($min_price !== null) {
            $query .= " AND p.price >= :min_price";
            $params[':min_price'] = $min_price;
        }
        
        if ($max_price !== null) {
            $query .= " AND p.price <= :max_price";
            $params[':max_price'] = $max_price;
        }
        
        try {
            $stmt = $this->conn->prepare($query);
            foreach ($params as $key => $value) {
                $stmt->bindValue($key, $value);
            }
            $stmt->execute();
            return $stmt->fetchColumn();
        } catch (\PDOException $e) {
            error_log("Product getCount error: " . $e->getMessage());
            return 0;
        }
    }

    public function getPaginated($page = 1, $limit = 12, $search = '', $category_ids = null, $min_price = null, $max_price = null) {
        $offset = ($page - 1) * $limit;
        
        // Try Elasticsearch first for search queries
        if (!empty($search)) {
            try {
                $searchService = new \App\Services\ProductSearchService();
                if ($searchService->isAvailable()) {
                    $filters = [
                        'from' => $offset,
                        'size' => $limit
                    ];
                    
                    if ($category_ids && is_array($category_ids) && count($category_ids) > 0) {
                        $filters['category_ids'] = $category_ids;
                    }
                    
                    if ($min_price !== null) {
                        $filters['min_price'] = $min_price;
                    }
                    
                    if ($max_price !== null) {
                        $filters['max_price'] = $max_price;
                    }
                    
                    $result = $searchService->search($search, $filters);
                    return $result['products'];
                }
            } catch (\Exception $e) {
                error_log("Elasticsearch search failed, falling back to database: " . $e->getMessage());
            }
        }
        
        // Fallback to database query or when no search term
        // Use INNER JOIN when filtering by category to ensure only products with those categories are returned
        $join_type = ($category_ids && is_array($category_ids) && count($category_ids) > 0) ? "INNER" : "LEFT";
        
        $query = "SELECT DISTINCT p.product_id, p.product_name, p.description, p.price, p.stock, 
                  p.main_image_path, p.created_at, s.store_name, s.store_id,
                  STRING_AGG(DISTINCT c.name, ', ') as categories
                  FROM {$this->table} p
                  {$join_type} JOIN category_items ci ON p.product_id = ci.product_id
                  LEFT JOIN categories c ON ci.category_id = c.category_id
                  LEFT JOIN stores s ON p.store_id = s.store_id
                  WHERE p.deleted_at IS NULL";
        
        $params = [];
        
        if (!empty($search)) {
            $query .= " AND (p.product_name ILIKE :search OR s.store_name ILIKE :search)";
            $params[':search'] = "%{$search}%";
        }
        
        if ($category_ids && is_array($category_ids) && count($category_ids) > 0) {
            $placeholders = [];
            foreach ($category_ids as $index => $cat_id) {
                $key = ":category_id_{$index}";
                $placeholders[] = $key;
                $params[$key] = $cat_id;
            }
            $query .= " AND ci.category_id IN (" . implode(', ', $placeholders) . ")";
        }
        
        if ($min_price !== null) {
            $query .= " AND p.price >= :min_price";
            $params[':min_price'] = $min_price;
        }
        
        if ($max_price !== null) {
            $query .= " AND p.price <= :max_price";
            $params[':max_price'] = $max_price;
        }
        
        $query .= " GROUP BY p.product_id, p.product_name, p.description, p.price, p.stock, 
                    p.main_image_path, p.created_at, s.store_name, s.store_id
                    ORDER BY p.created_at DESC
                    LIMIT :limit OFFSET :offset";
        
        try {
            $stmt = $this->conn->prepare($query);
            foreach ($params as $key => $value) {
                $stmt->bindValue($key, $value);
            }
            $stmt->bindValue(':limit', $limit, \PDO::PARAM_INT);
            $stmt->bindValue(':offset', $offset, \PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetchAll(\PDO::FETCH_ASSOC);
        } catch (\PDOException $e) {
            error_log("Product getPaginated error: " . $e->getMessage());
            return [];
        }
    }

    public function getProductCountByStoreId($store_id) {
        $query = "SELECT COUNT(product_id) as total 
                  FROM " . $this->table . " 
                  WHERE store_id = :store_id AND deleted_at IS NULL";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_id', $store_id, \PDO::PARAM_INT);
        $stmt->execute();
        
        return $stmt->fetchColumn();
    }

    public function getLowStockCountByStoreId($store_id, $threshold = 10) {
        $query = "SELECT COUNT(product_id) as total 
                  FROM " . $this->table . " 
                  WHERE store_id = :store_id AND stock < :threshold AND deleted_at IS NULL";
        
        $stmt = $this->conn->prepare($query);
        $stmt->bindParam(':store_id', $store_id, \PDO::PARAM_INT);
        $stmt->bindParam(':threshold', $threshold, \PDO::PARAM_INT);
        $stmt->execute();
        
        return $stmt->fetchColumn();
    }

    public function getProductsByStoreId($store_id) {
        $query = "
            SELECT 
                p.product_id, p.product_name, p.price, p.stock, p.main_image_path,
                c.name as category_name
            FROM " . $this->table . " p
            LEFT JOIN category_items ci ON p.product_id = ci.product_id
            LEFT JOIN categories c ON ci.category_id = c.category_id
            WHERE p.store_id = :store_id AND p.deleted_at IS NULL
            ORDER BY p.created_at DESC
        ";
        
        try {
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':store_id', $store_id, \PDO::PARAM_INT);
            $stmt->execute();
            return $stmt->fetchAll(\PDO::FETCH_ASSOC);
        } catch (\PDOException $e) {
            error_log("Product getProductsByStoreId error: " . $e->getMessage());
            return [];
        }
    }
}





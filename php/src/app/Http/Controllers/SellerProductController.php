<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Category;
use App\Models\Order;
use App\Models\Auction;
use App\Helpers\Session;
use App\Helpers\Validation;
use App\Helpers\Sanitizer;
use Exception;
use Redis;

class SellerProductController {
    private $validation;
    private $productModel;
    private $orderModel;
    private $auctionModel;
    private $redis;
    private $cacheEnabled = true;

    public function __construct() {
        $this->validation = new Validation();
        $this->productModel = new Product();
        $this->orderModel = new Order();
        $this->auctionModel = new Auction();
        
        try {
            $this->redis = new Redis();
            $this->redis->connect(
                getenv('REDIS_HOST') ?: 'redis',
                getenv('REDIS_PORT') ?: 6379,
                2.0
            );

            $redisPassword = getenv('REDIS_PASSWORD');
            if (!empty($redisPassword)) {
                $this->redis->auth($redisPassword);
            }

            $this->redis->ping();
            error_log("SellerProductController: Redis connected");

        } catch (Exception $e) {
            error_log("SellerProductController: Redis connection failed - " . $e->getMessage());
            $this->cacheEnabled = false;
            $this->redis = null;
        }
    }

    private function invalidateProductCache() {
        if (!$this->cacheEnabled || !$this->redis) return;

        try {
            $iterator = null;
            $pattern = 'products:*';

            do {
                $keys = $this->redis->scan($iterator, $pattern, 100);

                if ($keys !== false && !empty($keys)) {
                    call_user_func_array([$this->redis, 'del'], $keys);
                }

            } while ($iterator > 0);

            error_log("Product cache invalidated");

        } catch (Exception $e) {
            error_log("Cache invalidation failed");
        }
    }

    private function requireSeller() {
        if (!Session::isSeller()) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Forbidden: Seller access required']);
            exit();
        }
        return Session::get('store_id');
    }

    private function handleFileUpload($file, $userId) {
        if (isset($file) && $file['error'] === UPLOAD_ERR_OK) {

            $maxSize = 2 * 1024 * 1024;
            if ($file['size'] > $maxSize) {
                return ['success' => false, 'message' => 'Ukuran file tidak boleh lebih dari 2MB'];
            }

            $validType = \App\Helpers\Sanitizer::validateImageMagicBytes($file['tmp_name']);
            if (!$validType) {
                return ['success' => false, 'message' => 'File harus berupa gambar valid (JPEG, PNG, GIF, WEBP)'];
            }

            $extensionMap = [
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/gif' => 'gif',
                'image/webp' => 'webp'
            ];
            $safeExtension = $extensionMap[$validType] ?? 'jpg';

            $uploadDir = __DIR__ . '/../../../public/uploads/products/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }

            $fileName = 'product_' . uniqid() . '_' . $userId . '_' . time() . '.' . $safeExtension;
            $targetPath = $uploadDir . $fileName;

            if (move_uploaded_file($file['tmp_name'], $targetPath)) {
                chmod($targetPath, 0644);
                return ['success' => true, 'path' => '/uploads/products/' . $fileName];
            } else {
                return ['success' => false, 'message' => 'Gagal menyimpan file'];
            }
        }
        return ['success' => true, 'path' => null]; // Tidak ada file baru
    }

    public function index() {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();

            $search = $_GET['search'] ?? '';
            $category_id = $_GET['category_id'] ?? null;
            $sort = $_GET['sort'] ?? 'created_at_desc';
            
            // Convert single category_id to array format for model
            $category_ids = null;
            if (!empty($category_id)) {
                $category_ids = [$category_id];
            }
            
            $products = $this->productModel->getByStoreId($store_id, $search, $category_ids, null, null, $sort);
            
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $products]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function getCategories() {
        header('Content-Type: application/json');
        try {
            $categoryModel = new Category();
            $categories = $categoryModel->getAll();
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $categories]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function store() {
        header('Content-Type: application/json');

        try {
            $store_id = $this->requireSeller();
            
            $this->validation->validateRequired($_POST['product_name'], 'Nama Produk');
            $this->validation->validateRequired($_POST['description'], 'Deskripsi');
            $this->validation->validateRequired($_POST['price'], 'Harga');
            $this->validation->validateRequired($_POST['stock'], 'Stok');
            
            $category_ids = $_POST['category_ids'] ?? [];
            if (empty($category_ids) || !is_array($category_ids)) {
                $this->validation->validateRequired(null, 'Kategori');
            }
            
            if (!isset($_FILES['main_image']) || $_FILES['main_image']['error'] !== UPLOAD_ERR_OK) {
                $this->validation->validateRequired(null, 'Foto Produk');
            }

            if ($this->validation->hasErrors()) {
                 http_response_code(400);
                 echo json_encode(['success' => false, 'message' => $this->validation->getFirstError(), 'errors' => $this->validation->getErrors()]);
                 return;
            }
            
            $uploadResult = $this->handleFileUpload($_FILES['main_image'], Session::get('user_id'));
            if (!$uploadResult['success']) {
                http_response_code(400);
                echo json_encode($uploadResult);
                return;
            }

            $safeDescription = Sanitizer::sanitizeRichText($_POST['description']);

            $data = [
                'store_id' => $store_id,
                'product_name' => $_POST['product_name'],
                'description' => $safeDescription,
                'price' => (int)$_POST['price'],
                'stock' => (int)$_POST['stock'],
                'main_image_path' => $uploadResult['path']
            ];

            $product_id = $this->productModel->create($data);

            if ($product_id) {
                $this->productModel->setCategories($product_id, $category_ids);
                $this->invalidateProductCache();
                http_response_code(201);
                echo json_encode(['success' => true, 'message' => 'Produk berhasil ditambahkan']);
            } else {
                throw new Exception('Gagal menyimpan produk ke database');
            }

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function update($id) {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();
            
            $this->validation->validateRequired($_POST['product_name'], 'Nama Produk');
            $this->validation->validateRequired($_POST['description'], 'Deskripsi');
            $this->validation->validateRequired($_POST['price'], 'Harga');
            $this->validation->validateRequired($_POST['stock'], 'Stok');
            
            $category_ids = $_POST['category_ids'] ?? [];
            if (empty($category_ids) || !is_array($category_ids)) {
                $this->validation->validateRequired(null, 'Kategori');
            }

            if ($this->validation->hasErrors()) {
                 http_response_code(400);
                 echo json_encode(['success' => false, 'message' => $this->validation->getFirstError(), 'errors' => $this->validation->getErrors()]);
                 return;
            }

            if ($this->auctionModel->hasActiveAuctionByProduct($id)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Tidak dapat mengedit produk yang sedang dilelang']);
                return;
            }
            
            $uploadResult = $this->handleFileUpload($_FILES['main_image'] ?? null, Session::get('user_id'));
            if (!$uploadResult['success']) {
                http_response_code(400);
                echo json_encode($uploadResult);
                return;
            }

            $safeDescription = Sanitizer::sanitizeRichText($_POST['description']);

            $data = [
                'product_name' => $_POST['product_name'],
                'description' => $safeDescription,
                'price' => (int)$_POST['price'],
                'stock' => (int)$_POST['stock']
            ];
            
            if ($uploadResult['path']) {
                $data['main_image_path'] = $uploadResult['path'];
            }

            if ($this->productModel->update($id, $store_id, $data)) {
                $this->productModel->setCategories($id, $category_ids);
                $this->invalidateProductCache();
                http_response_code(200);
                echo json_encode(['success' => true, 'message' => 'Produk berhasil diperbarui']);
            } else {
                throw new Exception('Gagal mengupdate produk');
            }

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    public function destroy($id) {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();

            if ($this->auctionModel->hasActiveAuctionByProduct($id)) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => 'Tidak dapat menghapus produk yang sedang dilelang'
                ]);
                return;
            }
            
            // Check if product has pending orders
            if ($this->orderModel->hasPendingOrdersWithProduct($id)) {
                http_response_code(400);
                echo json_encode([
                    'success' => false, 
                    'message' => 'Tidak dapat menghapus produk yang memiliki pesanan aktif'
                ]);
                return;
            }
            
            if ($this->productModel->softDelete($id, $store_id)) {
                $this->invalidateProductCache();

                http_response_code(200);
                echo json_encode(['success' => true, 'message' => 'Produk berhasil dihapus']);
            } else {
                throw new Exception('Gagal menghapus produk');
            }

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }
}

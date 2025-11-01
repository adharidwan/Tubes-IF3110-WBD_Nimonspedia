<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Category;
use App\Models\Order;
use App\Helpers\Session;
use App\Helpers\Validation;
use App\Helpers\Sanitizer;
use Exception;

class SellerProductController {
    
    private $validation;
    private $productModel;
    private $orderModel;

    public function __construct() {
        $this->validation = new Validation();
        $this->productModel = new Product();
        $this->orderModel = new Order();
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
            // Validasi ukuran file
            $maxSize = 2 * 1024 * 1024; // 2MB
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

    // ambil daftar produk seller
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
    
    //daftar kategori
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

    //Simpan Produk baru
    public function store() {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();
            
            // Validasi data
            $this->validation->validateRequired($_POST['product_name'], 'Nama Produk');
            $this->validation->validateRequired($_POST['description'], 'Deskripsi');
            $this->validation->validateRequired($_POST['category_id'], 'Kategori');
            $this->validation->validateRequired($_POST['price'], 'Harga');
            $this->validation->validateRequired($_POST['stock'], 'Stok');
            // Validasi file (wajib untuk produk baru)
            if (!isset($_FILES['main_image']) || $_FILES['main_image']['error'] !== UPLOAD_ERR_OK) {
                $this->validation->validateRequired(null, 'Foto Produk');
            }

            if ($this->validation->hasErrors()) {
                 http_response_code(400);
                 echo json_encode(['success' => false, 'message' => $this->validation->getFirstError(), 'errors' => $this->validation->getErrors()]);
                 return;
            }
            
            // Handle file upload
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

            // Simpan produk
            $product_id = $this->productModel->create($data);
            if ($product_id) {
                // Set kategori
                $this->productModel->setCategory($product_id, $_POST['category_id']);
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

    // Update Produk
    public function update($id) {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();
            
            // Validasi data
            $this->validation->validateRequired($_POST['product_name'], 'Nama Produk');
            $this->validation->validateRequired($_POST['description'], 'Deskripsi');
            $this->validation->validateRequired($_POST['category_id'], 'Kategori');
            $this->validation->validateRequired($_POST['price'], 'Harga');
            $this->validation->validateRequired($_POST['stock'], 'Stok');

            if ($this->validation->hasErrors()) {
                 http_response_code(400);
                 echo json_encode(['success' => false, 'message' => $this->validation->getFirstError(), 'errors' => $this->validation->getErrors()]);
                 return;
            }
            
            // Handle file upload (jika ada file baru)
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

            // Update produk
            if ($this->productModel->update($id, $store_id, $data)) {
                // Update kategori
                $this->productModel->setCategory($id, $_POST['category_id']);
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

    //Hapus produk
    public function destroy($id) {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();
            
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

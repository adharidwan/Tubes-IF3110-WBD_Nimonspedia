<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\User;
use App\Models\Product;
use App\Helpers\Session;
use App\Helpers\Validation;
use Exception;
use PDO; 
class SellerOrderController {
    
    private $db;
    private $validation;
    private $orderModel;
    private $userModel;
    private $productModel;

    public function __construct() {
        $database = new \Database();
        $this->db = $database->getConnection(); 
        $this->validation = new Validation();
        $this->orderModel = new Order();
        $this->userModel = new User();
        $this->productModel = new Product();
    }

    // Memastikan user adalah seller dan mengembalikan store_id
    private function requireSeller() {
        if (!Session::isSeller()) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Forbidden: Seller access required']);
            exit();
        }
        return Session::get('store_id');
    }

    //Mengambil daftar order seller
    public function index() {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();
            $status = $_GET['status'] ?? '';
            $search = $_GET['search'] ?? '';

            $orders = $this->orderModel->getOrdersByStoreId($store_id, $status, $search);
            
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $orders]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    //Mengambil detail order
    public function show($id) {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();
            $order = $this->orderModel->getOrderDetailsForSeller($id, $store_id);

            if (!$order) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Order tidak ditemukan']);
                return;
            }
            
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $order]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    // menyetujui orderan
    public function approve($id) {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();
            
            // Validasi: Cek apakah order valid dan statusnya 'waiting_approval'
            $order = $this->orderModel->getOrderById($id, $store_id);
            if (!$order || $order['status'] !== 'waiting_approval') {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Order tidak valid atau sudah diproses']);
                return;
            }

            $items = $this->orderModel->getItemsByOrderId($id);
            
            foreach ($items as $item) {
                $reduced = $this->productModel->reduceStock($item['product_id'], $item['quantity']);
                if (!$reduced) {
                    throw new Exception('Gagal mengurangi stok produk');
                }
            }

            // Update status dan set timestamp confirmed_at
            $success = $this->orderModel->updateOrderStatus($id, $store_id, 'approved', 'confirmed_at');

            if ($success) {
                http_response_code(200);
                echo json_encode(['success' => true, 'message' => 'Order berhasil disetujui']);
            } else {
                throw new Exception('Gagal mengupdate status order');
            }

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }

    //Menolak order
    public function reject($id) {
        header('Content-Type: application/json');
        $data = json_decode(file_get_contents("php://input"), true);
        
        $this->validation->validateRequired($data['reason'] ?? null, 'Alasan Penolakan');
        if ($this->validation->hasErrors()) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => $this->validation->getFirstError()]);
            return;
        }
        
        try {
            $store_id = $this->requireSeller();
            $reason = $data['reason'];
            $this->db->beginTransaction();
            $order = $this->orderModel->getOrderById($id, $store_id);
            if (!$order || $order['status'] !== 'waiting_approval') {
                $this->db->rollBack();
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Order tidak valid atau sudah diproses']);
                return;
            }
            $items = $this->orderModel->getItemsByOrderId($id);
            foreach ($items as $item) {
                $this->productModel->adjustStock($item['product_id'], $item['quantity']);
            }
            $this->userModel->adjustBalance($order['buyer_id'], $order['total_price']);
            $this->orderModel->updateOrderStatus($id, $store_id, 'rejected', 'confirmed_at');
            $this->orderModel->setRejectReason($id, $store_id, $reason);
            $this->db->commit();

            http_response_code(200);
            echo json_encode(['success' => true, 'message' => 'Order berhasil ditolak. Stok dan saldo buyer telah dikembalikan.']);

        } catch (Exception $e) {
            $this->db->rollBack(); // Batalkan semua jika ada error
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => 'Gagal menolak order: ' . $e->getMessage()]);
        }
    }
// Ubah status 'on_delivery', simpan delivery_time
    public function ship($id) {
        header('Content-Type: application/json');
        $data = json_decode(file_get_contents("php://input"), true);

        $this->validation->validateRequired($data['delivery_time'] ?? null, 'Estimasi Waktu Tiba');
        if ($this->validation->hasErrors()) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => $this->validation->getFirstError()]);
            return;
        }

        try {
            $store_id = $this->requireSeller();
            $delivery_time = $data['delivery_time']; // Format YYYY-MM-DD

            // Validasi: Cek apakah order valid dan statusnya 'approved'
            $order = $this->orderModel->getOrderById($id, $store_id);
            if (!$order || $order['status'] !== 'approved') {
                http_response_code(400);
                echo json_encode(['success' => false, 'message' => 'Order tidak valid atau belum disetujui']);
                return;
            }

            // Update status ke 'on_delivery'
            $this->orderModel->updateOrderStatus($id, $store_id, 'on_delivery');
            
            // Set waktu pengiriman
            $this->orderModel->setDeliveryTime($id, $store_id, $delivery_time);

            http_response_code(200);
            echo json_encode(['success' => true, 'message' => 'Order telah dikirim']);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }
}

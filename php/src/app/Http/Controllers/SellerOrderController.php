<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\User;
use App\Models\Product;
use App\Models\Store;
use App\Helpers\Session;
use App\Helpers\Validation;
use App\Helpers\PushNotifier;
use Exception;
use PDO; 
class SellerOrderController {
    
    private $db;
    private $validation;
    private $orderModel;
    private $userModel;
    private $productModel;
    private $storeModel;

    public function __construct() {
        $database = new \Database();
        $this->db = $database->getConnection(); 
        $this->validation = new Validation();
        $this->orderModel = new Order();
        $this->userModel = new User();
        $this->productModel = new Product();
        $this->storeModel = new Store();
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
            
            $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
            $limit = isset($_GET['limit']) ? intval($_GET['limit']) : 12;
            
            if (!in_array($limit, [4, 8, 12, 20])) {
                $limit = 12;
            }
            
            $status = $_GET['status'] ?? '';
            $search = $_GET['search'] ?? '';

            $totalCount = $this->orderModel->getOrderCountByStoreId($store_id, $status, $search);
            $totalPages = ceil($totalCount / $limit);
            
            $orders = $this->orderModel->getOrdersByStoreIdPaginated($store_id, $page, $limit, $status, $search);
            
            http_response_code(200);
            echo json_encode([
                'success' => true, 
                'data' => $orders,
                'pagination' => [
                    'current_page' => $page,
                    'per_page' => $limit,
                    'total' => $totalCount,
                    'total_pages' => $totalPages,
                    'has_prev' => $page > 1,
                    'has_next' => $page < $totalPages
                ]
            ]);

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

                // Push notification to buyer
                PushNotifier::send(
                    $order['buyer_id'],
                    [
                        'title' => "Pesanan #{$id} disetujui",
                        'body' => 'Seller telah menyetujui pesananmu, cek detailnya sekarang.',
                        'url' => '/buyer/orders',
                        'tag' => "order-{$id}-approved",
                        'data' => [
                            'type' => 'order',
                            'status' => 'approved',
                            'order_id' => (int) $id
                        ]
                    ],
                    'order'
                );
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
            
            // Refund: Total price + admin fee (1%)
            $adminFee = (int)ceil($order['total_price'] * 0.01);
            $refundAmount = $order['total_price'] + $adminFee;
            $this->userModel->adjustBalance($order['buyer_id'], $refundAmount);
            
            $this->orderModel->updateOrderStatus($id, $store_id, 'rejected', 'confirmed_at');
            $this->orderModel->setRejectReason($id, $store_id, $reason);
            $this->db->commit();

            http_response_code(200);
            echo json_encode(['success' => true, 'message' => 'Order berhasil ditolak. Stok dan saldo buyer (termasuk admin fee) telah dikembalikan.']);

            // Push notification to buyer
            PushNotifier::send(
                $order['buyer_id'],
                [
                    'title' => "Pesanan #{$id} ditolak",
                    'body' => "Pesananmu ditolak. Alasan: {$reason}",
                    'url' => '/buyer/orders',
                    'tag' => "order-{$id}-rejected",
                    'data' => [
                        'type' => 'order',
                        'status' => 'rejected',
                        'order_id' => (int) $id
                    ]
                ],
                'order'
            );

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

            // Push notification to buyer
            PushNotifier::send(
                $order['buyer_id'],
                [
                    'title' => "Pesanan #{$id} dikirim",
                    'body' => "Pesananmu sedang dikirim. Estimasi sampai: {$delivery_time}",
                    'url' => '/buyer/orders',
                    'tag' => "order-{$id}-on_delivery",
                    'data' => [
                        'type' => 'order',
                        'status' => 'on_delivery',
                        'order_id' => (int) $id
                    ]
                ],
                'order'
            );

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'message' => $e->getMessage()]);
        }
    }
}

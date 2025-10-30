<?php

namespace App\Http\Controllers;

use App\Models\Store;
use App\Models\Product;
use App\Models\Order;
use App\Helpers\Session;
use Exception;

class SellerController {

    private function requireSeller() {
        if (!Session::isSeller()) {
            http_response_code(403);
            echo json_encode(['success' => false, 'message' => 'Forbidden: Seller access required']);
            exit();
        }
        return Session::get('store_id');
    }


    //Ambil data store dan statistik dashboard
    public function getDashboardData() {
        header('Content-Type: application/json');
        try {
            $store_id = $this->requireSeller();

            //Ambil Info Toko
            $storeModel = new Store();
            $storeModel->getById($store_id); // Method getById sudah ada di Store.php

            //Ambil Statistik
            $productModel = new Product();
            $orderModel = new Order();

            $totalProducts = $productModel->getStoreProductCount($store_id);
            $lowStockProducts = $productModel->getLowStockCount($store_id, 10); // Sesuai spek < 10
            $pendingOrders = $orderModel->getStoreOrderCountByStatus($store_id, 'waiting_approval');
            $totalRevenue = $orderModel->getTotalRevenue($store_id);

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => [
                    'store_info' => [
                        'store_name' => $storeModel->store_name,
                        'balance' => $storeModel->balance,
                        'store_logo_path' => $storeModel->store_logo_path
                    ],
                    'stats' => [
                        'total_products' => $totalProducts,
                        'pending_orders' => $pendingOrders,
                        'low_stock' => $lowStockProducts,
                        'total_revenue' => $totalRevenue ?? 0 // Handle jika null
                    ]
                ]
            ]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'An error occurred: ' . $e->getMessage()
            ]);
        }
    }
}
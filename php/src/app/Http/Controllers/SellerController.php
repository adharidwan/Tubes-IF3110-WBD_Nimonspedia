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
            $storeFound = $storeModel->getById($store_id);
            
            if (!$storeFound) {
                http_response_code(404);
                echo json_encode([
                    'success' => false,
                    'message' => 'Store not found'
                ]);
                return;
            }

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
                        'store_name' => $storeModel->store_name ?? '',
                        'balance' => (int)($storeModel->balance ?? 0),
                        'store_logo_path' => $storeModel->store_logo_path ?? '',
                        'store_description' => $storeModel->store_description ?? ''
                    ],
                    'stats' => [
                        'total_products' => (int)$totalProducts,
                        'pending_orders' => (int)$pendingOrders,
                        'low_stock' => (int)$lowStockProducts,
                        'total_revenue' => (int)($totalRevenue ?? 0)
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
<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Product;
use App\Models\Store;
use App\Helpers\Session;
use Exception;

class SellerExportController {
    
    private $db;
    private $orderModel;
    private $productModel;
    private $storeModel;

    public function __construct() {
        $database = new \Database();
        $this->db = $database->getConnection();
        $this->orderModel = new Order();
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

    public function exportPerformanceData() {
        try {
            $store_id = $this->requireSeller();
            
            // Get store information
            $store = $this->storeModel->getStoreById($store_id);
            if (!$store) {
                throw new Exception('Store not found');
            }

            // Set CSV headers
            header('Content-Type: text/csv; charset=utf-8');
            header('Content-Disposition: attachment; filename="store_performance_' . date('Y-m-d_His') . '.csv"');
            header('Pragma: no-cache');
            header('Expires: 0');

            // Open output stream
            $output = fopen('php://output', 'w');
            
            // Add BOM for UTF-8 Excel compatibility
            fprintf($output, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($output, ['=== RINGKASAN TOKO ===']);
            fputcsv($output, ['Nama Toko', $store['store_name']]);
            fputcsv($output, ['Saldo Toko', 'Rp ' . number_format($store['balance'], 0, ',', '.')]);
            fputcsv($output, ['Tanggal Export', date('d F Y H:i:s')]);
            fputcsv($output, []);

            fputcsv($output, ['=== METRIK PERFORMA ===']);
            
            $totalProducts = $this->productModel->getProductCountByStoreId($store_id);
            $lowStockProducts = $this->productModel->getLowStockCountByStoreId($store_id, 10);
            $pendingOrders = $this->orderModel->getStoreOrderCountByStatus($store_id, 'waiting_approval');
            $totalRevenue = $this->orderModel->getTotalRevenue($store_id) ?? 0;
            
            fputcsv($output, ['Total Produk Unik', $totalProducts]);
            fputcsv($output, ['Produk Stok Menipis (<10)', $lowStockProducts]);
            fputcsv($output, ['Pesanan Pending', $pendingOrders]);
            fputcsv($output, ['Total Pendapatan (Completed)', 'Rp ' . number_format($totalRevenue, 0, ',', '.')]);
            fputcsv($output, []);

            fputcsv($output, ['=== STATISTIK PESANAN ===']);
            fputcsv($output, ['Status', 'Jumlah']);
            
            $statuses = ['waiting_approval', 'approved', 'on_delivery', 'received', 'rejected'];
            foreach ($statuses as $status) {
                $count = $this->orderModel->getStoreOrderCountByStatus($store_id, $status);
                $statusLabel = str_replace('_', ' ', ucwords($status));
                fputcsv($output, [$statusLabel, $count]);
            }
            fputcsv($output, []);

            fputcsv($output, ['=== INVENTORI PRODUK ===']);
            fputcsv($output, ['ID', 'Nama Produk', 'Kategori', 'Harga', 'Stok', 'Status']);
            
            $products = $this->productModel->getProductsByStoreId($store_id);
            foreach ($products as $product) {
                fputcsv($output, [
                    $product['product_id'],
                    $product['product_name'],
                    $product['category_name'] ?? 'N/A',
                    'Rp ' . number_format($product['price'], 0, ',', '.'),
                    $product['stock'],
                    $product['stock'] < 10 ? 'Stok Menipis' : ($product['stock'] == 0 ? 'Habis' : 'Normal')
                ]);
            }
            fputcsv($output, []);

            fputcsv($output, ['=== PERFORMA PENJUALAN PER PRODUK ===']);
            fputcsv($output, ['Nama Produk', 'Total Terjual', 'Total Pendapatan']);
            
            $salesData = $this->getProductSalesData($store_id);
            foreach ($salesData as $sale) {
                fputcsv($output, [
                    $sale['product_name'],
                    $sale['total_quantity'],
                    'Rp ' . number_format($sale['total_revenue'], 0, ',', '.')
                ]);
            }
            fputcsv($output, []);

            fputcsv($output, ['=== PESANAN TERBARU (50 Terakhir) ===']);
            fputcsv($output, ['Order ID', 'Tanggal', 'Pembeli', 'Total', 'Status', 'Tanggal Konfirmasi', 'Estimasi Tiba']);
            
            $orders = $this->orderModel->getOrdersByStoreIdPaginated($store_id, 1, 50);
            foreach ($orders as $order) {
                fputcsv($output, [
                    $order['order_id'],
                    date('d/m/Y H:i', strtotime($order['created_at'])),
                    $order['buyer_name'],
                    'Rp ' . number_format($order['total_price'], 0, ',', '.'),
                    str_replace('_', ' ', ucwords($order['status'])),
                    $order['confirmed_at'] ?? '-',
                    $order['delivery_time'] ?? '-'
                ]);
            }
            fputcsv($output, []);

            fputcsv($output, ['=== PRODUK TERLARIS (Top 10) ===']);
            fputcsv($output, ['Ranking', 'Nama Produk', 'Total Terjual', 'Total Pendapatan']);
            
            $topProducts = $this->getTopSellingProducts($store_id, 10);
            $rank = 1;
            foreach ($topProducts as $product) {
                fputcsv($output, [
                    $rank++,
                    $product['product_name'],
                    $product['total_quantity'],
                    'Rp ' . number_format($product['total_revenue'], 0, ',', '.')
                ]);
            }
            fputcsv($output, []);

            fputcsv($output, ['=== TREN PENDAPATAN BULANAN (6 Bulan Terakhir) ===']);
            fputcsv($output, ['Bulan', 'Total Pesanan', 'Total Pendapatan']);
            
            $monthlyRevenue = $this->getMonthlyRevenue($store_id, 6);
            foreach ($monthlyRevenue as $month) {
                fputcsv($output, [
                    $month['month_name'],
                    $month['total_orders'],
                    'Rp ' . number_format($month['total_revenue'], 0, ',', '.')
                ]);
            }

            fclose($output);
            exit();

        } catch (Exception $e) {
            http_response_code(500);
            echo 'Error generating export: ' . $e->getMessage();
            exit();
        }
    }

    /**
     * Get product sales data
     */
    private function getProductSalesData($store_id) {
        $query = "
            SELECT 
                p.product_name,
                COALESCE(SUM(oi.quantity), 0) as total_quantity,
                COALESCE(SUM(oi.subtotal), 0) as total_revenue
            FROM products p
            LEFT JOIN order_items oi ON p.product_id = oi.product_id
            LEFT JOIN orders o ON oi.order_id = o.order_id AND o.status = 'received'
            WHERE p.store_id = :store_id
            GROUP BY p.product_id, p.product_name
            ORDER BY total_quantity DESC
        ";
        
        $stmt = $this->db->prepare($query);
        $stmt->execute([':store_id' => $store_id]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Get top selling products
     */
    private function getTopSellingProducts($store_id, $limit = 10) {
        $query = "
            SELECT 
                p.product_name,
                SUM(oi.quantity) as total_quantity,
                SUM(oi.subtotal) as total_revenue
            FROM order_items oi
            JOIN products p ON oi.product_id = p.product_id
            JOIN orders o ON oi.order_id = o.order_id
            WHERE p.store_id = :store_id AND o.status = 'received'
            GROUP BY p.product_id, p.product_name
            ORDER BY total_quantity DESC
            LIMIT :limit
        ";
        
        $stmt = $this->db->prepare($query);
        $stmt->bindValue(':store_id', $store_id, \PDO::PARAM_INT);
        $stmt->bindValue(':limit', $limit, \PDO::PARAM_INT);
        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    /**
     * Get monthly revenue trend
     */
    private function getMonthlyRevenue($store_id, $months = 6) {
        $query = "
            SELECT 
                TO_CHAR(o.created_at, 'YYYY-MM') as month,
                TO_CHAR(o.created_at, 'Month YYYY') as month_name,
                COUNT(o.order_id) as total_orders,
                COALESCE(SUM(o.total_price), 0) as total_revenue
            FROM orders o
            WHERE o.store_id = :store_id 
                AND o.status = 'received'
                AND o.created_at >= CURRENT_DATE - INTERVAL '6 months'
            GROUP BY TO_CHAR(o.created_at, 'YYYY-MM'), TO_CHAR(o.created_at, 'Month YYYY')
            ORDER BY month DESC
        ";
        
        $stmt = $this->db->prepare($query);
        $stmt->execute([':store_id' => $store_id]);
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}

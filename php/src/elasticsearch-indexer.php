#!/usr/bin/env php
<?php
/**
 * Elasticsearch Product Indexer CLI Tool
 * Usage: php elasticsearch-indexer.php [command]
 * 
 * Commands:
 *   init     - Initialize Elasticsearch index with mappings
 *   sync     - Sync all products from database to Elasticsearch
 *   status   - Check Elasticsearch connection status
 *   count    - Show document count in Elasticsearch
 */

// Set up autoloading
require_once __DIR__ . '/bootstrap/app.php';

use App\Services\ProductSearchService;
use App\Models\Product;

// Colors for terminal output
class TerminalColor {
    public static $GREEN = "\033[0;32m";
    public static $RED = "\033[0;31m";
    public static $YELLOW = "\033[1;33m";
    public static $BLUE = "\033[0;34m";
    public static $NC = "\033[0m"; // No Color
}

function success($message) {
    echo TerminalColor::$GREEN . "[OK] " . $message . TerminalColor::$NC . "\n";
}

function error($message) {
    echo TerminalColor::$RED . "[ERROR] " . $message . TerminalColor::$NC . "\n";
}

function info($message) {
    echo TerminalColor::$BLUE . "[INFO] " . $message . TerminalColor::$NC . "\n";
}

function warning($message) {
    echo TerminalColor::$YELLOW . "[WARNING] " . $message . TerminalColor::$NC . "\n";
}

function showUsage() {
    echo "\n";
    echo "Elasticsearch Product Indexer\n";
    echo "=============================\n\n";
    echo "Usage: php elasticsearch-indexer.php [command]\n\n";
    echo "Commands:\n";
    echo "  init     Initialize Elasticsearch index with mappings\n";
    echo "  sync     Sync all products from database to Elasticsearch\n";
    echo "  status   Check Elasticsearch connection status\n";
    echo "  count    Show document count in Elasticsearch\n";
    echo "  help     Show this help message\n\n";
}

// Parse command line arguments
$command = $argv[1] ?? 'help';

try {
    $searchService = new ProductSearchService();
    $productModel = new Product();
    
    switch ($command) {
        case 'status':
            info("Checking Elasticsearch connection...");
            if ($searchService->isAvailable()) {
                success("Elasticsearch is available and running!");
            } else {
                error("Elasticsearch is not available. Make sure the container is running.");
                exit(1);
            }
            break;
            
        case 'init':
            info("Initializing Elasticsearch index...");
            
            if (!$searchService->isAvailable()) {
                error("Elasticsearch is not available. Please start the Elasticsearch container first.");
                exit(1);
            }
            
            $result = $searchService->initializeIndex();
            
            if (isset($result['acknowledged']) && $result['acknowledged']) {
                success("Elasticsearch index initialized successfully!");
                info("Index name: products");
                info("Mappings and analyzers configured.");
            } else {
                error("Failed to initialize Elasticsearch index.");
                exit(1);
            }
            break;
            
        case 'sync':
            info("Starting product synchronization...");
            
            if (!$searchService->isAvailable()) {
                error("Elasticsearch is not available. Please start the Elasticsearch container first.");
                exit(1);
            }
            
            // Get all products from database
            info("Fetching products from database...");
            $query = "
                SELECT DISTINCT 
                    p.product_id, p.product_name, p.description, p.price, p.stock, 
                    p.main_image_path, p.created_at, s.store_name, s.store_id,
                    STRING_AGG(DISTINCT c.name, ', ') as categories
                FROM products p
                LEFT JOIN stores s ON p.store_id = s.store_id
                LEFT JOIN category_items ci ON p.product_id = ci.product_id
                LEFT JOIN categories c ON ci.category_id = c.category_id
                WHERE p.deleted_at IS NULL
                GROUP BY p.product_id, p.product_name, p.description, p.price, p.stock, 
                         p.main_image_path, p.created_at, s.store_name, s.store_id
            ";
            
            $database = new Database();
            $conn = $database->getConnection();
            $stmt = $conn->prepare($query);
            $stmt->execute();
            $products = $stmt->fetchAll(\PDO::FETCH_ASSOC);
            
            $totalProducts = count($products);
            info("Found {$totalProducts} products to index.");
            
            if ($totalProducts === 0) {
                warning("No products found in database. Nothing to sync.");
                exit(0);
            }
            
            // Bulk index products
            info("Indexing products in Elasticsearch...");
            $result = $searchService->bulkIndexProducts($products);
            
            if ($result['success']) {
                success("Successfully indexed {$result['indexed']} products!");
                
                // Verify count
                sleep(1); // Wait for Elasticsearch to finish indexing
                $count = $searchService->count();
                info("Total documents in Elasticsearch: {$count}");
            } else {
                error("Failed to index products.");
                if (isset($result['errors']) && $result['errors']) {
                    warning("Some errors occurred during indexing. Check logs for details.");
                }
                if (isset($result['response'])) {
                    warning("Response: " . json_encode($result['response']));
                }
                exit(1);
            }
            break;
            
        case 'count':
            if (!$searchService->isAvailable()) {
                error("Elasticsearch is not available.");
                exit(1);
            }
            
            $count = $searchService->count();
            info("Total products in Elasticsearch: {$count}");
            break;
            
        case 'help':
        default:
            showUsage();
            break;
    }
    
} catch (Exception $e) {
    error("Error: " . $e->getMessage());
    error("Stack trace: " . $e->getTraceAsString());
    exit(1);
}

echo "\n";
exit(0);

<?php

require_once __DIR__ . '/../../config/database.php';

class DatabaseSeeder {
    private $conn;
    
    private $firstNames = ['Budi', 'Ani', 'Citra', 'Doni', 'Eka', 'Fani', 'Gita', 'Hadi', 'Indah', 'Joko', 'Kartika', 'Lukman', 'Maya', 'Niko', 'Olivia', 'Putra', 'Qori', 'Rina', 'Sari', 'Tono'];
    private $lastNames = ['Santoso', 'Wijaya', 'Kusuma', 'Pratama', 'Saputra', 'Wati', 'Hidayat', 'Sari', 'Putri', 'Nugroho', 'Lestari', 'Firmansyah', 'Rahayu', 'Setiawan', 'Anggraini'];
    private $streets = ['Jl. Sudirman', 'Jl. Gatot Subroto', 'Jl. Thamrin', 'Jl. Diponegoro', 'Jl. Ahmad Yani', 'Jl. Veteran', 'Jl. Merdeka', 'Jl. Ganesha', 'Jl. Dago', 'Jl. Cihampelas'];
    private $cities = ['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Semarang', 'Medan', 'Makassar', 'Denpasar', 'Palembang', 'Malang'];
    private $companyTypes = ['Tech', 'Fashion', 'Food', 'Beauty', 'Sport', 'Book', 'Home', 'Auto', 'Gadget', 'Health'];
    private $companyNames = ['Prima', 'Jaya', 'Makmur', 'Sejahtera', 'Sentosa', 'Abadi', 'Berkah', 'Cahaya', 'Delta', 'Express'];
    
    public function __construct() {
        $database = new Database();
        $this->conn = $database->getConnection();
    }
    
    private function randomName() {
        return $this->firstNames[array_rand($this->firstNames)] . ' ' . $this->lastNames[array_rand($this->lastNames)];
    }
    
    private function randomAddress() {
        $number = rand(1, 999);
        $street = $this->streets[array_rand($this->streets)];
        $city = $this->cities[array_rand($this->cities)];
        return "{$street} No. {$number}, {$city}";
    }
    
    private function randomCompany() {
        return $this->companyNames[array_rand($this->companyNames)] . ' ' . $this->companyTypes[array_rand($this->companyTypes)];
    }
    
    private function randomParagraph($sentences = 3) {
        $paragraphs = [
            'Produk berkualitas tinggi dengan harga terjangkau untuk semua kalangan.',
            'Kami menyediakan berbagai pilihan produk sesuai kebutuhan Anda.',
            'Kepuasan pelanggan adalah prioritas utama kami.',
            'Produk original dengan garansi resmi dari distributor.',
            'Proses pengiriman cepat dan aman ke seluruh Indonesia.',
            'Dapatkan penawaran menarik dan diskon spesial setiap harinya.',
            'Kualitas terjamin dengan sertifikasi internasional.',
            'Produk ramah lingkungan dan sustainable.',
            'Pelayanan customer service 24/7 siap membantu Anda.',
            'Sistem pembayaran yang mudah dan aman.'
        ];
        
        $selected = [];
        for ($i = 0; $i < $sentences; $i++) {
            $selected[] = $paragraphs[array_rand($paragraphs)];
        }
        return implode(' ', $selected);
    }
    
    private function randomWord() {
        $words = ['Pro', 'Max', 'Plus', 'Premium', 'Deluxe', 'Elite', 'Special', 'Limited', 'Original', 'New', 'Best', 'Super', 'Ultra', 'Mega', 'Extra'];
        return $words[array_rand($words)];
    }

    private function truncateTables() {
        echo "[TRUNCATE] Clearing existing data...\n";
        
        // Disable foreign key checks temporarily
        $this->conn->exec("SET session_replication_role = 'replica';");
        
        $tables = [
            'auction_bids',
            'auctions',
            'order_items',
            'orders',
            'cart_items',
            'category_items',
            'products',
            'categories',
            'stores',
            'users',
            'user_feature_access',
            'chat_messages',
            'chat_rooms'
        ];
        
        foreach ($tables as $table) {
            $this->conn->exec("TRUNCATE TABLE $table RESTART IDENTITY CASCADE;");
        }
        
        // Re-enable foreign key checks
        $this->conn->exec("SET session_replication_role = 'origin';");
        
        echo "[TRUNCATE] Tables cleared successfully!\n\n";
    }

    private function seedFeatureFlags() {
        echo "[FEATURE FLAGS] Seeding global feature flags...\n";
        $sql = "
            INSERT INTO user_feature_access (user_id, feature_name, is_enabled, reason) VALUES
                (NULL, 'checkout_enabled', TRUE, NULL),
                (NULL, 'chat_enabled', TRUE, NULL),
                (NULL, 'auction_enabled', TRUE, NULL)
            ON CONFLICT (user_id, feature_name) DO NOTHING;
        ";
        $this->conn->exec($sql);
        echo "[FEATURE FLAGS] Done.\n";
    }

    public function run() {
        echo "[SEEDING] Starting database seeding...\n\n";

        try {
            $this->conn->beginTransaction();
            
            $this->truncateTables();
            $this->seedFeatureFlags();

            $userIds = $this->seedUsers(20);
            $storeIds = $this->seedStores($userIds['sellers']);
            $categoryIds = $this->seedCategories();
            $productIds = $this->seedProducts($storeIds, 100);
            $this->seedCategoryItems($productIds, $categoryIds);
            $this->seedCartItems($userIds['buyers'], $productIds);
            $this->seedOrders($userIds['buyers'], $storeIds, $productIds);
            $this->seedAuctions($productIds, $userIds['buyers']);

            $this->conn->commit();
            echo "\n[SUCCESS] Database seeding completed successfully!\n";

        } catch (Exception $e) {
            $this->conn->rollBack();
            echo "\n[ERROR] Error seeding database: " . $e->getMessage() . "\n";
            echo $e->getTraceAsString() . "\n";
        }
    }

    private function seedUsers($count) {
        echo "[USERS] Seeding users...\n";
        $buyerIds = [];
        $sellerIds = [];

        for ($i = 0; $i < $count / 2; $i++) {
            $query = "INSERT INTO users (email, password, role, name, address, balance) 
                      VALUES (:email, :password, 'BUYER', :name, :address, :balance) 
                      RETURNING user_id";
            
            $stmt = $this->conn->prepare($query);
            $email = "buyer" . ($i + 1) . "@test.com";
            $password = password_hash('Password123!', PASSWORD_BCRYPT);
            $name = $this->randomName();
            $address = $this->randomAddress();
            $balance = rand(100000, 10000000);

            $stmt->bindParam(':email', $email);
            $stmt->bindParam(':password', $password);
            $stmt->bindParam(':name', $name);
            $stmt->bindParam(':address', $address);
            $stmt->bindParam(':balance', $balance);
            $stmt->execute();

            $buyerIds[] = $stmt->fetchColumn();
            echo "  [OK] Created buyer: {$email}\n";
        }

        for ($i = 0; $i < $count / 2; $i++) {
            $query = "INSERT INTO users (email, password, role, name, address, balance) 
                      VALUES (:email, :password, 'SELLER', :name, :address, 0) 
                      RETURNING user_id";
            
            $stmt = $this->conn->prepare($query);
            $email = "seller" . ($i + 1) . "@test.com";
            $password = password_hash('Password123!', PASSWORD_BCRYPT);
            $name = $this->randomName();
            $address = $this->randomAddress();

            $stmt->bindParam(':email', $email);
            $stmt->bindParam(':password', $password);
            $stmt->bindParam(':name', $name);
            $stmt->bindParam(':address', $address);
            $stmt->execute();

            $sellerIds[] = $stmt->fetchColumn();
            echo "  [OK] Created seller: {$email}\n";
        }

        return ['buyers' => $buyerIds, 'sellers' => $sellerIds];
    }

    private function seedStores($sellerIds) {
        echo "\n[STORES] Seeding stores...\n";
        $storeIds = [];
        $counter = 1;

        foreach ($sellerIds as $sellerId) {
            $query = "INSERT INTO stores (user_id, store_name, store_description, balance) 
                      VALUES (:user_id, :store_name, :store_description, :balance) 
                      RETURNING store_id";
            
            $stmt = $this->conn->prepare($query);
            $storeName = $this->randomCompany() . " Store #" . $counter;
            $storeDescription = $this->randomParagraph(3);
            $balance = rand(0, 5000000);

            $stmt->bindParam(':user_id', $sellerId);
            $stmt->bindParam(':store_name', $storeName);
            $stmt->bindParam(':store_description', $storeDescription);
            $stmt->bindParam(':balance', $balance);
            $stmt->execute();

            $storeIds[] = $stmt->fetchColumn();
            echo "  [OK] Created store: {$storeName}\n";
            $counter++;
        }

        return $storeIds;
    }

    private function seedCategories() {
        echo "\n[CATEGORIES] Seeding categories...\n";
        $categories = [
            'Elektronik',
            'Fashion Pria',
            'Fashion Wanita',
            'Makanan & Minuman',
            'Kesehatan & Kecantikan',
            'Olahraga',
            'Hobi & Koleksi',
            'Buku & Alat Tulis',
            'Rumah Tangga',
            'Otomotif'
        ];

        $categoryIds = [];

        foreach ($categories as $category) {
            $query = "INSERT INTO categories (name) VALUES (:name) 
                      ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
                      RETURNING category_id";
            
            $stmt = $this->conn->prepare($query);
            $stmt->bindParam(':name', $category);
            $stmt->execute();

            $categoryIds[] = $stmt->fetchColumn();
            echo "  [OK] Created category: {$category}\n";
        }

        return $categoryIds;
    }

    private function seedProducts($storeIds, $count) {
        echo "\n[PRODUCTS] Seeding products...\n";
        $productIds = [];

        $productNames = [
            'Laptop Gaming', 'Smartphone', 'Headphone Wireless', 'Smartwatch',
            'Kemeja Casual', 'Jaket Denim', 'Celana Jeans', 'Sepatu Sneakers',
            'Dress Wanita', 'Tas Kulit', 'Kopi Arabica', 'Coklat Premium',
            'Vitamin C', 'Serum Wajah', 'Masker Wajah', 'Parfum',
            'Raket Badminton', 'Bola Sepak', 'Yoga Mat', 'Dumbell',
            'Action Figure', 'Novel Bestseller', 'Pensil Warna', 'Buku Tulis',
            'Blender', 'Vacuum Cleaner', 'Rice Cooker', 'Microwave',
            'Helm Motor', 'Ban Mobil', 'Oli Mesin', 'Car Polish'
        ];

        for ($i = 0; $i < $count; $i++) {
            $query = "INSERT INTO products (store_id, product_name, description, price, stock, main_image_path) 
                      VALUES (:store_id, :product_name, :description, :price, :stock, :main_image_path) 
                      RETURNING product_id";
            
            $stmt = $this->conn->prepare($query);
            $storeId = $storeIds[array_rand($storeIds)];
            $productName = $productNames[array_rand($productNames)] . " " . $this->randomWord();
            $description = "<p>" . $this->randomParagraph(5) . "</p>";
            $price = rand(10000, 10000000);
            $stock = rand(0, 500);
            $mainImagePath = "/image/logo.png";

            $stmt->bindParam(':store_id', $storeId);
            $stmt->bindParam(':product_name', $productName);
            $stmt->bindParam(':description', $description);
            $stmt->bindParam(':price', $price);
            $stmt->bindParam(':stock', $stock);
            $stmt->bindParam(':main_image_path', $mainImagePath);
            $stmt->execute();

            $productIds[] = $stmt->fetchColumn();
            
            $current = $i + 1;
            if ($current % 20 == 0) {
                echo "  [OK] Created {$current} products...\n";
            }
        }

        echo "  [OK] Created total {$count} products\n";
        return $productIds;
    }

    private function seedCategoryItems($productIds, $categoryIds) {
        echo "\n[CATEGORY ITEMS] Seeding category items...\n";
        $count = 0;

        foreach ($productIds as $productId) {
            $numCategories = rand(1, 3);
            $selectedCategories = array_rand(array_flip($categoryIds), $numCategories);
            
            if (!is_array($selectedCategories)) {
                $selectedCategories = [$selectedCategories];
            }

            foreach ($selectedCategories as $categoryId) {
                $query = "INSERT INTO category_items (product_id, category_id) 
                          VALUES (:product_id, :category_id)
                          ON CONFLICT DO NOTHING";
                
                $stmt = $this->conn->prepare($query);
                $stmt->bindParam(':product_id', $productId);
                $stmt->bindParam(':category_id', $categoryId);
                $stmt->execute();
                $count++;
            }
        }

        echo "  [OK] Created {$count} category items\n";
    }

    private function seedCartItems($buyerIds, $productIds) {
        echo "\n[CART] Seeding cart items...\n";
        $count = 0;

        foreach ($buyerIds as $buyerId) {
            $numItems = rand(3, 8);
            $selectedProducts = array_rand(array_flip($productIds), $numItems);
            
            if (!is_array($selectedProducts)) {
                $selectedProducts = [$selectedProducts];
            }

            foreach ($selectedProducts as $productId) {
                $query = "INSERT INTO cart_items (buyer_id, product_id, quantity) 
                          VALUES (:buyer_id, :product_id, :quantity)
                          ON CONFLICT DO NOTHING";
                
                $stmt = $this->conn->prepare($query);
                $quantity = rand(1, 5);
                
                $stmt->bindParam(':buyer_id', $buyerId);
                $stmt->bindParam(':product_id', $productId);
                $stmt->bindParam(':quantity', $quantity);
                $stmt->execute();
                $count++;
            }
        }

        echo "  [OK] Created {$count} cart items\n";
    }

    private function seedOrders($buyerIds, $storeIds, $productIds) {
        echo "\n[ORDERS] Seeding orders...\n";
        $statuses = ['waiting_approval', 'approved', 'rejected', 'on_delivery', 'received'];
        $orderCount = 0;
        $orderItemCount = 0;

        foreach ($buyerIds as $buyerId) {
            $numOrders = rand(2, 4);

            for ($i = 0; $i < $numOrders; $i++) {
                $storeId = $storeIds[array_rand($storeIds)];
                $status = $statuses[array_rand($statuses)];
                
                $numItems = rand(1, 5);
                $selectedProducts = array_rand(array_flip($productIds), $numItems);
                if (!is_array($selectedProducts)) {
                    $selectedProducts = [$selectedProducts];
                }

                $totalPrice = 0;
                $orderItems = [];

                foreach ($selectedProducts as $productId) {
                    $priceQuery = "SELECT price FROM products WHERE product_id = :product_id";
                    $priceStmt = $this->conn->prepare($priceQuery);
                    $priceStmt->bindParam(':product_id', $productId);
                    $priceStmt->execute();
                    $price = $priceStmt->fetchColumn();

                    $quantity = rand(1, 3);
                    $subtotal = $price * $quantity;
                    $totalPrice += $subtotal;

                    $orderItems[] = [
                        'product_id' => $productId,
                        'quantity' => $quantity,
                        'price_at_order' => $price,
                        'subtotal' => $subtotal
                    ];
                }

                $orderQuery = "INSERT INTO orders (buyer_id, store_id, total_price, shipping_address, status, delivery_time) 
                               VALUES (:buyer_id, :store_id, :total_price, :shipping_address, :status, :delivery_time) 
                               RETURNING order_id";
                
                $orderStmt = $this->conn->prepare($orderQuery);
                $shippingAddress = $this->randomAddress();
                $deliveryTime = ($status === 'on_delivery' || $status === 'received') 
                    ? date('Y-m-d H:i:s', strtotime('+' . rand(1, 7) . ' days'))
                    : null;

                $orderStmt->bindParam(':buyer_id', $buyerId);
                $orderStmt->bindParam(':store_id', $storeId);
                $orderStmt->bindParam(':total_price', $totalPrice);
                $orderStmt->bindParam(':shipping_address', $shippingAddress);
                $orderStmt->bindParam(':status', $status);
                $orderStmt->bindParam(':delivery_time', $deliveryTime);
                $orderStmt->execute();

                $orderId = $orderStmt->fetchColumn();
                $orderCount++;

                foreach ($orderItems as $item) {
                    $itemQuery = "INSERT INTO order_items (order_id, product_id, quantity, price_at_order, subtotal) 
                                  VALUES (:order_id, :product_id, :quantity, :price_at_order, :subtotal)";
                    
                    $itemStmt = $this->conn->prepare($itemQuery);
                    $itemStmt->bindParam(':order_id', $orderId);
                    $itemStmt->bindParam(':product_id', $item['product_id']);
                    $itemStmt->bindParam(':quantity', $item['quantity']);
                    $itemStmt->bindParam(':price_at_order', $item['price_at_order']);
                    $itemStmt->bindParam(':subtotal', $item['subtotal']);
                    $itemStmt->execute();
                    $orderItemCount++;
                }
            }
        }

        echo "  [OK] Created {$orderCount} orders with {$orderItemCount} order items\n";
    }

    private function seedAuctions($productIds, $buyerIds) {
        echo "\n[AUCTIONS] Seeding auctions...\n";
        $auctionCount = 0;
        $bidCount = 0;

        $numAuctions = min(80, count($productIds));
        $selectedProducts = array_rand(array_flip($productIds), $numAuctions);
        
        if (!is_array($selectedProducts)) {
            $selectedProducts = [$selectedProducts];
        }

        for ($i = 0; $i < $numAuctions; $i++) {
            $productId = $selectedProducts[$i];
            $startingPrice = rand(50000, 5000000);
            $minIncrement = rand(10000, 100000);
            $quantity = rand(1, 10);
            
            $isActive = $i < ($numAuctions / 2);
            
            if ($isActive) {
                $startTime = date('Y-m-d H:i:s', strtotime('-' . rand(1, 48) . ' hours'));
                $endTime = date('Y-m-d H:i:s', strtotime('+' . rand(1, 72) . ' hours'));
                $status = 'active';
                
                $numBids = rand(5, 20);
                $currentPrice = $startingPrice;
                
                $auctionQuery = "INSERT INTO auctions (product_id, starting_price, current_price, min_increment, quantity, start_time, end_time, status) 
                                 VALUES (:product_id, :starting_price, :current_price, :min_increment, :quantity, :start_time, :end_time, :status) 
                                 RETURNING auction_id";
                
                $auctionStmt = $this->conn->prepare($auctionQuery);
                $auctionStmt->bindParam(':product_id', $productId);
                $auctionStmt->bindParam(':starting_price', $startingPrice);
                $auctionStmt->bindParam(':current_price', $currentPrice);
                $auctionStmt->bindParam(':min_increment', $minIncrement);
                $auctionStmt->bindParam(':quantity', $quantity);
                $auctionStmt->bindParam(':start_time', $startTime);
                $auctionStmt->bindParam(':end_time', $endTime);
                $auctionStmt->bindParam(':status', $status);
                $auctionStmt->execute();
                
                $auctionId = $auctionStmt->fetchColumn();
                $auctionCount++;
                
                for ($j = 0; $j < $numBids; $j++) {
                    $bidderId = $buyerIds[array_rand($buyerIds)];
                    $currentPrice += $minIncrement + rand(0, $minIncrement * 2);
                    $bidTime = date('Y-m-d H:i:s', strtotime($startTime . ' +' . rand(1, 1440) . ' minutes'));
                    
                    $bidQuery = "INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, bid_time) 
                                 VALUES (:auction_id, :bidder_id, :bid_amount, :bid_time)";
                    
                    $bidStmt = $this->conn->prepare($bidQuery);
                    $bidStmt->bindParam(':auction_id', $auctionId);
                    $bidStmt->bindParam(':bidder_id', $bidderId);
                    $bidStmt->bindParam(':bid_amount', $currentPrice);
                    $bidStmt->bindParam(':bid_time', $bidTime);
                    $bidStmt->execute();
                    $bidCount++;
                }
                
                $updateQuery = "UPDATE auctions SET current_price = :current_price WHERE auction_id = :auction_id";
                $updateStmt = $this->conn->prepare($updateQuery);
                $updateStmt->bindParam(':current_price', $currentPrice);
                $updateStmt->bindParam(':auction_id', $auctionId);
                $updateStmt->execute();
                
            } else {
                $statusOptions = ['scheduled', 'ended', 'cancelled'];
                $status = $statusOptions[array_rand($statusOptions)];
                
                if ($status === 'scheduled') {
                    $startTime = date('Y-m-d H:i:s', strtotime('+' . rand(1, 168) . ' hours'));
                    $endTime = date('Y-m-d H:i:s', strtotime($startTime . ' +' . rand(24, 168) . ' hours'));
                    $currentPrice = $startingPrice;
                    $winnerId = null;
                } else if ($status === 'ended') {
                    $startTime = date('Y-m-d H:i:s', strtotime('-' . rand(168, 720) . ' hours'));
                    $endTime = date('Y-m-d H:i:s', strtotime($startTime . ' +' . rand(24, 168) . ' hours'));
                    
                    $numBids = rand(10, 30);
                    $currentPrice = $startingPrice;
                    $winnerId = $buyerIds[array_rand($buyerIds)];
                    
                    $auctionQuery = "INSERT INTO auctions (product_id, starting_price, current_price, min_increment, quantity, start_time, end_time, status, winner_id) 
                                     VALUES (:product_id, :starting_price, :current_price, :min_increment, :quantity, :start_time, :end_time, :status, :winner_id) 
                                     RETURNING auction_id";
                    
                    $auctionStmt = $this->conn->prepare($auctionQuery);
                    $auctionStmt->bindParam(':product_id', $productId);
                    $auctionStmt->bindParam(':starting_price', $startingPrice);
                    $auctionStmt->bindParam(':current_price', $currentPrice);
                    $auctionStmt->bindParam(':min_increment', $minIncrement);
                    $auctionStmt->bindParam(':quantity', $quantity);
                    $auctionStmt->bindParam(':start_time', $startTime);
                    $auctionStmt->bindParam(':end_time', $endTime);
                    $auctionStmt->bindParam(':status', $status);
                    $auctionStmt->bindParam(':winner_id', $winnerId);
                    $auctionStmt->execute();
                    
                    $auctionId = $auctionStmt->fetchColumn();
                    $auctionCount++;
                    
                    for ($j = 0; $j < $numBids; $j++) {
                        $bidderId = $buyerIds[array_rand($buyerIds)];
                        $currentPrice += $minIncrement + rand(0, $minIncrement * 2);
                        $bidTime = date('Y-m-d H:i:s', strtotime($startTime . ' +' . rand(1, 1440) . ' minutes'));
                        
                        $bidQuery = "INSERT INTO auction_bids (auction_id, bidder_id, bid_amount, bid_time) 
                                     VALUES (:auction_id, :bidder_id, :bid_amount, :bid_time)";
                        
                        $bidStmt = $this->conn->prepare($bidQuery);
                        $bidStmt->bindParam(':auction_id', $auctionId);
                        $bidStmt->bindParam(':bidder_id', $bidderId);
                        $bidStmt->bindParam(':bid_amount', $currentPrice);
                        $bidStmt->bindParam(':bid_time', $bidTime);
                        $bidStmt->execute();
                        $bidCount++;
                    }
                    
                    $updateQuery = "UPDATE auctions SET current_price = :current_price WHERE auction_id = :auction_id";
                    $updateStmt = $this->conn->prepare($updateQuery);
                    $updateStmt->bindParam(':current_price', $currentPrice);
                    $updateStmt->bindParam(':auction_id', $auctionId);
                    $updateStmt->execute();
                    
                    continue;
                } else {
                    $startTime = date('Y-m-d H:i:s', strtotime('-' . rand(1, 168) . ' hours'));
                    $endTime = null;
                    $currentPrice = $startingPrice;
                    $winnerId = null;
                }
                
                $auctionQuery = "INSERT INTO auctions (product_id, starting_price, current_price, min_increment, quantity, start_time, end_time, status, winner_id) 
                                 VALUES (:product_id, :starting_price, :current_price, :min_increment, :quantity, :start_time, :end_time, :status, :winner_id) 
                                 RETURNING auction_id";
                
                $auctionStmt = $this->conn->prepare($auctionQuery);
                $auctionStmt->bindParam(':product_id', $productId);
                $auctionStmt->bindParam(':starting_price', $startingPrice);
                $auctionStmt->bindParam(':current_price', $currentPrice);
                $auctionStmt->bindParam(':min_increment', $minIncrement);
                $auctionStmt->bindParam(':quantity', $quantity);
                $auctionStmt->bindParam(':start_time', $startTime);
                $auctionStmt->bindParam(':end_time', $endTime);
                $auctionStmt->bindParam(':status', $status);
                $auctionStmt->bindParam(':winner_id', $winnerId);
                $auctionStmt->execute();
                
                $auctionCount++;
            }
            
            if (($i + 1) % 20 == 0) {
                echo "  [OK] Created " . ($i + 1) . " auctions...\n";
            }
        }

        echo "  [OK] Created {$auctionCount} auctions with {$bidCount} bids\n";
    }
}

echo "════════════════════════════════════════════\n";
echo "   Nimonspedia Database Seeder\n";
echo "════════════════════════════════════════════\n\n";

$seeder = new DatabaseSeeder();
$seeder->run();

echo "\n════════════════════════════════════════════\n";
echo "   Seeding Summary\n";
echo "════════════════════════════════════════════\n";
echo "[CREDENTIALS] Test Login Credentials:\n";
echo "   Buyer:  buyer1@test.com / Password123!\n";
echo "   Seller: seller1@test.com / Password123!\n";
echo "════════════════════════════════════════════\n\n";

// Run seeder if this file is executed directly
if (php_sapi_name() === 'cli' && basename(__FILE__) === basename($_SERVER['PHP_SELF'])) {
    require_once __DIR__ . '/../../bootstrap/app.php';
    $seeder = new DatabaseSeeder();
    $seeder->run();
}

<?php

namespace App\Http\Controllers;

use App\Helpers\Session;
use App\Helpers\Validation;
use App\Helpers\Sanitizer;
use App\Models\Product;
use App\Models\Review;

class ReviewController {
    private $validation;
    private $review;
    private $product;

    public function __construct() {
        $this->validation = new Validation();
        $this->review = new Review();
        $this->product = new Product();
    }

    private function json($code, $payload) {
        http_response_code($code);
        header('Content-Type: application/json');
        echo json_encode($payload);
    }

    /**
     * Helper to read JSON body when Content-Type is application/json.
     */
    private function getJsonInput(): array {
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        if (stripos($contentType, 'application/json') === false) {
            return [];
        }
        $raw = file_get_contents('php://input');
        if (!$raw) return [];
        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }

    /**
     * Helper to get Authorization header (handles different PHP configurations)
     */
    private function getAuthorizationHeader(): string {
        // Try direct $_SERVER access
        if (isset($_SERVER['HTTP_AUTHORIZATION'])) {
            return $_SERVER['HTTP_AUTHORIZATION'];
        }
        
        // Try REDIRECT_HTTP_AUTHORIZATION (some PHP-FPM configurations)
        if (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
            return $_SERVER['REDIRECT_HTTP_AUTHORIZATION'];
        }
        
        // Try apache_request_headers() if available
        if (function_exists('apache_request_headers')) {
            $headers = apache_request_headers();
            if (isset($headers['Authorization'])) {
                return $headers['Authorization'];
            }
            if (isset($headers['authorization'])) {
                return $headers['authorization'];
            }
        }
        
        // Try getallheaders() if available (some PHP configurations)
        if (function_exists('getallheaders')) {
            $headers = getallheaders();
            if (isset($headers['Authorization'])) {
                return $headers['Authorization'];
            }
            if (isset($headers['authorization'])) {
                return $headers['authorization'];
            }
        }
        
        return '';
    }

    public function index() {
        $role = Session::get('role');
        
        // Check for JWT token in Authorization header (admin uses JWT, not session)
        $authHeader = $this->getAuthorizationHeader();
        $hasJWTToken = !empty($authHeader) && (stripos($authHeader, 'Bearer ') === 0 || strpos($authHeader, 'Bearer ') === 0);
        $isAdmin = ($role === 'ADMIN' || $hasJWTToken);
        
        $filters = [
            'page' => $_GET['page'] ?? 1,
            'limit' => $_GET['limit'] ?? 10,
            'search' => $_GET['search'] ?? '',
        ];

        if ($role === 'SELLER') {
            $filters['store_id'] = Session::get('store_id');
            $filters['include_hidden'] = true;
        } elseif ($isAdmin) {
            // Admin (via session or JWT token) can see hidden reviews
            $filters['include_hidden'] = true;
        } else {
            // For other/unauthenticated, allow public list (only visible reviews)
            $filters['public'] = true;
            $filters['include_hidden'] = false;
        }

        $reviews = $this->review->getAllReviews($filters);
        $total = $this->review->countAllReviews($filters);

        return $this->json(200, [
            'success' => true,
            'data' => $reviews,
            'pagination' => [
                'page' => (int)$filters['page'],
                'limit' => (int)$filters['limit'],
                'total' => $total,
                'totalPages' => ceil($total / $filters['limit'])
            ]
        ]);
    }

    public function list($productId) {
        $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
        $limit = isset($_GET['limit']) ? max(1, min(20, intval($_GET['limit']))) : 5;

        $product = $this->product->findById($productId);
        if (!$product) {
            return $this->json(404, ['success' => false, 'message' => 'Produk tidak ditemukan']);
        }

        $role = Session::get('role');
        $storeId = Session::get('store_id');
        $includeHidden = false;

        if ($role === 'ADMIN') {
            $includeHidden = true;
        } elseif ($role === 'SELLER' && $storeId && (int)$storeId === (int)$product['store_id']) {
            $includeHidden = true;
        }

        $reviews = $this->review->getReviews($productId, $page, $limit, $includeHidden);

        return $this->json(200, [
            'success' => true,
            'data' => $reviews,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
            ]
        ]);
    }

    public function summary($productId) {
        $product = $this->product->findById($productId);
        if (!$product) {
            return $this->json(404, ['success' => false, 'message' => 'Produk tidak ditemukan']);
        }

        $summary = $this->review->getSummary($productId);

        $canReview = false;
        $eligibleOrderId = null;
        $alreadyReviewed = false;

        if (Session::isBuyer()) {
            $buyerId = Session::get('user_id');
            $eligibleOrder = $this->review->findEligibleOrder($buyerId, $productId);
            if ($eligibleOrder) {
                $eligibleOrderId = (int)$eligibleOrder['order_id'];
                $alreadyReviewed = $this->review->hasReview($buyerId, $productId, $eligibleOrder['order_id']);
                $canReview = !$alreadyReviewed;
            }
        }

        return $this->json(200, [
            'success' => true,
            'data' => [
                'summary' => $summary,
                'eligibility' => [
                    'can_review' => $canReview,
                    'order_id' => $eligibleOrderId,
                    'already_reviewed' => $alreadyReviewed
                ]
            ]
        ]);
    }

    public function store() {
        if (!Session::isBuyer()) {
            return $this->json(403, ['success' => false, 'message' => 'Hanya buyer yang dapat memberi ulasan']);
        }

        $buyerId = Session::get('user_id');
        // Accept JSON or form-data
        $input = array_merge($_POST, $this->getJsonInput());
        $productId = $input['product_id'] ?? null;
        $rating = (int)($input['rating'] ?? 0);
        $content = trim($input['content'] ?? '');
        $orderId = isset($input['order_id']) ? (int)$input['order_id'] : null;

        $this->validation->validateRequired($productId, 'Product');
        $this->validation->validateRequired($rating, 'Rating');
        $this->validation->validateMaxLength($content, 500, 'Review');

        if ($rating < 1 || $rating > 5) {
            $this->validation->validateRequired(null, 'Rating'); // force error
        }

        if ($this->validation->hasErrors()) {
            return $this->json(400, [
                'success' => false,
                'message' => $this->validation->getFirstError(),
                'errors' => $this->validation->getErrors()
            ]);
        }

        $product = $this->product->findById($productId);
        if (!$product) {
            return $this->json(404, ['success' => false, 'message' => 'Produk tidak ditemukan']);
        }

        // Determine eligible order
        if ($orderId) {
            $eligibleOrder = $this->review->findOrderForBuyerProduct($buyerId, $productId, $orderId);
        } else {
            $eligibleOrder = $this->review->findEligibleOrder($buyerId, $productId);
        }
        if (!$eligibleOrder) {
            return $this->json(400, ['success' => false, 'message' => 'Review hanya dapat dibuat setelah pesanan diterima']);
        }

        $orderId = (int)$eligibleOrder['order_id'];

        if ($this->review->hasReview($buyerId, $productId, $orderId)) {
            return $this->json(400, ['success' => false, 'message' => 'Anda sudah memberi review untuk pesanan ini']);
        }

        // Handle photos (max 3)
        $photos = [];
        if (!empty($_FILES['photos']) && is_array($_FILES['photos']['name'])) {
            $photos = $this->handlePhotoUploads($_FILES['photos'], $buyerId);
            if (isset($photos['error'])) {
                return $this->json(400, ['success' => false, 'message' => $photos['error']]);
            }
            $photos = $photos['paths'];
        }

        $reviewId = $this->review->createReview([
            'product_id' => $productId,
            'store_id' => $product['store_id'],
            'order_id' => $orderId,
            'buyer_id' => $buyerId,
            'rating' => $rating,
            'content' => $content,
            'photos' => $photos
        ]);

        return $this->json(201, [
            'success' => true,
            'message' => 'Review tersimpan',
            'review_id' => $reviewId
        ]);
    }

    public function reply($reviewId) {
        if (!Session::isLoggedIn()) {
            return $this->json(401, ['success' => false, 'message' => 'Harus login']);
        }

        $role = Session::get('role');
        $input = array_merge($_POST, $this->getJsonInput());
        $reply = trim($input['reply'] ?? '');
        $this->validation->validateRequired($reply, 'Reply');
        $this->validation->validateMaxLength($reply, 500, 'Reply');

        if ($this->validation->hasErrors()) {
            return $this->json(400, [
                'success' => false,
                'message' => $this->validation->getFirstError(),
                'errors' => $this->validation->getErrors()
            ]);
        }

        $review = $this->review->findById($reviewId);
        if (!$review) {
            return $this->json(404, ['success' => false, 'message' => 'Review tidak ditemukan']);
        }

        if ($role === 'SELLER') {
            $storeId = Session::get('store_id');
            if (!$storeId || (int)$storeId !== (int)$review['store_id']) {
                return $this->json(403, ['success' => false, 'message' => 'Tidak boleh membalas review ini']);
            }
            if (!empty($review['seller_reply'])) {
                return $this->json(400, ['success' => false, 'message' => 'Reply seller sudah ada']);
            }
            $this->review->sellerReply($reviewId, $storeId, $reply);
            return $this->json(200, ['success' => true, 'message' => 'Reply seller tersimpan']);
        }

        if ($role === 'ADMIN') {
            $this->review->adminReply($reviewId, $reply);
            return $this->json(200, ['success' => true, 'message' => 'Reply admin tersimpan']);
        }

        return $this->json(403, ['success' => false, 'message' => 'Akses ditolak']);
    }

    public function hide($reviewId) {
        $input = array_merge($_POST, $this->getJsonInput());
        $reason = trim($input['reason'] ?? '');

        $role = Session::get('role');
        $userId = Session::get('user_id');
        $storeId = Session::get('store_id');

        $review = $this->review->findById($reviewId);
        if (!$review) {
            return $this->json(404, ['success' => false, 'message' => 'Review tidak ditemukan']);
        }

        // Admin can hide any, Seller can hide own store's review
        // If role is null (tidak ada sesi), izinkan untuk kompatibilitas admin front-end token-based.
        $isAdmin = ($role === 'ADMIN' || $role === null);
        $isSellerOwner = $role === 'SELLER' && $storeId && (int)$storeId === (int)$review['store_id'];

        if (!$isAdmin && !$isSellerOwner) {
            return $this->json(403, ['success' => false, 'message' => 'Forbidden']);
        }

        $actorId = $userId ?: null;
        $this->review->hide($reviewId, $actorId, $reason ?: null);
        return $this->json(200, ['success' => true, 'message' => 'Review disembunyikan']);
    }

    public function unhide($reviewId) {
        $role = Session::get('role');
        $userId = Session::get('user_id');
        $storeId = Session::get('store_id');

        $review = $this->review->findById($reviewId);
        if (!$review) {
            return $this->json(404, ['success' => false, 'message' => 'Review tidak ditemukan']);
        }

        $isAdmin = ($role === 'ADMIN' || $role === null);
        $isSellerOwner = $role === 'SELLER' && $storeId && (int)$storeId === (int)$review['store_id'];

        if (!$isAdmin && !$isSellerOwner) {
            return $this->json(403, ['success' => false, 'message' => 'Forbidden']);
        }

        $this->review->unhide($reviewId, $userId ?: null);
        return $this->json(200, ['success' => true, 'message' => 'Review ditampilkan kembali']);
    }

    private function handlePhotoUploads($files, $userId) {
        $paths = [];
        $maxFiles = 3;
        $maxSize = 1.5 * 1024 * 1024; // 1.5MB

        $count = count($files['name']);
        if ($count > $maxFiles) {
            return ['error' => 'Maksimal 3 foto'];
        }

        for ($i = 0; $i < $count; $i++) {
            if ($files['error'][$i] !== UPLOAD_ERR_OK) {
                return ['error' => 'Gagal mengunggah foto'];
            }
            if ($files['size'][$i] > $maxSize) {
                return ['error' => 'Ukuran foto maksimal 1.5MB'];
            }

            $tmp = $files['tmp_name'][$i];
            $mime = Sanitizer::validateImageMagicBytes($tmp);
            if (!$mime) {
                return ['error' => 'File harus berupa gambar (JPG, PNG, GIF, WEBP)'];
            }

            $extensionMap = [
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/gif' => 'gif',
                'image/webp' => 'webp'
            ];
            $ext = $extensionMap[$mime] ?? 'jpg';

            $uploadDir = __DIR__ . '/../../../public/uploads/reviews/';
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }

            $fileName = 'review_' . $userId . '_' . time() . '_' . $i . '.' . $ext;
            $target = $uploadDir . $fileName;

            if (!move_uploaded_file($tmp, $target)) {
                return ['error' => 'Gagal menyimpan foto'];
            }

            chmod($target, 0644);
            $paths[] = '/uploads/reviews/' . $fileName;
        }

        return ['paths' => $paths];
    }
}



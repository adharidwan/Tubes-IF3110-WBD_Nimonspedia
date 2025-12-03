<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Store;
use App\Helpers\Session;
use App\Helpers\Validation;
use App\Helpers\Sanitizer;
use App\Helpers\CSRF;
use App\Helpers\RateLimiter;
use Exception;

class AuthController {
    private $db;
    private $validation;

    public function __construct() {
        $database = new \Database();
        $this->db = $database->getConnection();
        $this->validation = new Validation();
    }

    public function login() {
        header('Content-Type: application/json');

        try {
            // Rate limiting: 5 login attempts per minute per IP
            $clientIp = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
            $rateLimitKey = 'login_' . $clientIp;
            
            if (!RateLimiter::isAllowed($rateLimitKey, 5, 60)) {
                $retryAfter = RateLimiter::getRetryAfter($rateLimitKey, 60);
                http_response_code(429);
                echo json_encode([
                    'success' => false,
                    'message' => "Terlalu banyak percobaan login. Coba lagi dalam {$retryAfter} detik.",
                    'retry_after' => $retryAfter
                ]);
                return;
            }
            
            // Get POST data
            $data = json_decode(file_get_contents("php://input"), true);

            if (!$data) {
                $data = $_POST;
            }

            $email = trim($data['email'] ?? '');
            $password = $data['password'] ?? '';

            // Validate inputs
            $this->validation->validateEmail($email, 'Email');
            $this->validation->validateRequired($password, 'Password');

            if ($this->validation->hasErrors()) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => $this->validation->getFirstError(),
                    'errors' => $this->validation->getErrors()
                ]);
                return;
            }

            // Check if user exists
            $user = new User();
            $user->email = $email;

            if (!$user->emailExists()) {
                http_response_code(401);
                echo json_encode([
                    'success' => false,
                    'message' => 'Invalid email or password'
                ]);
                return;
            }

            // Verify password
            if (!Validation::verifyPassword($password, $user->password)) {
                http_response_code(401);
                echo json_encode([
                    'success' => false,
                    'message' => 'Invalid email or password'
                ]);
                return;
            }

            // Regenerate session ID to prevent session fixation
            Session::regenerate();
            
            // Regenerate CSRF token untuk session baru
            CSRF::regenerateToken();
            
            // Set session
            Session::set('user_id', $user->user_id);
            Session::set('email', $user->email);
            Session::set('role', $user->role);
            Session::set('name', $user->name);

            // Get store info if seller
            $storeInfo = null;
            if ($user->role === 'SELLER') {
                $store = new Store();
                if ($store->getByUserId($user->user_id)) {
                    $storeInfo = [
                        'store_id' => $store->store_id,
                        'store_name' => $store->store_name
                    ];
                    Session::set('store_id', $store->store_id);
                    Session::set('store_name', $store->store_name);
                }
            }

            http_response_code(200);
            echo json_encode([
                'success' => true,
                'message' => 'Login successful',
                'csrf_token' => CSRF::getToken(), // Return new token
                'data' => [
                    'user_id' => $user->user_id,
                    'email' => $user->email,
                    'role' => $user->role,
                    'name' => $user->name,
                    'store' => $storeInfo
                ]
            ]);

        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'An error occurred during login'
            ]);
        }
    }

    public function register() {
        header('Content-Type: application/json');

        try {
            // Rate limiting: 3 register attempts per minute per IP
            $clientIp = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
            $rateLimitKey = 'register_' . $clientIp;
            
            if (!RateLimiter::isAllowed($rateLimitKey, 3, 60)) {
                $retryAfter = RateLimiter::getRetryAfter($rateLimitKey, 60);
                http_response_code(429);
                echo json_encode([
                    'success' => false,
                    'message' => "Terlalu banyak percobaan registrasi. Coba lagi dalam {$retryAfter} detik.",
                    'retry_after' => $retryAfter
                ]);
                return;
            }

            $this->db->beginTransaction();

            // Get form data
            $email = trim($_POST['email'] ?? '');
            $password = $_POST['password'] ?? '';
            $confirmPassword = $_POST['confirm_password'] ?? '';
            $name = trim($_POST['name'] ?? '');
            $address = trim($_POST['address'] ?? '');
            $role = $_POST['role'] ?? '';

            // Validate common fields
            $this->validation->validateEmail($email, 'Email');
            $this->validation->validatePassword($password, 'Password');
            $this->validation->validatePasswordMatch($password, $confirmPassword);
            $this->validation->validateRequired($name, 'Name');
            $this->validation->validateRequired($address, 'Address');
            $this->validation->validateRequired($role, 'Role');

            // Role must be BUYER or SELLER
            if (!in_array($role, ['BUYER', 'SELLER'])) {
                $this->validation->getErrors()['Role'] = 'Invalid role selected';
            }

            // Validate seller-specific fields
            $storeName = null;
            $storeDescription = null;
            $storeLogoPath = null;

            if ($role === 'SELLER') {
                $storeName = trim($_POST['store_name'] ?? '');
                $storeDescription = $_POST['store_description'] ?? '';
                
                // Sanitize rich text dari Quill.js untuk mencegah XSS
                $storeDescription = Sanitizer::sanitizeRichText($storeDescription);

                $this->validation->validateRequired($storeName, 'Store Name');
                $this->validation->validateMaxLength($storeName, 100, 'Store Name');
                $this->validation->validateRequired($storeDescription, 'Store Description');

                // Validate store logo if uploaded
                if (isset($_FILES['store_logo']) && $_FILES['store_logo']['error'] !== UPLOAD_ERR_NO_FILE) {
                    $this->validation->validateImageFile($_FILES['store_logo'], 'Store Logo');
                }
            }

            if ($this->validation->hasErrors()) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => $this->validation->getFirstError(),
                    'errors' => $this->validation->getErrors()
                ]);
                return;
            }

            // Check if email already exists
            $existingUser = new User();
            $existingUser->email = $email;
            if ($existingUser->emailExists()) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'message' => 'Email is already registered'
                ]);
                return;
            }

            // Check if store name already exists (for seller)
            if ($role === 'SELLER') {
                $existingStore = new Store();
                $existingStore->store_name = $storeName;
                if ($existingStore->storeNameExists()) {
                    http_response_code(400);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Store name is already taken'
                    ]);
                    return;
                }
            }

            // Create user
            $user = new User();
            $user->email = $email;
            $user->password = Validation::hashPassword($password);
            $user->role = $role;
            $user->name = $name;
            $user->address = $address;
            $user->balance = ($role === 'BUYER') ? 0 : null;

            if (!$user->create()) {
                throw new Exception('Failed to create user');
            }

            // Create store if seller
            if ($role === 'SELLER') {
                // Handle store logo upload
                if (isset($_FILES['store_logo']) && $_FILES['store_logo']['error'] === UPLOAD_ERR_OK) {
                    // Validasi ukuran file
                    $maxSize = 2 * 1024 * 1024; // 2MB
                    if ($_FILES['store_logo']['size'] > $maxSize) {
                        throw new Exception('Ukuran logo tidak boleh lebih dari 2MB');
                    }

                    $uploadDir = __DIR__ . '/../../../public/uploads/stores/';
                    if (!is_dir($uploadDir)) {
                        mkdir($uploadDir, 0755, true);
                    }

                    // Validate dengan magic bytes
                    $validType = Sanitizer::validateImageMagicBytes($_FILES['store_logo']['tmp_name']);
                    if (!$validType) {
                        throw new Exception('File harus berupa gambar valid (JPEG, PNG, GIF, WEBP)');
                    }
                    
                    $extensionMap = [
                        'image/jpeg' => 'jpg',
                        'image/png' => 'png',
                        'image/gif' => 'gif',
                        'image/webp' => 'webp'
                    ];
                    $safeExtension = $extensionMap[$validType] ?? 'jpg';
                    
                    // Generate nama file yang aman
                    $fileName = 'store_' . uniqid() . '_' . time() . '.' . $safeExtension;
                    $targetPath = $uploadDir . $fileName;

                    if (move_uploaded_file($_FILES['store_logo']['tmp_name'], $targetPath)) {
                        chmod($targetPath, 0644);
                        $storeLogoPath = '/uploads/stores/' . $fileName;
                    }
                }

                $store = new Store();
                $store->user_id = $user->user_id;
                $store->store_name = $storeName;
                $store->store_description = $storeDescription;
                $store->store_logo_path = $storeLogoPath;
                $store->balance = 0;

                if (!$store->create()) {
                    throw new Exception('Failed to create store');
                }

                Session::set('store_id', $store->store_id);
                Session::set('store_name', $store->store_name);
            }

            $this->db->commit();

            // Regenerate session ID untuk security
            Session::regenerate();
            
            // Regenerate CSRF token untuk session baru
            CSRF::regenerateToken();

            // Auto-login after registration
            Session::set('user_id', $user->user_id);
            Session::set('email', $user->email);
            Session::set('role', $user->role);
            Session::set('name', $user->name);

            http_response_code(201);
            echo json_encode([
                'success' => true,
                'message' => 'Registration successful',
                'csrf_token' => CSRF::getToken(), // Return new token
                'data' => [
                    'user_id' => $user->user_id,
                    'email' => $user->email,
                    'role' => $user->role,
                    'name' => $user->name
                ]
            ]);

        } catch (Exception $e) {
            $this->db->rollBack();
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'An error occurred during registration'
            ]);
        }
    }

    public function logout() {
        header('Content-Type: application/json');
        
        try {
            Session::destroy();
            
            echo json_encode([
                'success' => true,
                'message' => 'Logout successful'
            ]);
        } catch (Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Logout failed'
            ]);
        }
    }

    public function checkAuth() {
        header('Content-Type: application/json');
        
        $userId = Session::get('user_id');
        
        if ($userId) {
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'message' => 'User is authenticated',
                'user' => [
                    'id' => Session::get('user_id'),
                    'name' => Session::get('name'),
                    'email' => Session::get('email'),
                    'role' => Session::get('role')
                ]
            ]);
        } else {
            http_response_code(200);
            echo json_encode([
                'success' => false,
                'message' => 'Not authenticated'
            ]);
        }
    }

    /**
     * Verify current PHP session for WebSocket authentication
     * Called by Node.js server to validate session
     * 
     * @return void
     */
    public function verifySession()
    {
        header('Content-Type: application/json');

        // Check if user is logged in
        if (!Session::has('user_id')) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'message' => 'No active session'
            ]);
            return;
        }

        // Get user data from session
        $userData = [
            'user_id' => Session::get('user_id'),
            'email' => Session::get('email'),
            'role' => Session::get('role'),
            'name' => Session::get('name'),
            'store_id' => Session::get('store_id')
        ];

        echo json_encode([
            'success' => true,
            'user' => $userData
        ]);
    }
    
}

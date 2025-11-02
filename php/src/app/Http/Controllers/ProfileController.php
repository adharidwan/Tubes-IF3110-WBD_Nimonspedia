<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Store;
use App\Helpers\Session;
use App\Helpers\Validation;
use App\Helpers\Sanitizer;

class ProfileController
{
    public function show()
    {
        header('Content-Type: application/json');
        
        if (!Session::isLoggedIn()) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        try {
            $userId = Session::get('user_id');
            
            $userModel = new User();
            $user = $userModel->findById($userId);

            if (!$user) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'User not found']);
                return;
            }

            unset($user['password']);

            if (strtoupper($user['role']) === 'SELLER') {
                $storeModel = new Store();
                $store = $storeModel->findByUserId($userId);
                $user['store'] = $store;
            }

            echo json_encode([
                'success' => true,
                'data' => $user
            ]);

        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch profile data'
            ]);
        }
    }

    public function update()
    {
        header('Content-Type: application/json');
        
        if (!Session::isLoggedIn()) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        try {
            $data = json_decode(file_get_contents('php://input'), true);
            
            $errors = [];
            
            if (empty($data['name'])) {
                $errors['name'] = 'Nama tidak boleh kosong';
            }
            
            if (empty($data['address'])) {
                $errors['address'] = 'Alamat tidak boleh kosong';
            }

            if (!empty($errors)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'errors' => $errors]);
                return;
            }

            $userId = Session::get('user_id');
            $userModel = new User();
            
            $updated = $userModel->updateFields($userId, [
                'name' => trim($data['name']),
                'address' => trim($data['address'])
            ]);

            if ($updated) {
                Session::set('user_name', trim($data['name']));
                
                echo json_encode([
                    'success' => true,
                    'message' => 'Profil berhasil diperbarui'
                ]);
            } else {
                http_response_code(500);
                echo json_encode([
                    'success' => false,
                    'message' => 'Gagal memperbarui profil'
                ]);
            }

        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Terjadi kesalahan saat memperbarui profil'
            ]);
        }
    }

    public function updateStore()
    {
        header('Content-Type: application/json');
        
        if (!Session::isLoggedIn() || strtoupper(Session::get('role')) !== 'SELLER') {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        try {
            $data = json_decode(file_get_contents('php://input'), true);
            
            $errors = [];
            
            if (empty($data['store_name'])) {
                $errors['store_name'] = 'Nama toko tidak boleh kosong';
            } elseif (strlen($data['store_name']) > 100) {
                $errors['store_name'] = 'Nama toko maksimal 100 karakter';
            }
            
            if (empty($data['store_description'])) {
                $errors['store_description'] = 'Deskripsi toko tidak boleh kosong';
            }

            if (!empty($errors)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'errors' => $errors]);
                return;
            }

            $userId = Session::get('user_id');
            $storeModel = new Store();
            $store = $storeModel->findByUserId($userId);

            if (!$store) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'Toko tidak ditemukan']);
                return;
            }

            $safeDescription = Sanitizer::sanitizeRichText($data['store_description']);

            $updated = $storeModel->updateFields($store['store_id'], [
                'store_name' => trim($data['store_name']),
                'store_description' => $safeDescription
            ]);

            if ($updated) {
                echo json_encode([
                    'success' => true,
                    'message' => 'Informasi toko berhasil diperbarui'
                ]);
            } else {
                http_response_code(500);
                echo json_encode([
                    'success' => false,
                    'message' => 'Gagal memperbarui informasi toko'
                ]);
            }

        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Terjadi kesalahan saat memperbarui toko'
            ]);
        }
    }

    public function changePassword()
    {
        header('Content-Type: application/json');
        
        if (!Session::isLoggedIn()) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        try {
            $data = json_decode(file_get_contents('php://input'), true);
            
            $errors = [];
            
            if (empty($data['current_password'])) {
                $errors['current_password'] = 'Password lama harus diisi';
            }
            
            if (empty($data['new_password'])) {
                $errors['new_password'] = 'Password baru harus diisi';
            } elseif (!Validation::isValidPassword($data['new_password'])) {
                $errors['new_password'] = 'Password minimal 8 karakter, harus mengandung huruf besar, huruf kecil, angka, dan simbol';
            }
            
            if (empty($data['confirm_password'])) {
                $errors['confirm_password'] = 'Konfirmasi password harus diisi';
            } elseif ($data['new_password'] !== $data['confirm_password']) {
                $errors['confirm_password'] = 'Konfirmasi password tidak cocok';
            }

            if (!empty($errors)) {
                http_response_code(400);
                echo json_encode(['success' => false, 'errors' => $errors]);
                return;
            }

            $userId = Session::get('user_id');
            $userModel = new User();
            $user = $userModel->findById($userId);

            if (!$user) {
                http_response_code(404);
                echo json_encode(['success' => false, 'message' => 'User tidak ditemukan']);
                return;
            }

            if (!password_verify($data['current_password'], $user['password'])) {
                http_response_code(400);
                echo json_encode([
                    'success' => false,
                    'errors' => ['current_password' => 'Password lama tidak benar']
                ]);
                return;
            }

            $hashedPassword = password_hash($data['new_password'], PASSWORD_BCRYPT);

            $updated = $userModel->updateFields($userId, [
                'password' => $hashedPassword
            ]);

            if ($updated) {
                Session::regenerate();
                
                echo json_encode([
                    'success' => true,
                    'message' => 'Password berhasil diubah'
                ]);
            } else {
                http_response_code(500);
                echo json_encode([
                    'success' => false,
                    'message' => 'Gagal mengubah password'
                ]);
            }

        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Terjadi kesalahan saat mengubah password'
            ]);
        }
    }
}

<?php

namespace App\Helpers;

class Validation {
    private $errors = [];

    public function validateRequired($value, $fieldName) {
        if (empty(trim($value))) {
            $this->errors[$fieldName] = $fieldName . ' is required';
        }
    }

    public function validateEmail($email, $fieldName = 'Email') {
        if (empty(trim($email))) {
            $this->errors[$fieldName] = $fieldName . ' is required';
            return;
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->errors[$fieldName] = 'Invalid email format';
        }
    }

    public function validatePassword($password, $fieldName = 'Password') {
        if (empty($password)) {
            $this->errors[$fieldName] = $fieldName . ' is required';
            return;
        }

        if (strlen($password) < 8) {
            $this->errors[$fieldName] = $fieldName . ' must be at least 8 characters';
            return;
        }

        if (!preg_match('/[A-Z]/', $password)) {
            $this->errors[$fieldName] = $fieldName . ' must contain at least one uppercase letter';
            return;
        }

        if (!preg_match('/[a-z]/', $password)) {
            $this->errors[$fieldName] = $fieldName . ' must contain at least one lowercase letter';
            return;
        }

        if (!preg_match('/[0-9]/', $password)) {
            $this->errors[$fieldName] = $fieldName . ' must contain at least one number';
            return;
        }

        if (!preg_match('/[!@#$%^&*(),.?":{}|<>]/', $password)) {
            $this->errors[$fieldName] = $fieldName . ' must contain at least one special character (!@#$%^&*(),.?":{}|<>)';
            return;
        }
    }

    public function validatePasswordMatch($password, $confirmPassword) {
        if ($password !== $confirmPassword) {
            $this->errors['Password Confirmation'] = 'Passwords do not match';
        }
    }

    public function validateMinLength($value, $min, $fieldName) {
        if (strlen($value) < $min) {
            $this->errors[$fieldName] = $fieldName . ' must be at least ' . $min . ' characters';
        }
    }

    public function validateMaxLength($value, $max, $fieldName) {
        if (strlen($value) > $max) {
            $this->errors[$fieldName] = $fieldName . ' must not exceed ' . $max . ' characters';
        }
    }

    public function validateImageFile($file, $fieldName = 'Image') {
        if ($file['error'] !== UPLOAD_ERR_OK) {
            $this->errors[$fieldName] = 'Error uploading ' . $fieldName;
            return;
        }

        $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
        $fileType = mime_content_type($file['tmp_name']);

        if (!in_array($fileType, $allowedTypes)) {
            $this->errors[$fieldName] = $fieldName . ' must be a valid image (JPEG, PNG, GIF)';
            return;
        }

        $maxSize = 2 * 1024 * 1024; // 2MB
        if ($file['size'] > $maxSize) {
            $this->errors[$fieldName] = $fieldName . ' size must not exceed 2MB';
        }
    }

    public function hasErrors() {
        return !empty($this->errors);
    }

    public function getErrors() {
        return $this->errors;
    }

    public function getFirstError() {
        return !empty($this->errors) ? reset($this->errors) : null;
    }

    public static function hashPassword($password) {
        return password_hash($password, PASSWORD_BCRYPT);
    }

    public static function verifyPassword($password, $hash) {
        return password_verify($password, $hash);
    }

    public static function isValidPassword($password) {
        if (strlen($password) < 8) {
            return false;
        }
        
        if (!preg_match('/[A-Z]/', $password)) {
            return false;
        }
        
        if (!preg_match('/[a-z]/', $password)) {
            return false;
        }
        
        if (!preg_match('/[0-9]/', $password)) {
            return false;
        }
        
        // Check for special characters (non-alphanumeric)
        if (!preg_match('/[^A-Za-z0-9]/', $password)) {
            return false;
        }
        
        return true;
    }

    public static function sanitize($data) {
        return htmlspecialchars(strip_tags(trim($data)));
    }
}

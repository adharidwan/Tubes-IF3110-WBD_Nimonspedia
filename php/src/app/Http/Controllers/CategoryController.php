<?php

namespace App\Http\Controllers;

use App\Models\Category;

class CategoryController {
    private $category;

    public function __construct() {
        $this->category = new Category();
    }

    public function getAll() {
        header('Content-Type: application/json');
        
        try {
            $categories = $this->category->getAll();
            
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'data' => $categories
            ]);
        } catch (\Exception $e) {
            http_response_code(500);
            echo json_encode([
                'success' => false,
                'message' => 'Failed to fetch categories'
            ]);
        }
    }
}
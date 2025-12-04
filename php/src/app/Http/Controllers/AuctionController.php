<?php
namespace App\Http\Controllers;
use App\Models\Auction;
use App\Models\AuctionBid;
use App\Helpers\Session;

class AuctionController {
    private $auction;
    private $bid;
    
    public function __construct() {
        $this->auction = new Auction();
        $this->bid = new AuctionBid();
    }
    
    public function list() {
        header('Content-Type: application/json');
        $userId = Session::get('user_id');
        
        if (!$userId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }
      
        $status = $_GET['status'] ?? null;
        $search = $_GET['search'] ?? null;
        $page  = intval($_GET['page'] ?? 1);
        $limit = intval($_GET['limit'] ?? 12);
        
        if ($limit <= 0) $limit = 12;
        if ($page < 1) $page = 1;
        
        $offset = ($page - 1) * $limit;
        
        // Get total count
        $total = $this->auction->getCount($status, $search);
        
        // Get paginated data
        $data = $this->auction->getAll($status, $search, $offset, $limit);
        
        // Calculate total pages
        $totalPages = (int) ceil($total / $limit);
        
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => $data,
            'total' => $total,
            'page' => $page,
            'pageSize' => $limit,
            'totalPages' => $totalPages
        ]);
    }
    
    public function detail($auction_id) {
        header('Content-Type: application/json');
        $userId = Session::get('user_id');
        
        if (!$userId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }
        
        $auction = $this->auction->getById($auction_id);
        
        if (!$auction) {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'message' => 'Auction not found'
            ]);
            return;
        }
        
        $recentBids = $this->bid->getRecentBids($auction_id, 10);
        
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => [
                'auction' => $auction,
                'bids' => $recentBids
            ]
        ]);
    }
}

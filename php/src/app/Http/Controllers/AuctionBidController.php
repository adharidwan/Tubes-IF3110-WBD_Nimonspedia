<?php

namespace App\Http\Controllers;

use App\Models\AuctionBid;
use App\Helpers\Session;

class AuctionBidController {
    private $bid;

    public function __construct() {
        $this->bid = new AuctionBid();
    }

    public function loadMore($auction_id) {
        header('Content-Type: application/json');

        $userId = Session::get('user_id');
        if (!$userId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        $limit  = intval($_GET['limit'] ?? 10);
        $offset = intval($_GET['offset'] ?? 0);

        $bids = $this->bid->getPaginatedBids($auction_id, $limit, $offset);

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'data' => $bids
        ]);
    }
}


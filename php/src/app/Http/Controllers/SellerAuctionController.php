<?php

namespace App\Http\Controllers;

use App\Models\Auction;
use App\Models\AuctionBid;
use App\Helpers\Session;

class SellerAuctionController {
    private $auction;
    private $bid;

    public function __construct() {
        $this->auction = new Auction();
        $this->bid = new AuctionBid();
    }

    public function cancel($auction_id) {
        header('Content-Type: application/json');

        $sellerId = Session::get('user_id');
        if (!$sellerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        $auction = $this->auction->getById($auction_id);
        if (!$auction) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Auction not found']);
            return;
        }

        $bidCount = $this->bid->countBids($auction_id);
        if ($bidCount > 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Cannot cancel auction with existing bids']);
            return;
        }

        $this->auction->setStatus($auction_id, 'cancelled');

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Auction cancelled successfully'
        ]);
    }

    public function stop($auction_id) {
        header('Content-Type: application/json');

        $sellerId = Session::get('user_id');
        if (!$sellerId) {
            http_response_code(401);
            echo json_encode(['success' => false, 'message' => 'Unauthorized']);
            return;
        }

        $auction = $this->auction->getById($auction_id);
        if (!$auction) {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'Auction not found']);
            return;
        }

        $this->auction->forceEnd($auction_id);

        http_response_code(200);
        echo json_encode([
            'success' => true,
            'message' => 'Auction stopped successfully'
        ]);
    }
}


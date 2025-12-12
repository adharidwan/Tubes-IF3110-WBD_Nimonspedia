export interface Auction {
  auction_id: number;
  product_id: number;
  product_name: string;
  product_image: string;
  product_description?: string;
  starting_price?: number;
  current_price: number;
  start_time: string;
  end_time: string;
  status: string;
  min_increment: number;
  store_id?: number;
  store_name?: string;
  total_bids?: number;
  bidder_count?: number;
  quantity?: number;
  is_winner?: boolean;
  winner_name?: string;
  winner_id?: number;
}

export interface Bid {
  bid_id: number;
  auction_id: number;
  bidder_id: number;
  bid_amount: number;
  amount?: number; // legacy/back-compat if backend used `amount`
  bidder_name: string;
  bid_time: string;
}

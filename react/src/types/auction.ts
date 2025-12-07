export interface Auction {
  auction_id: number;
  product_id: number;
  product_name: string;
  product_image: string;
  start_price: number;
  current_price: number;
  start_time: string;
  end_time: string;
  status: string;
  min_increment: number;
  store_name?: string;
  total_bids?: number;
}

export interface Bid {
  bid_id: number;
  auction_id: number;
  bidder_id: number;
  amount: number;
  bidder_name: string;
  bid_time: string;
}

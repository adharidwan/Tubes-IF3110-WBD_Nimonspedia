export interface Review {
  review_id: number;
  product_id: number;
  store_id: number;
  order_id: number;
  buyer_id: number;
  buyer_name?: string;
  rating: number;
  content: string;
  photos: string[]; // JSON string or parsed array
  is_hidden: boolean;
  hidden_reason?: string | null;
  hidden_by?: number | null;
  seller_reply?: string | null;
  seller_reply_at?: string | null;
  admin_reply?: string | null;
  admin_reply_at?: string | null;
  created_at: string;
  updated_at: string;
  product_name?: string; // joined field
  store_name?: string; // joined field
}


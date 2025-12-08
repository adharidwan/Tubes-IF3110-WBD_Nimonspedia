export type ChatUserRole = "BUYER" | "SELLER" | "ADMIN";

export interface ChatRoom {
  store_id: number;
  buyer_id: number;
  store_name?: string;
  store_logo_path?: string | null;
  buyer_name?: string;
  buyer_email?: string;
  last_message?: string | null;
  last_message_time?: string | null;
  unread_count: number;
}

export interface ChatMessage {
  message_id: number;
  store_id: number;
  buyer_id: number;
  sender_id: number;
  message_type: "text" | "image" | "item_preview";
  content: string;
  product_id?: number | null;
  is_read: boolean;
  created_at: string;
}


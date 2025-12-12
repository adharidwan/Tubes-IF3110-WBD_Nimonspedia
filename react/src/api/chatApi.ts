import httpClient from "./http";

const API_BASE = "/api";

export interface ChatRoom {
  store_id: number;
  buyer_id: number;
  store_name?: string;
  store_logo_path?: string | null;
  buyer_name?: string;
  buyer_email?: string;
  last_message_at: string | null;
  unread_count: number;
  last_message?: string | null;
  last_message_type?: "text" | "image" | "item_preview" | null;
  last_product_name?: string | null;
  created_at: string;
}

export interface ChatMessage {
  message_id: number;
  store_id: number;
  buyer_id: number;
  sender_id: number;
  sender_name: string;
  sender_role: "BUYER" | "SELLER";
  message_type: "text" | "image" | "item_preview";
  content: string;
  product_id: number | null;
  product_name?: string | null;
  product_image?: string | null;
  product_price?: number | null;
  buyer_name?: string | null;
  is_read: boolean;
  created_at: string;
  temp_id?: string; // For optimistic updates
}

export interface Store {
  store_id: number;
  store_name: string;
  store_logo_path: string | null;
}

type ApiResponse<T> = {
  success: boolean;
  data?: T;
  message?: string;
  reason?: string | null;
  source?: string | null;
};

export const chatApi = {
  /**
   * Get all chat rooms for current user
   */
  async getRooms(search?: string): Promise<ApiResponse<ChatRoom[]>> {
    const params = new URLSearchParams();
    if (search) params.append("search", search);

    const res = await httpClient.get(`${API_BASE}/chat/rooms?${params.toString()}`);
    return res.data;
  },

  /**
   * Create or get a chat room (buyer only)
   */
  async createRoom(storeId: number): Promise<ApiResponse<ChatRoom>> {
    const res = await httpClient.post(
      `${API_BASE}/chat/rooms`,
      { store_id: storeId },
      { headers: { "Content-Type": "application/json" } }
    );
    return res.data;
  },

  /**
   * Get messages for a specific room
   */
  async getMessages(storeId: number, buyerId: number, limit = 50, before?: string): Promise<ApiResponse<ChatMessage[]>> {
    const params = new URLSearchParams();
    params.append("limit", limit.toString());
    if (before) params.append("before", before);

    const res = await httpClient.get(`${API_BASE}/chat/rooms/${storeId}/${buyerId}/messages?${params.toString()}`);
    return res.data;
  },

  /**
   * Send a new message
   */
  async sendMessage(data: {
    store_id: number;
    buyer_id: number;
    message_type: "text" | "image" | "item_preview";
    content: string;
    product_id?: number;
  }): Promise<ApiResponse<ChatMessage>> {
    const res = await httpClient.post(`${API_BASE}/chat/messages`, data, {
      headers: { "Content-Type": "application/json" },
    });
    return res.data;
  },

  /**
   * Mark messages as read in a room
   */
  async markAsRead(storeId: number, buyerId: number): Promise<ApiResponse<{ count?: number }>> {
    const res = await httpClient.put(`${API_BASE}/chat/rooms/${storeId}/${buyerId}/read`);
    return res.data;
  },

  /**
   * Get available stores for new chat (buyer only)
   */
  async getAvailableStores(search?: string): Promise<ApiResponse<Store[]>> {
    const params = new URLSearchParams();
    if (search) params.append("search", search);

    const res = await httpClient.get(`${API_BASE}/chat/available-stores?${params.toString()}`);
    return res.data;
  },

  /**
   * Get total unread message count
   */
  async getUnreadCount(): Promise<ApiResponse<{ count: number }>> {
    const res = await httpClient.get(`${API_BASE}/chat/unread-count`);
    return res.data;
  },

  /**
   * Upload image for chat
   */
  async uploadImage(file: File): Promise<{ success: boolean; data?: { image_url: string }; message?: string }> {
    const formData = new FormData();
    formData.append("image", file);

    const res = await httpClient.post(`${API_BASE}/chat/upload-image`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    if (res.status < 200 || res.status >= 300) {
      return { success: false, message: `Upload gagal (${res.status})` };
    }
    const contentType = (res.headers as any)?.["content-type"] || "";
    if (typeof contentType === "string" && !contentType.includes("application/json")) {
      return { success: false, message: "Upload gagal: respons tidak valid" };
    }
    return res.data;
  },
};

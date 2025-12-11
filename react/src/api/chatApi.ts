const API_BASE = "http://localhost:8080/api";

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

    const res = await fetch(`${API_BASE}/chat/rooms?${params.toString()}`, {
      credentials: "include",
    });
    return res.json();
  },

  /**
   * Create or get a chat room (buyer only)
   */
  async createRoom(storeId: number): Promise<ApiResponse<ChatRoom>> {
    const res = await fetch(`${API_BASE}/chat/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ store_id: storeId }),
    });
    return res.json();
  },

  /**
   * Get messages for a specific room
   */
  async getMessages(storeId: number, buyerId: number, limit = 50, before?: string): Promise<ApiResponse<ChatMessage[]>> {
    const params = new URLSearchParams();
    params.append("limit", limit.toString());
    if (before) params.append("before", before);

    const res = await fetch(`${API_BASE}/chat/rooms/${storeId}/${buyerId}/messages?${params.toString()}`, {
      credentials: "include",
    });
    return res.json();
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
    const res = await fetch(`${API_BASE}/chat/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(data),
    });
    return res.json();
  },

  /**
   * Mark messages as read in a room
   */
  async markAsRead(storeId: number, buyerId: number): Promise<ApiResponse<{ count?: number }>> {
    const res = await fetch(`${API_BASE}/chat/rooms/${storeId}/${buyerId}/read`, {
      method: "PUT",
      credentials: "include",
    });
    return res.json();
  },

  /**
   * Get available stores for new chat (buyer only)
   */
  async getAvailableStores(search?: string): Promise<ApiResponse<Store[]>> {
    const params = new URLSearchParams();
    if (search) params.append("search", search);

    const res = await fetch(`${API_BASE}/chat/available-stores?${params.toString()}`, {
      credentials: "include",
    });
    return res.json();
  },

  /**
   * Get total unread message count
   */
  async getUnreadCount(): Promise<ApiResponse<{ count: number }>> {
    const res = await fetch(`${API_BASE}/chat/unread-count`, {
      credentials: "include",
    });
    return res.json();
  },

  /**
   * Upload image for chat
   */
  async uploadImage(file: File): Promise<{ success: boolean; data?: { image_url: string }; message?: string }> {
    const formData = new FormData();
    formData.append("image", file);

    const res = await fetch(`${API_BASE}/chat/upload-image`, {
      method: "POST",
      credentials: "include",
      body: formData,
    });

    const contentType = res.headers.get("content-type") || "";
    if (!res.ok) {
      return { success: false, message: `Upload gagal (${res.status})` };
    }

    if (!contentType.includes("application/json")) {
      return { success: false, message: "Upload gagal: respons tidak valid" };
    }

    return res.json();
  },
};

const API_BASE = "http://localhost:8080/api";

async function parseJsonSafe(res: Response) {
  try {
    const body = await res.json();
    return { status: res.status, ...body };
  } catch (err) {
    return { status: res.status, success: false, message: `Invalid response (status ${res.status})` };
  }
}

export interface SellerProduct {
  product_id: number;
  product_name: string;
  stock: number;
}

export const sellerAuctionApi = {
  async listAuctions() {
    const res = await fetch(`${API_BASE}/seller/auctions`, { credentials: "include" });
    return parseJsonSafe(res);
  },

  async createAuction(payload: {
    product_id: number;
    quantity: number;
    starting_price: number;
    min_increment: number;
    start_time: string;
    timezone_offset_minutes?: number;
  }) {
    const res = await fetch(`${API_BASE}/seller/auctions`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return parseJsonSafe(res);
  },

  async cancelAuction(id: number) {
    const res = await fetch(`${API_BASE}/seller/auctions/${id}/cancel`, {
      method: "POST",
      credentials: "include",
    });
    return parseJsonSafe(res);
  },

  async stopAuction(id: number) {
    const res = await fetch(`${API_BASE}/seller/auctions/${id}/stop`, {
      method: "POST",
      credentials: "include",
    });
    return parseJsonSafe(res);
  },

  async listProducts(): Promise<{ status: number; success: boolean; data?: SellerProduct[]; message?: string }> {
    const res = await fetch(`${API_BASE}/seller/products?limit=1000`, { credentials: "include" });
    const json = await parseJsonSafe(res);
    if (json?.data && Array.isArray(json.data)) {
      return { status: json.status, success: true, data: json.data as SellerProduct[] };
    }
    return { status: json.status ?? res.status, success: false, message: json?.message || "Gagal memuat produk" };
  },
};


import httpClient from "./http";

const API_BASE = "/api";

async function parseJsonSafe(resPromise: Promise<any>) {
  try {
    const res = await resPromise;
    const body = res?.data ?? {};
    return { status: res?.status ?? 0, ...body };
  } catch (err: any) {
    return { status: 0, success: false, message: err?.message || "Request failed" };
  }
}

export interface SellerProduct {
  product_id: number;
  product_name: string;
  stock: number;
}

export const sellerAuctionApi = {
  async listAuctions() {
    const res = httpClient.get(`${API_BASE}/seller/auctions`);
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
    const res = httpClient.post(`${API_BASE}/seller/auctions`, payload, {
      headers: { "Content-Type": "application/json" },
    });
    return parseJsonSafe(res);
  },

  async cancelAuction(id: number) {
    const res = httpClient.post(`${API_BASE}/seller/auctions/${id}/cancel`);
    return parseJsonSafe(res);
  },

  async stopAuction(id: number) {
    const res = httpClient.post(`${API_BASE}/seller/auctions/${id}/stop`);
    return parseJsonSafe(res);
  },

  async listProducts(): Promise<{ status: number; success: boolean; data?: SellerProduct[]; message?: string }> {
    const res = httpClient.get(`${API_BASE}/seller/products?limit=1000`);
    const json = await parseJsonSafe(res);
    if (json?.data && Array.isArray(json.data)) {
      return { status: json.status, success: true, data: json.data as SellerProduct[] };
    }
    return { status: json.status ?? 0, success: false, message: json?.message || "Gagal memuat produk" };
  },
};


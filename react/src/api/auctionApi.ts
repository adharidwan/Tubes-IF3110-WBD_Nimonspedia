import httpClient from "./http";

const API_BASE = "/api";

export type ApiResponse<T> = {
  status: number;
  success: boolean;
  message?: string;
  reason?: string | null;
  data?: T;
  [key: string]: any;
};


async function parseJsonSafe<T>(resPromise: Promise<any>): Promise<ApiResponse<T>> {
  try {
    const res = await resPromise;
    const body = (res?.data ?? {}) as Record<string, any>;

    return {
      status: res?.status ?? 0,
      success: body.success ?? true,
      ...body,
    } as ApiResponse<T>;
  } catch (err: any) {
    const status = err?.response?.status ?? 0;
    const body = (err?.response?.data ?? {}) as Record<string, any>;

    return {
      status,
      success: body.success ?? false,
      message: body.message ?? err?.message ?? "Request failed",
      reason: body.reason ?? null,
      ...body, 
    } as ApiResponse<T>;
  }
}


export const auctionApi = {
  async getAuctions(opts: { status?: string; search?: string; page: number; pageSize: number }) {
    const params = new URLSearchParams();
    params.set("page", String(opts.page));
    params.set("limit", String(opts.pageSize));
    if (opts.status) params.set("status", opts.status);
    if (opts.search) params.set("search", opts.search);

    return parseJsonSafe<any>(httpClient.get(`${API_BASE}/auctions?${params.toString()}`));
  },

  async getAuctionById(id: number) {
    return parseJsonSafe<any>(httpClient.get(`${API_BASE}/auctions/${id}`));
  },

  async getRecentBids(id: number, opts?: { limit?: number; offset?: number }) {
    const params = new URLSearchParams();

    if (opts?.limit !== undefined) params.set("limit", String(opts.limit));
    if (opts?.offset !== undefined) params.set("offset", String(opts.offset));

    const qs = params.toString();
    const url = qs ? `${API_BASE}/auctions/${id}/bids?${qs}` : `${API_BASE}/auctions/${id}/bids`;

    return parseJsonSafe<any>(httpClient.get(url));
  },

  async placeBid(auctionId: number, amount: number) {
    return parseJsonSafe<any>(
      httpClient.post(
        `${API_BASE}/auctions/${auctionId}/bid`,
        { amount },
        { headers: { "Content-Type": "application/json" } }
      )
    );
  },

  async cancelAuction(auctionId: number) {
    return parseJsonSafe<any>(httpClient.post(`${API_BASE}/seller/auctions/${auctionId}/cancel`));
  },

  async stopAuction(auctionId: number) {
    return parseJsonSafe<any>(httpClient.post(`${API_BASE}/seller/auctions/${auctionId}/stop`));
  },
};

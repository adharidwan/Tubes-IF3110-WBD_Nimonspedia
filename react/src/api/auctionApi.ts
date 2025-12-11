import httpClient from "./http";

const API_BASE = "/api";

async function parseJsonSafe<T = any>(resPromise: Promise<any>) {
  try {
    const res = await resPromise;
    const body = res?.data ?? {};
    return { status: res?.status ?? 0, ...body } as T & { status: number };
  } catch (err: any) {
    return { status: 0, success: false, message: err?.message || "Request failed" };
  }
}

export const auctionApi = {
  async getAuctions({ status, search, page, pageSize }: { status: string; search: string; page: number; pageSize: number }) {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", pageSize.toString());
    if (status) params.append("status", status);
    if (search) params.append("search", search);

    const res = httpClient.get(`${API_BASE}/auctions?${params.toString()}`);
    return parseJsonSafe(res);
  },

  async getAuctionById(id: number) {
    const res = httpClient.get(`${API_BASE}/auctions/${id}`);
    return parseJsonSafe(res);
  },

  async getRecentBids(id: number, opts?: { limit?: number; offset?: number }) {
    const params = new URLSearchParams();
    if (opts?.limit) params.append("limit", String(opts.limit));
    if (opts?.offset) params.append("offset", String(opts.offset));

    const res = httpClient.get(`${API_BASE}/auctions/${id}/bids?${params.toString()}`);
    return parseJsonSafe(res);
  },

  async placeBid(auctionId: number, amount: number) {
    const res = httpClient.post(
      `${API_BASE}/auctions/${auctionId}/bid`,
      { amount },
      { headers: { "Content-Type": "application/json" } }
    );
    return parseJsonSafe(res);
  },
};

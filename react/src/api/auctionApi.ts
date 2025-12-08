const API_BASE = "http://localhost:8080/api";

async function parseJsonSafe(res: Response) {
  try {
    const body = await res.json();
    return { status: res.status, ...body };
  } catch (err) {
    return { status: res.status, success: false, message: `Invalid response (status ${res.status})` };
  }
}

export const auctionApi = {
  async getAuctions({ status, search, page, pageSize }: { status: string; search: string; page: number; pageSize: number }) {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", pageSize.toString());
    if (status) params.append("status", status);
    if (search) params.append("search", search);

    const res = await fetch(`${API_BASE}/auctions?${params.toString()}`, {
      credentials: "include",
    });
    return parseJsonSafe(res);
  },

  async getAuctionById(id: number) {
    const res = await fetch(`${API_BASE}/auctions/${id}`, {
      credentials: "include",
    });
    return parseJsonSafe(res);
  },

  async getRecentBids(id: number, opts?: { limit?: number; offset?: number }) {
    const params = new URLSearchParams();
    if (opts?.limit) params.append("limit", String(opts.limit));
    if (opts?.offset) params.append("offset", String(opts.offset));

    const res = await fetch(`${API_BASE}/auctions/${id}/bids?${params.toString()}`, {
      credentials: "include",
    });
    return parseJsonSafe(res);
  },

  async placeBid(auctionId: number, amount: number) {
    const res = await fetch(`${API_BASE}/auctions/${auctionId}/bid`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({ amount }),
    });
    return parseJsonSafe(res);
  },
};

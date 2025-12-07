const API_BASE = "http://localhost:8080/api";

export const auctionApi = {
  async getAuctions({ status, search, page, pageSize }: {
    status: string;
    search: string;
    page: number;
    pageSize: number;
  }) {
    const params = new URLSearchParams();
    params.append("page", page.toString());
    params.append("limit", pageSize.toString());
    if (status) params.append("status", status);
    if (search) params.append("search", search);
    
    const res = await fetch(`${API_BASE}/auctions?${params.toString()}`, {
      credentials: 'include'
    });
    return res.json();
  },

  async getAuctionById(id: number) {
    const res = await fetch(`${API_BASE}/auctions/${id}`, {
      credentials: 'include'
    });
    return res.json();
  },

  async getRecentBids(id: number) {
    const res = await fetch(`${API_BASE}/auctions/${id}/bids`, {
      credentials: 'include'
    });
    return res.json();
  },

  async placeBid(auctionId: number, amount: number) {
    const res = await fetch(`${API_BASE}/auctions/${auctionId}/bid`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json" 
      },
      credentials: 'include',
      body: JSON.stringify({ amount }),
    });
    return res.json();
  },
};

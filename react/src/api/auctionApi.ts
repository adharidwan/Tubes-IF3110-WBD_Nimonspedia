const API_BASE = "http://localhost:8080/api"; // nginx → php

export const auctionApi = {
  async getAuctions() {
    const res = await fetch(`${API_BASE}/auctions`);
    return res.json();
  },

  async getAuctionById(id: number) {
    const res = await fetch(`${API_BASE}/auctions/${id}`);
    return res.json();
  },

  async getRecentBids(id: number) {
    const res = await fetch(`${API_BASE}/auctions/${id}/bids`);
    return res.json();
  },

  async placeBid(auctionId: number, amount: number) {
    const res = await fetch(`${API_BASE}/auctions/${auctionId}/bid`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount }),
    });
    return res.json();
  },
};

export const reviewApi = {
  async getReviews(page = 1, limit = 10, search = ""): Promise<any> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      search,
    });
    const token = localStorage.getItem("admin_token"); // or handle generic token
    const res = await fetch(`/api/reviews?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      credentials: "include",
    });
    return res.json();
  },

  async replyReview(reviewId: number, reply: string): Promise<any> {
    const res = await fetch(`/api/reviews/${reviewId}/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ reply }),
    });
    return res.json();
  },

  async toggleHide(reviewId: number, hide: boolean, reason?: string): Promise<any> {
    const endpoint = hide ? "hide" : "unhide";
    const body = hide ? { reason } : {};
    const res = await fetch(`/api/reviews/${reviewId}/${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
    });
    return res.json();
  },
};


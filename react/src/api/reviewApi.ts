import httpClient from "./http";

export const reviewApi = {
  async getReviews(page = 1, limit = 10, search = ""): Promise<any> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      search,
    });
    const token = localStorage.getItem("admin_token"); // or handle generic token
    const res = await httpClient.get(`/api/reviews?${params.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return res.data;
  },

  async replyReview(reviewId: number, reply: string): Promise<any> {
    const res = await httpClient.post(
      `/api/reviews/${reviewId}/reply`,
      { reply },
      { headers: { "Content-Type": "application/json" } }
    );
    return res.data;
  },

  async toggleHide(reviewId: number, hide: boolean, reason?: string): Promise<any> {
    const endpoint = hide ? "hide" : "unhide";
    const body = hide ? { reason } : {};
    const res = await httpClient.post(
      `/api/reviews/${reviewId}/${endpoint}`,
      body,
      { headers: { "Content-Type": "application/json" } }
    );
    return res.data;
  },
};


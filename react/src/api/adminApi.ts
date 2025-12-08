import type { AdminProfile, AdminUser, FlagBundle, FeatureKey, FeatureFlag } from "../types/admin";

const API_BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/$/, "");
const ADMIN_API = `${API_BASE}/api/admin`;

type FlagsPayload = Partial<Record<FeatureKey, Pick<FeatureFlag, "is_enabled" | "reason">>>;

async function parseResponse<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.message || "Permintaan gagal");
  }
  return data as T;
}

export const adminApi = {
  async login(
    email: string,
    password: string
  ): Promise<{ success: boolean; token?: string; user?: AdminProfile; message?: string }> {
    const res = await fetch(`${ADMIN_API}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    return parseResponse(res);
  },

  async me(token: string): Promise<{ success: boolean; data: AdminProfile }> {
    const res = await fetch(`${ADMIN_API}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res);
  },

  async listUsers({
    token,
    search,
    role,
    page,
    pageSize,
  }: {
    token: string;
    search?: string;
    role?: string;
    page: number;
    pageSize: number;
  }): Promise<{ success: boolean; users: AdminUser[]; total: number; totalPages: number; page: number; pageSize: number }> {
    const params = new URLSearchParams();
    params.append("page", String(page));
    params.append("pageSize", String(pageSize));
    if (search) params.append("search", search);
    if (role) params.append("role", role);

    const res = await fetch(`${ADMIN_API}/users?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res);
  },

  async getUserFlags(userId: number, token: string): Promise<{ success: boolean; data: FlagBundle }> {
    const res = await fetch(`${ADMIN_API}/users/${userId}/feature-flags`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res);
  },

  async updateUserFlags(userId: number, flags: FlagsPayload, token: string): Promise<{ success: boolean; data: FlagBundle }> {
    const res = await fetch(`${ADMIN_API}/users/${userId}/feature-flags`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ flags }),
    });
    return parseResponse(res);
  },

  async getGlobalFlags(token: string): Promise<{ success: boolean; data: { global_flags: Record<FeatureKey, FeatureFlag> } }> {
    const res = await fetch(`${ADMIN_API}/global-flags`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return parseResponse(res);
  },

  async updateGlobalFlags(
    flags: FlagsPayload,
    token: string
  ): Promise<{ success: boolean; data: { global_flags: Record<FeatureKey, FeatureFlag> } }> {
    const res = await fetch(`${ADMIN_API}/global-flags`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ flags }),
    });
    return parseResponse(res);
  },
};

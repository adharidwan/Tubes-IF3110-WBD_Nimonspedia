import httpClient from "./http";
import type { AdminProfile, AdminUser, FlagBundle, FeatureKey, FeatureFlag } from "../types/admin";

type FlagsPayload = Partial<Record<FeatureKey, Pick<FeatureFlag, "is_enabled" | "reason">>>;

function ensureOk<T>(res: { status: number; data: any }): T {
  if (res.status < 200 || res.status >= 300) {
    throw new Error(res.data?.message || "Permintaan gagal");
  }
  return res.data as T;
}

export const adminApi = {
  async login(
    email: string,
    password: string
  ): Promise<{ success: boolean; token?: string; user?: AdminProfile; message?: string }> {
    const res = await httpClient.post("/api/admin/login", { email, password });
    return ensureOk(res);
  },

  async me(token: string): Promise<{ success: boolean; data: AdminProfile }> {
    const res = await httpClient.get("/api/admin/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return ensureOk(res);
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

    const res = await httpClient.get(`/api/admin/users?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return ensureOk(res);
  },

  async getUserFlags(userId: number, token: string): Promise<{ success: boolean; data: FlagBundle }> {
    const res = await httpClient.get(`/api/admin/users/${userId}/feature-flags`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return ensureOk(res);
  },

  async updateUserFlags(userId: number, flags: FlagsPayload, token: string): Promise<{ success: boolean; data: FlagBundle }> {
    const res = await httpClient.put(
      `/api/admin/users/${userId}/feature-flags`,
      { flags },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return ensureOk(res);
  },

  async getGlobalFlags(token: string): Promise<{ success: boolean; data: { global_flags: Record<FeatureKey, FeatureFlag> } }> {
    const res = await httpClient.get("/api/admin/global-flags", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return ensureOk(res);
  },

  async updateGlobalFlags(
    flags: FlagsPayload,
    token: string
  ): Promise<{ success: boolean; data: { global_flags: Record<FeatureKey, FeatureFlag> } }> {
    const res = await httpClient.put(
      "/api/admin/global-flags",
      { flags },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return ensureOk(res);
  },
};

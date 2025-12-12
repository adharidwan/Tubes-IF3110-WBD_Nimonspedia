export type FeatureKey = "checkout_enabled" | "chat_enabled" | "auction_enabled";

export type FlagSource = "global" | "user" | "default";

export interface FeatureFlag {
  is_enabled: boolean;
  reason: string | null;
  updated_at?: string | null;
  source?: FlagSource;
}

export interface FlagBundle {
  user_flags: Record<FeatureKey, FeatureFlag>;
  global_flags: Record<FeatureKey, FeatureFlag>;
  effective_flags: Record<FeatureKey, FeatureFlag>;
}

export interface AdminUser {
  user_id: number;
  name: string;
  email: string;
  role: "BUYER" | "SELLER" | "ADMIN";
  balance: number;
  created_at: string;
  disabled_flags?: number;
}

export interface AdminProfile {
  userId?: number;
  user_id?: number;
  email: string;
  name?: string;
  role: "ADMIN";
}



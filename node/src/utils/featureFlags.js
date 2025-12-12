import db from "./db.js";

const FEATURE_KEYS = ["checkout_enabled", "chat_enabled", "auction_enabled"];

function assertFeatureKey(featureName) {
  if (!FEATURE_KEYS.includes(featureName)) {
    throw new Error(`Unknown feature flag: ${featureName}`);
  }
}

export async function getEffectiveFeatureFlag(userId, featureName) {
  assertFeatureKey(featureName);

  const { rows: globalRows } = await db.query(
    `
    SELECT is_enabled, reason, updated_at
    FROM user_feature_access
    WHERE user_id IS NULL AND feature_name = $1
    ORDER BY updated_at DESC
    LIMIT 1
    `,
    [featureName]
  );

  const { rows: userRows } = await db.query(
    `
    SELECT is_enabled, reason, updated_at
    FROM user_feature_access
    WHERE user_id = $1 AND feature_name = $2
    ORDER BY updated_at DESC
    LIMIT 1
    `,
    [userId, featureName]
  );

  const global = globalRows[0];
  const user = userRows[0];

  const globalEnabled = global?.is_enabled ?? true;

  // Global flag is the highest priority - if disabled, feature is disabled regardless of user flag
  if (!globalEnabled) {
    return {
      is_enabled: false,
      source: "global",
      reason: global?.reason ?? null,
    };
  }

  // Only check user flag if global flag is enabled
  const userEnabled = user?.is_enabled ?? true;

  // If user flag is disabled, feature is disabled
  if (!userEnabled) {
    return {
      is_enabled: false,
      source: "user",
      reason: user?.reason ?? null,
    };
  }

  // Both global and user flags are enabled
  return {
    is_enabled: true,
    source: "default",
    reason: null,
  };
}

export async function ensureFeatureEnabled(userId, featureName, friendlyName) {
  const flag = await getEffectiveFeatureFlag(userId, featureName);
  if (!flag.is_enabled) {
    return {
      ok: false,
      status: 403,
      body: {
        success: false,
        message: `${friendlyName} sedang dinonaktifkan`,
        reason: flag.reason,
        source: flag.source,
      },
    };
  }

  return { ok: true, flag };
}

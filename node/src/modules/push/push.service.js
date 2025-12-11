import webpush from "web-push";
import db from "../../utils/db.js";

const DEFAULT_PREFS = {
  chat_enabled: true,
  auction_enabled: true,
  order_enabled: true,
};

const vapidPublicKey = process.env.VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC || "";
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || process.env.VAPID_PRIVATE || "";
const vapidSubject = process.env.VAPID_SUBJECT || "mailto:noreply@nimonspedia.local";

const pushEnabled = Boolean(vapidPublicKey && vapidPrivateKey);

if (pushEnabled) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
} else {
  console.warn("[PUSH] VAPID keys are missing. Push notification delivery is disabled until keys are provided.");
}

async function ensurePreferenceRow(userId) {
  await db.query(
    `
    INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (user_id) DO NOTHING
    `,
    [userId, DEFAULT_PREFS.chat_enabled, DEFAULT_PREFS.auction_enabled, DEFAULT_PREFS.order_enabled]
  );
}

async function getPreferences(userId) {
  const res = await db.query(
    "SELECT chat_enabled, auction_enabled, order_enabled FROM push_preferences WHERE user_id = $1",
    [userId]
  );

  if (!res.rows.length) {
    return { ...DEFAULT_PREFS };
  }

  const row = res.rows[0];
  return {
    chat_enabled: row.chat_enabled ?? true,
    auction_enabled: row.auction_enabled ?? true,
    order_enabled: row.order_enabled ?? true,
  };
}

async function upsertPreferences(userId, prefs = {}) {
  await ensurePreferenceRow(userId);

  const merged = {
    ...DEFAULT_PREFS,
    ...prefs,
  };

  await db.query(
    `
    INSERT INTO push_preferences (user_id, chat_enabled, auction_enabled, order_enabled)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (user_id)
    DO UPDATE SET
      chat_enabled = EXCLUDED.chat_enabled,
      auction_enabled = EXCLUDED.auction_enabled,
      order_enabled = EXCLUDED.order_enabled,
      updated_at = CURRENT_TIMESTAMP
    `,
    [userId, merged.chat_enabled, merged.auction_enabled, merged.order_enabled]
  );

  return merged;
}

async function saveSubscription(userId, subscription) {
  if (!pushEnabled) {
    throw new Error("Push not configured - missing VAPID keys");
  }

  const { endpoint, keys } = subscription || {};
  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    throw new Error("Invalid subscription payload");
  }

  await ensurePreferenceRow(userId);

  await db.query(
    `
    INSERT INTO push_subscriptions (user_id, endpoint, p256dh_key, auth_key)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (endpoint) DO UPDATE SET
      user_id = EXCLUDED.user_id,
      p256dh_key = EXCLUDED.p256dh_key,
      auth_key = EXCLUDED.auth_key,
      created_at = CURRENT_TIMESTAMP
    `,
    [userId, endpoint, keys.p256dh, keys.auth]
  );
}

async function removeSubscription(endpoint) {
  if (!endpoint) return;
  await db.query("DELETE FROM push_subscriptions WHERE endpoint = $1", [endpoint]);
}

async function getSubscriptionsForUser(userId) {
  const res = await db.query(
    "SELECT endpoint, p256dh_key, auth_key FROM push_subscriptions WHERE user_id = $1",
    [userId]
  );
  return res.rows.map((row) => ({
    endpoint: row.endpoint,
    keys: {
      p256dh: row.p256dh_key,
      auth: row.auth_key,
    },
  }));
}

function preferenceAllows(category, prefs) {
  if (!prefs) return true;
  switch (category) {
    case "chat":
      return prefs.chat_enabled ?? true;
    case "auction":
      return prefs.auction_enabled ?? true;
    case "order":
      return prefs.order_enabled ?? true;
    default:
      return true;
  }
}

async function sendNotificationToUser(userId, payload, category = "general") {
  if (!pushEnabled) {
    return { success: false, reason: "disabled" };
  }

  const prefs = await getPreferences(userId);
  if (!preferenceAllows(category, prefs)) {
    return { success: false, reason: "preference_blocked" };
  }

  const subscriptions = await getSubscriptionsForUser(userId);
  if (!subscriptions.length) {
    return { success: false, reason: "no_subscriptions" };
  }

  const results = {
    attempted: subscriptions.length,
    delivered: 0,
    removed: 0,
  };

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, JSON.stringify(payload));
        results.delivered += 1;
      } catch (err) {
        console.error("[PUSH] Failed to send to endpoint:", sub.endpoint, err.statusCode || err.message);
        // Clean up dead endpoints
        if (err?.statusCode === 404 || err?.statusCode === 410) {
          await removeSubscription(sub.endpoint);
          results.removed += 1;
        }
      }
    })
  );

  return { success: true, ...results };
}

async function sendNotificationToMany(userIds = [], payload, category = "general") {
  const unique = Array.from(new Set(userIds.filter(Boolean)));
  return Promise.all(unique.map((id) => sendNotificationToUser(id, payload, category)));
}

export {
  pushEnabled,
  vapidPublicKey,
  getPreferences,
  upsertPreferences,
  saveSubscription,
  removeSubscription,
  sendNotificationToUser,
  sendNotificationToMany,
  preferenceAllows,
  getSubscriptionsForUser,
};



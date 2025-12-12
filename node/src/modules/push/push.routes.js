import {
  getPreferences,
  upsertPreferences,
  saveSubscription,
  removeSubscription,
  sendNotificationToMany,
  pushEnabled,
  vapidPublicKey,
} from "./push.service.js";
import { authenticateSessionFastify } from "../../middleware/auth.js";

const INTERNAL_TOKEN = process.env.PUSH_INTERNAL_TOKEN || "dev-push-token";

function normalizeBoolean(value, fallback = true) {
  if (value === undefined || value === null) return fallback;
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    return value === "true" || value === "1" || value.toLowerCase() === "yes";
  }
  return Boolean(value);
}

export default async function pushRoutes(fastify) {
  fastify.get("/config", async (_request, reply) => {
    return reply.send({
      success: true,
      data: {
        enabled: pushEnabled,
        publicKey: vapidPublicKey,
      },
    });
  });

  fastify.get("/preferences", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    try {
      const prefs = await getPreferences(request.user.user_id);
      return reply.send({ success: true, data: prefs });
    } catch (err) {
      console.error("[PUSH] Failed to fetch preferences:", err);
      return reply.code(500).send({ success: false, message: "Gagal memuat preferensi push" });
    }
  });

  fastify.put("/preferences", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    try {
      const { chat_enabled, auction_enabled, order_enabled } = request.body || {};
      const prefs = await upsertPreferences(request.user.user_id, {
        chat_enabled: normalizeBoolean(chat_enabled),
        auction_enabled: normalizeBoolean(auction_enabled),
        order_enabled: normalizeBoolean(order_enabled),
      });
      return reply.send({ success: true, data: prefs });
    } catch (err) {
      console.error("[PUSH] Failed to update preferences:", err);
      return reply.code(500).send({ success: false, message: "Gagal menyimpan preferensi" });
    }
  });

  fastify.post("/subscriptions", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    try {
      if (!pushEnabled) {
        return reply.code(503).send({
          success: false,
          message: "Push belum dikonfigurasi. Set VAPID_PUBLIC_KEY & VAPID_PRIVATE_KEY.",
        });
      }

      const subscription = request.body?.subscription || request.body;
      await saveSubscription(request.user.user_id, subscription);
      return reply.code(201).send({ success: true, message: "Subscription tersimpan" });
    } catch (err) {
      console.error("[PUSH] Failed to save subscription:", err);
      return reply.code(400).send({ success: false, message: err.message || "Gagal menyimpan subscription" });
    }
  });

  fastify.delete("/subscriptions", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    try {
      const endpoint = request.body?.endpoint || request.query?.endpoint;
      if (!endpoint) {
        return reply.code(400).send({ success: false, message: "endpoint wajib diisi" });
      }
      await removeSubscription(endpoint);
      return reply.send({ success: true });
    } catch (err) {
      console.error("[PUSH] Failed to delete subscription:", err);
      return reply.code(500).send({ success: false, message: "Gagal menghapus subscription" });
    }
  });

  // Internal endpoint for PHP/backend services
  fastify.post("/internal/notify", async (request, reply) => {
    const token = request.headers["x-internal-token"];
    if (!token || token !== INTERNAL_TOKEN) {
      return reply.code(401).send({ success: false, message: "Unauthorized" });
    }

    const { user_id, user_ids, payload, title, body, url, data, tag, category = "general" } = request.body || {};

    const targets = Array.from(
      new Set([...(Array.isArray(user_ids) ? user_ids : []), user_id].filter((id) => Number.isInteger(id)))
    );

    if (!targets.length) {
      return reply.code(400).send({ success: false, message: "user_id atau user_ids wajib diisi" });
    }

    const resolvedPayload =
      payload ||
      {
        title: title || "Nimonspedia",
        body: body || "",
        url: url || "/",
        tag: tag || undefined,
        data: data || {},
      };

    try {
      await sendNotificationToMany(targets, resolvedPayload, category);
      return reply.send({ success: true });
    } catch (err) {
      console.error("[PUSH] Internal notify failed:", err);
      return reply.code(500).send({ success: false, message: "Gagal mengirim notifikasi" });
    }
  });
}



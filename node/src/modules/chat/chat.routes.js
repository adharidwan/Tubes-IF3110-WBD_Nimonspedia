import chatService from "./chat.service.js";
import { authenticateSessionFastify } from "../../middleware/auth.js";
import { ensureFeatureEnabled } from "../../utils/featureFlags.js";
import { sendNotificationToUser } from "../push/push.service.js";

function toNumber(value, defaultValue) {
  const n = Number(value);
  return Number.isNaN(n) || n <= 0 ? defaultValue : n;
}

async function guardChatFeature(user, reply) {
  const result = await ensureFeatureEnabled(user.user_id, "chat_enabled", "Chat");
  if (!result.ok) {
    reply.code(result.status).send(result.body);
    return false;
  }
  return true;
}

export default async function chatRoutes(fastify) {
  // Create/get room (buyer)
  fastify.post("/rooms", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    const user = request.user;
    if (!(await guardChatFeature(user, reply))) return;
    if (user.role !== "BUYER") {
      return reply.code(403).send({ success: false, message: "Hanya buyer yang dapat memulai chat" });
    }

    const { store_id } = request.body || {};
    if (!store_id) {
      return reply.code(400).send({ success: false, message: "store_id wajib diisi" });
    }

    try {
      const room = await chatService.getOrCreateRoom({ storeId: Number(store_id), buyerId: user.user_id });
      if (!room) {
        return reply.code(404).send({ success: false, message: "Toko tidak ditemukan" });
      }
      return reply.send({ success: true, data: room });
    } catch (error) {
      console.error("POST /api/chat/rooms error:", error);
      return reply.code(500).send({ success: false, message: "Gagal membuat room" });
    }
  });

  fastify.get("/rooms", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    const { search = "", page = 1, pageSize = 20 } = request.query || {};
    const user = request.user;
    if (!(await guardChatFeature(user, reply))) return;

    try {
      const pageNum = toNumber(page, 1);
      const limitNum = toNumber(pageSize, 20);
      let data = [];

      if (user.role === "BUYER") {
        data = await chatService.getRoomsForBuyer({
          buyerId: user.user_id,
          search,
          page: pageNum,
          pageSize: limitNum,
        });
      } else if (user.role === "SELLER") {
        if (!user.store_id) {
          return reply.code(400).send({ success: false, message: "Store tidak ditemukan" });
        }

        data = await chatService.getRoomsForSeller({
          storeId: user.store_id,
          search,
          page: pageNum,
          pageSize: limitNum,
          sellerUserId: user.user_id,
        });
      } else {
        return reply.code(403).send({ success: false, message: "Role tidak diizinkan" });
      }

      return reply.send({
        success: true,
        data,
        role: user.role,
        store_id: user.store_id || null,
        user_id: user.user_id,
      });
    } catch (error) {
      console.error("GET /api/chat/rooms error:", error);
      return reply.code(500).send({ success: false, message: "Gagal memuat chat" });
    }
  });

  fastify.get("/rooms/:storeId/:buyerId/messages", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    const { storeId, buyerId } = request.params;
    const { before = null, limit = 50 } = request.query || {};
    const user = request.user;
    if (!(await guardChatFeature(user, reply))) return;

    const storeNum = Number(storeId);
    const buyerNum = Number(buyerId);
    if (!storeNum || !buyerNum) {
      return reply.code(400).send({ success: false, message: "Room tidak valid" });
    }

    if ((user.role === "BUYER" && user.user_id !== buyerNum) || (user.role === "SELLER" && user.store_id !== storeNum)) {
      return reply.code(403).send({ success: false, message: "Akses ditolak" });
    }

    try {
      const messages = await chatService.getMessages({
        storeId: storeNum,
        buyerId: buyerNum,
        before: before || null,
        limit: toNumber(limit, 50),
      });

      return reply.send({
        success: true,
        data: messages.reverse(),
      });
    } catch (error) {
      console.error("GET /api/chat/messages error:", error);
      return reply.code(500).send({ success: false, message: "Gagal memuat pesan" });
    }
  });

  // Send message via REST (fallback/persistence)
  fastify.post("/messages", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    const user = request.user;
    if (!(await guardChatFeature(user, reply))) return;
    const { store_id, buyer_id, message_type = "text", content = "", product_id = null } = request.body || {};

    if (!store_id || !buyer_id || !content.trim()) {
      return reply.code(400).send({ success: false, message: "Data tidak lengkap" });
    }

    // Access control
    if (
      (user.role === "BUYER" && user.user_id !== Number(buyer_id)) ||
      (user.role === "SELLER" && user.store_id !== Number(store_id))
    ) {
      return reply.code(403).send({ success: false, message: "Akses ditolak" });
    }

    try {
      await chatService.createRoomIfNotExists(Number(store_id), Number(buyer_id));
      const message = await chatService.addMessage({
        storeId: Number(store_id),
        buyerId: Number(buyer_id),
        senderId: user.user_id,
        messageType: message_type,
        content: content.trim(),
        productId: product_id,
      });

      // Push notification to counterpart
      try {
        const receiverId =
          user.role === "BUYER" ? (await chatService.getStoreOwner(Number(store_id)))?.user_id : Number(buyer_id);
        if (receiverId && receiverId !== user.user_id) {
          await sendNotificationToUser(
            receiverId,
            {
              title: `Pesan baru dari ${user.name || "Pengguna"}`,
              body: message_type === "image" ? "📷 Mengirim gambar" : content.trim().substring(0, 140),
              url:
                user.role === "BUYER"
                  ? `/chat?store=${store_id}&buyer=${buyer_id}`
                  : `/chat?buyer=${buyer_id}&store=${store_id}`,
              tag: `chat-${store_id}-${buyer_id}`,
              data: {
                type: "chat",
                store_id: Number(store_id),
                buyer_id: Number(buyer_id),
                sender_id: user.user_id,
              },
            },
            "chat"
          );
        }
      } catch (notifyErr) {
        console.error("[CHAT] REST push notification failed:", notifyErr);
      }

      return reply.send({ success: true, data: message });
    } catch (error) {
      console.error("POST /api/chat/messages error:", error);
      return reply.code(500).send({ success: false, message: "Gagal mengirim pesan" });
    }
  });

  // Mark read
  fastify.put("/rooms/:storeId/:buyerId/read", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    const { storeId, buyerId } = request.params;
    const user = request.user;
    if (!(await guardChatFeature(user, reply))) return;

    if (
      (user.role === "BUYER" && user.user_id !== Number(buyerId)) ||
      (user.role === "SELLER" && user.store_id !== Number(storeId))
    ) {
      return reply.code(403).send({ success: false, message: "Akses ditolak" });
    }

    try {
      await chatService.markAsRead({
        storeId: Number(storeId),
        buyerId: Number(buyerId),
        readerId: user.user_id,
      });
      return reply.send({ success: true, message: "OK" });
    } catch (error) {
      console.error("PUT /api/chat/read error:", error);
      return reply.code(500).send({ success: false, message: "Gagal update read" });
    }
  });

  // Available stores for buyer to start chat
  fastify.get("/available-stores", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    const user = request.user;
    if (!(await guardChatFeature(user, reply))) return;
    if (user.role !== "BUYER") {
      return reply.code(403).send({ success: false, message: "Hanya buyer" });
    }

    const { search = "" } = request.query || {};
    try {
      const stores = await chatService.getAvailableStores({ search, limit: 30 });
      return reply.send({ success: true, data: stores });
    } catch (error) {
      console.error("GET /api/chat/available-stores error:", error);
      return reply.code(500).send({ success: false, message: "Gagal memuat toko" });
    }
  });
}

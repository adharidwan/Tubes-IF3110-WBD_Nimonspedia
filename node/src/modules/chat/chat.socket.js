import chatService from "./chat.service.js";

const ROOM_PREFIX = "chat";
const ALLOWED_TYPES = ["text", "image", "item_preview"];

function getRoomName(storeId, buyerId) {
  return `${ROOM_PREFIX}_${storeId}_${buyerId}`;
}

function validateAccess(socket, storeId, buyerId) {
  if (!socket.userRole || !socket.userId) {
    return { ok: false, message: "Authentication required" };
  }

  if (socket.userRole === "BUYER" && socket.userId !== buyerId) {
    return { ok: false, message: "Forbidden" };
  }

  if (socket.userRole === "SELLER" && socket.storeId !== storeId) {
    return { ok: false, message: "Forbidden" };
  }

  return { ok: true };
}

export default function chatHandlers(io, socket) {
  socket.on("join_chat_room", async (payload = {}) => {
    try {
      const storeId = Number(payload.store_id);
      const buyerId = Number(payload.buyer_id);

      if (!storeId || !buyerId) return;

      const canAccess = validateAccess(socket, storeId, buyerId);
      if (!canAccess.ok) {
        return socket.emit("chat_error", { message: canAccess.message });
      }

      await chatService.createRoomIfNotExists(storeId, buyerId);

      const messages = await chatService.getMessages({
        storeId,
        buyerId,
        limit: 50,
      });

      const roomName = getRoomName(storeId, buyerId);
      socket.join(roomName);

      socket.emit("chat_history", {
        store_id: storeId,
        buyer_id: buyerId,
        messages: messages.reverse(),
      });

      await chatService.markAsRead({
        storeId,
        buyerId,
        readerId: socket.userId,
      });

      socket.to(roomName).emit("read_receipt", {
        store_id: storeId,
        buyer_id: buyerId,
        reader_id: socket.userId,
      });
    } catch (error) {
      console.error("join_chat_room error:", error);
      socket.emit("chat_error", { message: "Gagal masuk room" });
    }
  });

  socket.on("send_chat_message", async (payload = {}, callback) => {
    try {
      const storeId = Number(payload.store_id);
      const buyerId = Number(payload.buyer_id);
      const type = (payload.message_type || "text").toLowerCase();
      const rawContent = (payload.content || "").toString().trim();

      if (!storeId || !buyerId) {
        callback?.({ success: false, message: "Invalid room" });
        return;
      }

      const canAccess = validateAccess(socket, storeId, buyerId);
      if (!canAccess.ok) {
        callback?.({ success: false, message: canAccess.message });
        return;
      }

      if (!ALLOWED_TYPES.includes(type)) {
        callback?.({ success: false, message: "Invalid message type" });
        return;
      }

      if (!rawContent) {
        callback?.({ success: false, message: "Pesan kosong" });
        return;
      }

      await chatService.createRoomIfNotExists(storeId, buyerId);

      const message = await chatService.addMessage({
        storeId,
        buyerId,
        senderId: socket.userId,
        messageType: type,
        content: rawContent,
        productId: payload.product_id || null,
      });

      const roomName = getRoomName(storeId, buyerId);
      io.to(roomName).emit("new_chat_message", { message });
      callback?.({ success: true, message });
    } catch (error) {
      console.error("send_chat_message error:", error);
      callback?.({ success: false, message: "Gagal mengirim pesan" });
      socket.emit("chat_error", { message: "Gagal mengirim pesan" });
    }
  });

  socket.on("typing", (payload = {}) => {
    const storeId = Number(payload.store_id);
    const buyerId = Number(payload.buyer_id);

    if (!storeId || !buyerId) return;
    const canAccess = validateAccess(socket, storeId, buyerId);
    if (!canAccess.ok) return;

    const roomName = getRoomName(storeId, buyerId);
    socket.to(roomName).emit("typing", {
      store_id: storeId,
      buyer_id: buyerId,
      user_id: socket.userId,
      role: socket.userRole,
    });
  });

  socket.on("mark_read", async (payload = {}) => {
    try {
      const storeId = Number(payload.store_id);
      const buyerId = Number(payload.buyer_id);
      if (!storeId || !buyerId) return;

      const canAccess = validateAccess(socket, storeId, buyerId);
      if (!canAccess.ok) return;

      await chatService.markAsRead({
        storeId,
        buyerId,
        readerId: socket.userId,
      });

      const roomName = getRoomName(storeId, buyerId);
      socket.to(roomName).emit("read_receipt", {
        store_id: storeId,
        buyer_id: buyerId,
        reader_id: socket.userId,
      });
    } catch (error) {
      console.error("mark_read error:", error);
    }
  });
}

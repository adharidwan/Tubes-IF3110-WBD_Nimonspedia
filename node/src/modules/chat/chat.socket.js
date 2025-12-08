import chatService from "./chat.service.js";

const ROOM_PREFIX = "chat";
const BUYER_PREVIEW_PREFIX = "chat_buyer";
const STORE_PREVIEW_PREFIX = "chat_store";
const ALLOWED_TYPES = ["text", "image", "item_preview"];

function getRoomName(storeId, buyerId) {
  return `${ROOM_PREFIX}_${storeId}_${buyerId}`;
}

function getBuyerPreviewRoom(buyerId) {
  return `${BUYER_PREVIEW_PREFIX}_${buyerId}`;
}

function getStorePreviewRoom(storeId) {
  return `${STORE_PREVIEW_PREFIX}_${storeId}`;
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
  const joinedRooms = new Set();

  // Always join a user-specific preview room so we can push sidebar updates
  if (socket.userRole === "BUYER" && socket.userId) {
    socket.join(getBuyerPreviewRoom(socket.userId));
  } else if (socket.userRole === "SELLER" && socket.storeId) {
    socket.join(getStorePreviewRoom(socket.storeId));
  }

  const broadcastStatus = (online) => {
    io.emit("user_status", {
      user_id: socket.userId,
      role: socket.userRole,
      store_id: socket.storeId || null,
      online,
    });
  };

  // Notify global presence
  broadcastStatus(true);

  function leaveRoom(storeId, buyerId) {
    const roomName = getRoomName(storeId, buyerId);
    if (joinedRooms.has(roomName)) {
      socket.leave(roomName);
      joinedRooms.delete(roomName);
      socket.to(roomName).emit("user_left", {
        store_id: storeId,
        buyer_id: buyerId,
        user_id: socket.userId,
        role: socket.userRole,
      });
    }
  }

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

      // Leave other joined rooms to prevent cross-room leakage
      for (const room of Array.from(joinedRooms)) {
        if (room !== getRoomName(storeId, buyerId)) {
          const [, sId, bId] = room.split("_");
          leaveRoom(Number(sId), Number(bId));
        }
      }

      const roomName = getRoomName(storeId, buyerId);
      socket.join(roomName);
      joinedRooms.add(roomName);

      // Notify presence
      socket.to(roomName).emit("user_joined", {
        store_id: storeId,
        buyer_id: buyerId,
        user_id: socket.userId,
        role: socket.userRole,
      });

      // Send current presence to self (so client knows if peer already online)
      const socketsInRoom = await io.in(roomName).allSockets();
      const hasOther = socketsInRoom.size > 1;
      socket.emit("room_presence", {
        store_id: storeId,
        buyer_id: buyerId,
        has_other: hasOther,
      });

      const messages = await chatService.getMessages({
        storeId,
        buyerId,
        limit: 50,
      });

      socket.emit("chat_history", {
        store_id: storeId,
        buyer_id: buyerId,
        messages: messages.reverse(),
      });
    } catch (error) {
      console.error("join_chat_room error:", error);
      socket.emit("chat_error", { message: "Gagal masuk room" });
    }
  });

  socket.on("leave_chat_room", (payload = {}) => {
    const storeId = Number(payload.store_id);
    const buyerId = Number(payload.buyer_id);
    if (!storeId || !buyerId) return;
    const canAccess = validateAccess(socket, storeId, buyerId);
    if (!canAccess.ok) return;
    leaveRoom(storeId, buyerId);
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
      // Also push lightweight preview updates so sidebar can update in real-time
      io.to(getBuyerPreviewRoom(buyerId)).emit("room_preview", { message });
      if (storeId) {
        io.to(getStorePreviewRoom(storeId)).emit("room_preview", { message });
      }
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

  socket.on("stop_typing", (payload = {}) => {
    const storeId = Number(payload.store_id);
    const buyerId = Number(payload.buyer_id);

    if (!storeId || !buyerId) return;
    const canAccess = validateAccess(socket, storeId, buyerId);
    if (!canAccess.ok) return;

    const roomName = getRoomName(storeId, buyerId);
    socket.to(roomName).emit("stop_typing", {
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

  socket.on("disconnect", () => {
    for (const roomName of joinedRooms) {
      const parts = roomName.split("_"); // chat_{store}_{buyer}
      const storeId = Number(parts[1]);
      const buyerId = Number(parts[2]);
      socket.to(roomName).emit("user_left", {
        store_id: storeId,
        buyer_id: buyerId,
        user_id: socket.userId,
        role: socket.userRole,
      });
    }
    broadcastStatus(false);
  });
}

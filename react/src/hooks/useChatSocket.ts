import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import type { ChatMessage } from "../api/chatApi";

type SocketEvents = {
  onMessage: (msg: ChatMessage) => void;
  onRoomPreview?: (msg: ChatMessage) => void;
  onTyping: (data: { user_id: number; user_name?: string; role: string }) => void;
  onStopTyping: (data: { user_id: number; role: string }) => void;
  onMessagesRead: (data: { user_id: number; role: string; store_id: number; buyer_id: number }) => void;
  onPresence?: (payload: { store_id: number; buyer_id: number; has_other: boolean }) => void;
  onHistory?: (payload: { store_id: number; buyer_id: number; messages: ChatMessage[] }) => void;
  onUserStatus?: (payload: { user_id: number; role: string; store_id: number | null; online: boolean }) => void;
  onUserJoined?: (data: any) => void;
  onUserLeft?: (data: any) => void;
  onError?: (data: { message: string }) => void;
};

export function useChatSocket(events: SocketEvents, enabled = true) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const currentRoom = useRef<{ store_id: number; buyer_id: number } | null>(null);
  const eventsRef = useRef(events);

  // Update events ref when events change
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  useEffect(() => {
    // Disconnect when disabled (e.g., user not authenticated)
    if (!enabled) {
      if (socketRef.current) {
        socketRef.current.removeAllListeners();
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      currentRoom.current = null;
      setIsConnected(false);
      return;
    }

    // Only create socket once
    if (socketRef.current) return;

    const socket = io("http://localhost:3000", {
      path: "/socket.io/",
      withCredentials: true,
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      setIsConnected(true);
      // Rejoin current room after reconnect
      if (currentRoom.current) {
        socket.emit("join_chat_room", { ...currentRoom.current });
        // Trigger reconnection event for history reload
        if (eventsRef.current.onUserJoined) {
          eventsRef.current.onUserJoined({ reconnected: true });
        }
      }
    });
    socket.on("disconnect", () => setIsConnected(false));

    socket.on("new_chat_message", ({ message }) => {
      if (message) eventsRef.current.onMessage(message);
    });

    socket.on("room_preview", (payload) => {
      if (payload?.message && eventsRef.current.onRoomPreview) {
        eventsRef.current.onRoomPreview(payload.message);
      }
    });

    socket.on("chat_history", (payload) => {
      if (payload?.messages && eventsRef.current.onHistory) {
        eventsRef.current.onHistory(payload);
      }
    });

    socket.on("typing", (data) => eventsRef.current.onTyping(data));
    socket.on("stop_typing", (data) => eventsRef.current.onStopTyping?.(data));
    socket.on("read_receipt", (data) => eventsRef.current.onMessagesRead(data));
    socket.on("user_joined", (data) => eventsRef.current.onUserJoined?.(data));
    socket.on("user_left", (data) => eventsRef.current.onUserLeft?.(data));
    socket.on("room_presence", (data) => eventsRef.current.onPresence?.(data));

    socket.on("chat_error", (data) => {
      eventsRef.current.onError?.(data);
    });

    socket.on("user_status", (payload) => {
      eventsRef.current.onUserStatus?.(payload);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled]);

  const joinRoom = (store_id: number, buyer_id: number) => {
    // leave previous room to avoid receiving other rooms' events
    if (currentRoom.current && (currentRoom.current.store_id !== store_id || currentRoom.current.buyer_id !== buyer_id)) {
      socketRef.current?.emit("leave_chat_room", { ...currentRoom.current });
    }
    currentRoom.current = { store_id, buyer_id };
    socketRef.current?.emit("join_chat_room", { store_id, buyer_id });
  };

  const leaveRoom = () => {
    if (currentRoom.current) {
      socketRef.current?.emit("leave_chat_room", { ...currentRoom.current });
    }
    currentRoom.current = null;
  };

  const sendMessage = (payload: { message_type: string; content: string; temp_id?: string; product_id?: number }) => {
    if (!currentRoom.current) return;
    socketRef.current?.emit("send_chat_message", {
      ...currentRoom.current,
      ...payload,
    });
  };

  const sendTyping = () => {
    if (!currentRoom.current) return;
    socketRef.current?.emit("typing", currentRoom.current);
  };

  const sendStopTyping = () => {
    if (!currentRoom.current) return;
    socketRef.current?.emit("stop_typing", currentRoom.current);
  };

  const markAsRead = () => {
    if (!currentRoom.current) return;
    socketRef.current?.emit("mark_read", currentRoom.current);
  };

  return {
    socket: socketRef.current,
    isConnected,
    joinRoom,
    leaveRoom,
    sendMessage,
    sendTyping,
    sendStopTyping,
    markAsRead,
  };
}

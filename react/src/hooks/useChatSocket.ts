import { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import type { ChatMessage } from "../api/chatApi";

type SocketEvents = {
  onMessage: (msg: ChatMessage) => void;
  onTyping: (data: { user_id: number; user_name?: string; role: string }) => void;
  onStopTyping: (data: { user_id: number; role: string }) => void;
  onMessagesRead: (data: { user_id: number; role: string; store_id: number; buyer_id: number }) => void;
  onHistory?: (payload: { store_id: number; buyer_id: number; messages: ChatMessage[] }) => void;
  onUserJoined?: (data: any) => void;
  onUserLeft?: (data: any) => void;
  onError?: (data: { message: string }) => void;
};

export function useChatSocket(events: SocketEvents) {
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const currentRoom = useRef<{ store_id: number; buyer_id: number } | null>(null);
  const eventsRef = useRef(events);

  // Update events ref when events change
  useEffect(() => {
    eventsRef.current = events;
  }, [events]);

  useEffect(() => {
    // Only create socket once
    if (socketRef.current) return;

    const socket = io("http://localhost:3000", {
      path: "/socket.io/",
      withCredentials: true,
      transports: ["websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => setIsConnected(true));
    socket.on("disconnect", () => setIsConnected(false));

    socket.on("new_chat_message", ({ message }) => {
      if (message) eventsRef.current.onMessage(message);
    });

    socket.on("chat_history", (payload) => {
      if (payload?.messages && eventsRef.current.onHistory) {
        eventsRef.current.onHistory(payload);
      }
    });

    socket.on("typing", (data) => eventsRef.current.onTyping(data));
    socket.on("read_receipt", (data) => eventsRef.current.onMessagesRead(data));

    socket.on("chat_error", (data) => {
      eventsRef.current.onError?.(data);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

  const joinRoom = (store_id: number, buyer_id: number) => {
    currentRoom.current = { store_id, buyer_id };
    socketRef.current?.emit("join_chat_room", { store_id, buyer_id });
  };

  const leaveRoom = () => {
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
    // not implemented on server, optional no-op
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

import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { chatApi, type ChatRoom, type ChatMessage, type Store } from "../api/chatApi";
import { useChatSocket } from "../hooks/useChatSocket";
import BuyerNavbar from "../components/BuyerNavbar";
import httpClient from "../api/http";

const urlBase64ToUint8Array = (base64String: string) => {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

interface User {
  user_id: number;
  role: "BUYER" | "SELLER";
  name: string;
  email: string;
}

type ProductPreview = {
  product_id: number;
  product_name: string;
  product_image?: string | null;
  product_price?: number | null;
  main_image_path?: string | null;
  price?: number | null;
  store_id?: number | null;
};

export default function ChatPage() {
  const [user, setUser] = useState<User | null>(null);
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [searchRooms, setSearchRooms] = useState("");
  const [isLoadingRooms, setIsLoadingRooms] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isTyping, setIsTyping] = useState<{ userId: number; name: string } | null>(null);
  const [otherOnline, setOtherOnline] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [availableStores, setAvailableStores] = useState<Store[]>([]);
  const [searchStores, setSearchStores] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSellerMenuOpen, setIsSellerMenuOpen] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [toasts, setToasts] = useState<Array<{ id: string; type: "success" | "error"; message: string }>>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [featureBlocked, setFeatureBlocked] = useState<{
    message: string;
    reason?: string | null;
    source?: string | null;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingSendTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingDisplayTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const currentRoomRef = useRef<{ store_id: number; buyer_id: number } | null>(null);
  const markAsReadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasMarkedReadRef = useRef<boolean>(false);
  const pushSetupRef = useRef<boolean>(false);
  const lastLoadOlderRef = useRef<number>(0);
  const joinedRoomsRef = useRef<Set<string>>(new Set());
  const markAsReadFnRef = useRef<(() => void) | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [productIdInput, setProductIdInput] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [productOptions, setProductOptions] = useState<ProductPreview[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [buyerOnlineMap, setBuyerOnlineMap] = useState<Record<number, boolean>>({});
  const [storeOnlineMap, setStoreOnlineMap] = useState<Record<number, boolean>>({});
  const [pendingBuyerRoom, setPendingBuyerRoom] = useState<number | null>(null);

  const pushToast = useCallback((type: "success" | "error", message: string) => {
    const id = `${Date.now()}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  }, []);

  const handleFeatureBlocked = useCallback(
    (payload: { message?: string; reason?: string | null; source?: string | null }) => {
      const msg = payload.message || "Chat sedang dinonaktifkan";
      setFeatureBlocked({
        message: msg,
        reason: payload.reason ?? null,
        source: payload.source ?? null,
      });
      pushToast("error", msg);
    },
    [pushToast]
  );

  const storeLogoUrl = (path?: string | null) => (path ? `http://localhost:8080${path}?v=${Date.now()}` : null);

  const getAvatarPlaceholder = (name?: string) => {
    if (!name) return "?";
    const initials = name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
    return initials;
  };

  const productImageUrl = (path?: string | null) => {
    if (!path) return "/default-store.png";
    const normalized = path.startsWith("http://") || path.startsWith("https://") ? path : `http://localhost:8080${path}`;
    return `${normalized}${normalized.includes("?") ? "&" : "?"}v=${Date.now()}`;
  };

  const sanitize = (text: string) =>
    text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

  const ensurePushSubscription = useCallback(async () => {
    if (pushSetupRef.current) return;
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return;

    try {
      const configRes = await httpClient.get("/api/push/config");
      const configJson = configRes.data;
      const enabled = configJson?.data?.enabled;
      const publicKey = configJson?.data?.publicKey;
      if (!enabled || !publicKey) {
        console.warn("[Chat] Push notification is not configured, skipping subscription");
        return;
      }

      const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (permission !== "granted") {
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ||
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));

      await httpClient.post("/api/push/subscriptions", { subscription }, { headers: { "Content-Type": "application/json" } });

      pushSetupRef.current = true;
    } catch (err) {
      console.error("[Chat] Failed to set up push subscription", err);
    }
  }, []);

  const CheckIcon = ({ status }: { status: "sent" | "delivered" | "read" }) => {
    if (status === "sent") {
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="w-4 h-4 text-gray-400"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round">
          <title>Terkirim</title>
          <path d="M5 13l4 4L19 7" />
        </svg>
      );
    }

    if (status === "delivered") {
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="w-4 h-4 text-gray-500"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round">
          <title>Tersampaikan</title>
          <path d="M3 13l4 4L15 5" />
          <path d="M9 13l4 4L21 5" />
        </svg>
      );
    }

    // Read status - bright blue for clear visibility
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        className="w-4 h-4 text-blue-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round">
        <title>Sudah dibaca</title>
        <path d="M3 13l4 4L15 5" />
        <path d="M9 13l4 4L21 5" />
      </svg>
    );
  };

  const getMessageStatus = (msg: ChatMessage): "sent" | "delivered" | "read" => {
    if (msg.sender_id !== user?.user_id) return "read";
    if (msg.is_read) return "read";

    const counterpartOnline =
      user?.role === "BUYER" ? storeOnlineMap[msg.store_id] ?? false : buyerOnlineMap[msg.buyer_id] ?? false;

    return counterpartOnline ? "delivered" : "sent";
  };

  const findRoomStoreName = useCallback(
    (storeId: number, buyerId: number) => {
      if (activeRoom && activeRoom.store_id === storeId && activeRoom.buyer_id === buyerId) {
        return activeRoom.store_name;
      }
      const r = rooms.find((room) => room.store_id === storeId && room.buyer_id === buyerId);
      return r?.store_name;
    },
    [activeRoom, rooms]
  );

  const findRoomBuyerName = useCallback(
    (storeId: number, buyerId: number) => {
      if (activeRoom && activeRoom.store_id === storeId && activeRoom.buyer_id === buyerId) {
        return activeRoom.buyer_name;
      }
      const r = rooms.find((room) => room.store_id === storeId && room.buyer_id === buyerId);
      return r?.buyer_name;
    },
    [activeRoom, rooms]
  );

  const getDisplaySender = useCallback(
    (msg: ChatMessage) => {
      if (msg.sender_id === user?.user_id) return "Anda";
      if (user?.role === "BUYER") {
        return findRoomStoreName(msg.store_id, msg.buyer_id) || msg.sender_name || "Toko";
      }
      // Seller view: prefer buyer_name from room if missing in message payload
      return msg.buyer_name || findRoomBuyerName(msg.store_id, msg.buyer_id) || msg.sender_name || "Pengguna";
    },
    [user, findRoomStoreName, findRoomBuyerName]
  );

  const refreshRooms = useCallback(async () => {
    if (!user) {
      joinedRoomsRef.current.clear();
      setRooms([]);
      return;
    }

    try {
      setIsLoadingRooms(true);
      const res = await chatApi.getRooms(searchRooms);
      if (res.success) {
        setRooms(res.data || []);
      } else if (res.message?.toLowerCase().includes("nonaktif")) {
        handleFeatureBlocked(res);
      }
    } catch (error) {
      console.error("Failed to fetch rooms:", error);
    } finally {
      setIsLoadingRooms(false);
    }
  }, [user, searchRooms, handleFeatureBlocked]);

  // Socket event handlers
  const socketEvents = {
    onMessage: useCallback(
      (message: ChatMessage) => {
        // Update room preview/unread for all rooms
        setRooms((prev) =>
          [...prev]
            .map((room) =>
              room.store_id === message.store_id && room.buyer_id === message.buyer_id
                ? {
                    ...room,
                    last_message: message.content,
                    last_message_type: message.message_type,
                    last_message_at: message.created_at,
                    last_product_name: message.product_name || null,
                    unread_count:
                      message.sender_id !== user?.user_id
                        ? room.unread_count +
                          (activeRoom && activeRoom.store_id === room.store_id && activeRoom.buyer_id === room.buyer_id ? 0 : 1)
                        : room.unread_count,
                  }
                : room
            )
            .sort((a, b) => new Date(b.last_message_at || 0).getTime() - new Date(a.last_message_at || 0).getTime())
        );

        // Only append to messages list if this is the active room
        if (!activeRoom || activeRoom.store_id !== message.store_id || activeRoom.buyer_id !== message.buyer_id) {
          return;
        }

        setMessages((prev) => {
          // Skip if already have this message_id
          if (message.message_id > 0 && prev.some((m) => m.message_id === message.message_id)) {
            return prev;
          }

          // Reconcile optimistic message (message_id === -1) with same sender & content
          const idx = prev.findIndex(
            (m) =>
              m.message_id === -1 &&
              m.sender_id === message.sender_id &&
              m.message_type === message.message_type &&
              m.content === message.content
          );

          if (idx !== -1) {
            const next = [...prev];
            next[idx] = message;
            return next;
          }

          return [...prev, message];
        });

        // If we're in this room and the message is from the other user, allow/trigger re-mark-as-read
        if (
          activeRoom &&
          activeRoom.store_id === message.store_id &&
          activeRoom.buyer_id === message.buyer_id &&
          message.sender_id !== user?.user_id
        ) {
          hasMarkedReadRef.current = false;
          // markActiveRoomAsRead is declared later; use ref to avoid TDZ
          markAsReadFnRef.current?.();
          setRooms((prev) =>
            prev.map((room) =>
              room.store_id === message.store_id && room.buyer_id === message.buyer_id ? { ...room, unread_count: 0 } : room
            )
          );
        }

        // Update global online map from activity
        if (message.sender_id !== user?.user_id) {
          if (user?.role === "BUYER") {
            setStoreOnlineMap((prev) => ({ ...prev, [message.store_id]: true }));
          } else {
            setBuyerOnlineMap((prev) => ({ ...prev, [message.buyer_id]: true }));
          }
        }
      },
      // markActiveRoomAsRead is declared later; exclude to avoid TDZ
      [user, activeRoom]
    ),

    onRoomPreview: useCallback(
      (message: ChatMessage) => {
        // Active room will already be handled by the normal message event
        if (activeRoom && activeRoom.store_id === message.store_id && activeRoom.buyer_id === message.buyer_id) {
          return;
        }

        setRooms((prev) => {
          const idx = prev.findIndex((room) => room.store_id === message.store_id && room.buyer_id === message.buyer_id);

          if (idx === -1) {
            // Room not loaded yet; refresh list so sidebar can show it
            refreshRooms();
            return prev;
          }

          const updated = [...prev];
          const current = updated[idx];
          updated[idx] = {
            ...current,
            last_message: message.content,
            last_message_type: message.message_type,
            last_message_at: message.created_at,
            unread_count:
              message.sender_id !== user?.user_id
                ? current.unread_count +
                  (activeRoom && activeRoom.store_id === current.store_id && activeRoom.buyer_id === current.buyer_id ? 0 : 1)
                : current.unread_count,
          };

          return updated.sort((a, b) => new Date(b.last_message_at || 0).getTime() - new Date(a.last_message_at || 0).getTime());
        });

        // Update global online map from preview (activity)
        if (message.sender_id !== user?.user_id) {
          if (user?.role === "BUYER") {
            setStoreOnlineMap((prev) => ({ ...prev, [message.store_id]: true }));
          } else {
            setBuyerOnlineMap((prev) => ({ ...prev, [message.buyer_id]: true }));
          }
        }
      },
      // markActiveRoomAsRead is declared later; exclude to avoid TDZ
      [activeRoom, refreshRooms, user?.user_id, user?.role]
    ),

    onMessageSent: useCallback((data: { temp_id: string; success: boolean }) => {
      console.log("Message sent confirmation:", data);
    }, []),

    onTyping: useCallback(
      (data: { user_id: number; user_name?: string; role: string; store_id?: number; buyer_id?: number }) => {
        if (
          !activeRoom ||
          data.store_id !== activeRoom.store_id ||
          data.buyer_id !== activeRoom.buyer_id ||
          data.user_id === user?.user_id
        ) {
          return;
        }
        const otherName = user?.role === "BUYER" ? activeRoom.store_name ?? "Pengguna" : activeRoom.buyer_name ?? "Pengguna";
        setIsTyping({ userId: data.user_id, name: otherName });
        // Auto-clear typing indicator after 3s in case stop_typing not received
        if (typingDisplayTimeoutRef.current) clearTimeout(typingDisplayTimeoutRef.current);
        typingDisplayTimeoutRef.current = setTimeout(() => {
          setIsTyping((prev) => (prev?.userId === data.user_id ? null : prev));
        }, 3000);
      },
      [activeRoom, user]
    ),

    onStopTyping: useCallback(
      (data: { user_id: number; role: string; store_id?: number; buyer_id?: number }) => {
        if (!activeRoom || data.store_id !== activeRoom.store_id || data.buyer_id !== activeRoom.buyer_id) return;
        setIsTyping((prev) => (prev?.userId === data.user_id ? null : prev));
        if (typingDisplayTimeoutRef.current) {
          clearTimeout(typingDisplayTimeoutRef.current);
          typingDisplayTimeoutRef.current = null;
        }
      },
      [activeRoom]
    ),

    onMessagesRead: useCallback(
      (data: { reader_id?: number; user_id?: number; role: string; store_id: number; buyer_id: number }) => {
        if (!activeRoom || data.store_id !== activeRoom.store_id || data.buyer_id !== activeRoom.buyer_id) return;
        // Reader is the counterpart; mark messages we sent as read
        setMessages((prev) => prev.map((msg) => (msg.sender_id === user?.user_id ? { ...msg, is_read: true } : msg)));
      },
      [activeRoom, user?.user_id]
    ),

    onUserJoined: useCallback(
      (data: { user_id?: number; role?: string; store_id?: number; buyer_id?: number; reconnected?: boolean }) => {
        // Handle reconnection: reload history if we're in a room
        if (data.reconnected && activeRoom) {
          console.log("[ChatPage] Reconnected, reloading history for active room");
          setIsLoadingMessages(true);
          setMessages([]);
          // History will be loaded via chat_history event from server
          return;
        }
        if (!activeRoom || data.store_id !== activeRoom.store_id || data.buyer_id !== activeRoom.buyer_id) return;
        if (data.user_id !== user?.user_id) {
          setOtherOnline(true);
        }
      },
      [activeRoom, user]
    ),

    onUserLeft: useCallback(
      (data: { user_id: number; role: string; store_id?: number; buyer_id?: number }) => {
        if (!activeRoom || data.store_id !== activeRoom.store_id || data.buyer_id !== activeRoom.buyer_id) return;
        if (data.user_id !== user?.user_id) {
          setOtherOnline(false);
          setIsTyping((prev) => (prev?.userId === data.user_id ? null : prev));
        }
      },
      [activeRoom, user]
    ),

    onPresence: useCallback(
      (payload: { store_id: number; buyer_id: number; has_other: boolean }) => {
        if (activeRoom && payload.store_id === activeRoom.store_id && payload.buyer_id === activeRoom.buyer_id) {
          setOtherOnline(payload.has_other);
        }
      },
      [activeRoom]
    ),

    onUserStatus: useCallback(
      (payload: { user_id: number; role: string; store_id: number | null; online: boolean }) => {
        if (payload.role === "BUYER") {
          setBuyerOnlineMap((prev) => ({ ...prev, [payload.user_id]: payload.online }));
          if (!payload.online && activeRoom && payload.user_id === activeRoom.buyer_id && user?.role === "SELLER") {
            setOtherOnline(false);
          }
        } else if (payload.role === "SELLER" && payload.store_id) {
          setStoreOnlineMap((prev) => ({ ...prev, [payload.store_id!]: payload.online }));
          if (!payload.online && activeRoom && payload.store_id === activeRoom.store_id && user?.role === "BUYER") {
            setOtherOnline(false);
          }
        }
      },
      [activeRoom, user?.role]
    ),

    onError: useCallback(
      (error: { message: string; reason?: string | null; source?: string | null }) => {
        console.error("Chat error:", error);
        const msg = error?.message || "Chat error";
        const lower = msg.toLowerCase();
        if (lower.includes("nonaktif")) {
          handleFeatureBlocked(error);
          return;
        }
        pushToast("error", msg);
      },
      [handleFeatureBlocked, pushToast]
    ),
    onHistory: useCallback(
      (payload: { store_id: number; buyer_id: number; messages: ChatMessage[] }) => {
        // Only apply history to active room
        if (activeRoom && payload.store_id === activeRoom.store_id && payload.buyer_id === activeRoom.buyer_id) {
          setMessages(payload.messages || []);
          setIsLoadingMessages(false);
        }
      },
      [activeRoom]
    ),
  };

  const { joinRoom, sendMessage, sendTyping, sendStopTyping, markAsRead, isConnected } = useChatSocket(socketEvents, !!user);

  useEffect(() => {
    markAsReadFnRef.current = markAsRead;
  }, [markAsRead]);

  const markActiveRoomAsRead = useCallback(() => {
    if (!activeRoom) return;
    hasMarkedReadRef.current = true;
    markAsRead();
    setRooms((prev) =>
      prev.map((room) =>
        room.store_id === activeRoom.store_id && room.buyer_id === activeRoom.buyer_id ? { ...room, unread_count: 0 } : room
      )
    );

    // Mark local delivered/read maps for current room
    if (user?.role === "BUYER") {
      setStoreOnlineMap((prev) => ({ ...prev, [activeRoom.store_id]: true }));
    } else {
      setBuyerOnlineMap((prev) => ({ ...prev, [activeRoom.buyer_id]: true }));
    }
  }, [activeRoom, markAsRead, user?.role]);

  // Fetch user info and check feature flag
  useEffect(() => {
    const fetchUser = async () => {
      try {
        // First check feature flag
        const flagRes = await httpClient.get(`/api/feature-flags/me`, {
          params: { ts: Date.now() },
        });
        
        if (flagRes.data?.success && flagRes.data?.data?.chat_enabled) {
          const flagData = flagRes.data.data.chat_enabled;
          const chatEnabled = flagData.hasOwnProperty('is_enabled') ? flagData.is_enabled : true;
          
          if (!chatEnabled) {
            handleFeatureBlocked({
              message: flagData.reason || "Chat sedang dinonaktifkan",
              reason: flagData.reason ?? null,
              source: flagData.source ?? null,
            });
            setAuthError("Chat feature disabled");
            return;
          }
        }

        const res = await httpClient.get(`/api/auth/check`, {
          params: { ts: Date.now() },
        });

        if (res.status < 200 || res.status >= 300) {
          console.error("Auth check HTTP error:", res.status);
          setAuthError(`Auth check HTTP ${res.status}`);
          return;
        }

        const data = res.data;

        // PHP backend response: { success: boolean, user: { id, name, email, role } }
        if (data.success && data.user) {
          setUser({
            user_id: data.user.id,
            role: data.user.role,
            name: data.user.name,
            email: data.user.email,
          });
          setAuthError(null);
          return;
        }

        // Legacy shape: { authenticated: true, user_id, role, name, email }
        if (data.authenticated) {
          setUser({
            user_id: data.user_id,
            role: data.role,
            name: data.name,
            email: data.email,
          });
          setAuthError(null);
          return;
        }

        console.error("Auth check failed or user missing", data);
        setAuthError("Gagal verifikasi sesi. Silakan login ulang.");
      } catch (error) {
        console.error("Failed to fetch user:", error);
        setAuthError("Gagal memanggil auth/check. Coba login ulang.");
      }
    };

    fetchUser();
  }, []);

  // Reset online indicators when user is not authenticated
  useEffect(() => {
    if (!user) {
      setBuyerOnlineMap({});
      setStoreOnlineMap({});
      setOtherOnline(false);
    }
  }, [user]);

  // Register service worker + push subscription so chat notifications can arrive
  useEffect(() => {
    if (user) {
      ensurePushSubscription();
    }
  }, [user, ensurePushSubscription]);

  // Capture buyer query param to open specific room for sellers
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const buyerParam = params.get("buyer");
    if (buyerParam) {
      setPendingBuyerRoom(parseInt(buyerParam, 10));
    }
  }, []);

  // Capture product query param (e.g., from product detail)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const productParam = params.get("product");
    if (productParam) {
      const parsed = parseInt(productParam, 10);
      if (!Number.isNaN(parsed)) {
        // For now, product param is handled on product detail; no-op on chat page
      }
    }
  }, []);

  // Handle store query parameter
  useEffect(() => {
    if (!user || user.role !== "BUYER") return;

    const params = new URLSearchParams(window.location.search);
    const storeId = params.get("store");

    if (storeId) {
      // Create or open chat with this store
      const openStoreChat = async () => {
        try {
          const res = await chatApi.createRoom(parseInt(storeId));
          if (res.success && res.data) {
            const room = res.data;
            setActiveRoom(room);
            // Remove query parameter
            window.history.replaceState({}, "", "/chat");
          } else if (res.message?.toLowerCase().includes("nonaktif")) {
            handleFeatureBlocked(res);
          }
        } catch (error) {
          console.error("Failed to open chat with store:", error);
        }
      };
      openStoreChat();
    }
  }, [user, handleFeatureBlocked]);

  // Open target buyer room for seller when available
  useEffect(() => {
    if (!user || user.role !== "SELLER" || !pendingBuyerRoom) return;
    const targetRoom = rooms.find((r) => r.buyer_id === pendingBuyerRoom);
    if (targetRoom) {
      setActiveRoom(targetRoom);
      setPendingBuyerRoom(null);
      window.history.replaceState({}, "", "/chat");
    }
  }, [user, rooms, pendingBuyerRoom]);

  // Fetch rooms with debounce (300ms) when search changes
  useEffect(() => {
    if (!user) return;
    const t = setTimeout(() => {
      refreshRooms();
    }, 300);
    return () => clearTimeout(t);
  }, [user, searchRooms, refreshRooms]);

  const counterpartOnline = useMemo(() => {
    if (!activeRoom || !user) return false;
    const globalOnline =
      user.role === "BUYER" ? storeOnlineMap[activeRoom.store_id] ?? false : buyerOnlineMap[activeRoom.buyer_id] ?? false;
    // If sedang satu room, otherOnline sudah true; gunakan OR agar status online tidak hanya bergantung room
    return globalOnline || otherOnline;
  }, [activeRoom, user, storeOnlineMap, buyerOnlineMap, otherOnline]);

  // Load messages when room changes (socket history handles main load)
  useEffect(() => {
    if (!activeRoom) {
      currentRoomRef.current = null;
      return;
    }

    // Check if already in this room
    if (currentRoomRef.current?.store_id === activeRoom.store_id && currentRoomRef.current?.buyer_id === activeRoom.buyer_id) {
      console.log("[ChatPage] Already in room, skipping join");
      return;
    }

    console.log("[ChatPage] Joining room:", activeRoom.store_id, activeRoom.buyer_id);

    // Update current room ref
    currentRoomRef.current = { store_id: activeRoom.store_id, buyer_id: activeRoom.buyer_id };
    hasMarkedReadRef.current = false;

    // reset state and wait for socket history
    setIsLoadingMessages(true);
    setMessages([]);

    // Join socket room (or queue via currentRoomRef; hook will rejoin on connect)
    joinRoom(activeRoom.store_id, activeRoom.buyer_id);

    return () => {
      if (markAsReadTimerRef.current) {
        clearTimeout(markAsReadTimerRef.current);
      }
    };
  }, [activeRoom, joinRoom]);

  // Mark unread messages as read once the active room's messages are visible
  useEffect(() => {
    if (!activeRoom || isLoadingMessages) return;

    const hasUnreadFromOthers = messages.some((m) => !m.is_read && m.sender_id !== user?.user_id);
    if (!hasUnreadFromOthers) return;

    // Avoid marking read when the tab is not visible
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      return;
    }

    if (markAsReadTimerRef.current) {
      clearTimeout(markAsReadTimerRef.current);
    }

    markAsReadTimerRef.current = setTimeout(() => {
      if (hasMarkedReadRef.current) return;
      markActiveRoomAsRead();
    }, 200);

    return () => {
      if (markAsReadTimerRef.current) {
        clearTimeout(markAsReadTimerRef.current);
      }
    };
  }, [activeRoom, isLoadingMessages, messages, user?.user_id, markActiveRoomAsRead]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadOlderMessages = useCallback(async () => {
    const now = Date.now();
    if (!activeRoom || messages.length === 0 || loadingOlder || isLoadingMessages) return;
    if (now - lastLoadOlderRef.current < 2000) return; // throttle
    lastLoadOlderRef.current = now;
    setLoadingOlder(true);
    try {
      const oldest = messages[0];
      const res = await chatApi.getMessages(activeRoom.store_id, activeRoom.buyer_id, 50, oldest.created_at);
      if (res.success && res.data) {
        const older = res.data;
        if (older.length > 0) {
          setMessages((prev) => [...older, ...prev]);
        }
      } else if (!res.success && res.message?.toLowerCase().includes("nonaktif")) {
        handleFeatureBlocked(res);
      }
    } catch (error) {
      console.error("Failed to load older messages:", error);
      pushToast("error", "Gagal memuat pesan lebih lama");
    } finally {
      setLoadingOlder(false);
    }
  }, [activeRoom, messages, loadingOlder, isLoadingMessages, pushToast, handleFeatureBlocked]);

  // Load older on scroll top
  useEffect(() => {
    // Don't attach scroll listener while initial messages are loading
    if (isLoadingMessages) return;

    const el = messagesRef.current;
    if (!el) return;
    const onScroll = () => {
      if (el.scrollTop < 40 && !loadingOlder && messages.length > 0) {
        loadOlderMessages();
      }
    };
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, [messages, loadingOlder, isLoadingMessages, loadOlderMessages]);

  // Join only the active room; sidebar updates handled via room preview updates

  // (Read receipts handled by server events; do not auto-mark on client receive)

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !activeRoom || !user) return;

    // Check if socket is connected
    if (!isConnected) {
      pushToast("error", "Tidak terhubung ke server. Menunggu koneksi...");
      return;
    }

    const tempId = `temp_${Date.now()}`;
    const content = inputMessage.trim();
    setInputMessage("");

    // Optimistic update
    const optimisticMessage: ChatMessage = {
      message_id: -1,
      store_id: activeRoom.store_id,
      buyer_id: activeRoom.buyer_id,
      sender_id: user.user_id,
      sender_name: user.name,
      sender_role: user.role,
      message_type: "text",
      content,
      product_id: null,
      is_read: false,
      created_at: new Date().toISOString(),
      temp_id: tempId,
    };

    setMessages((prev) => [...prev, optimisticMessage]);

    // Send via socket only (server already persists)
    sendMessage({
      message_type: "text",
      content,
      temp_id: tempId,
    });

    // Ensure unread cleared for own messages in active room
    setRooms((prev) =>
      prev.map((room) =>
        room.store_id === activeRoom.store_id && room.buyer_id === activeRoom.buyer_id ? { ...room, unread_count: 0 } : room
      )
    );
  };

  const handleTyping = () => {
    sendTyping();

    // Clear existing timeout
    if (typingSendTimeoutRef.current) {
      clearTimeout(typingSendTimeoutRef.current);
    }

    // Set timeout to stop typing after 3 seconds
    typingSendTimeoutRef.current = setTimeout(() => {
      sendStopTyping();
    }, 3000);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeRoom || !user) return;

    // Basic size guard to avoid 413
    const maxSizeMb = 2.5;
    if (file.size > maxSizeMb * 1024 * 1024) {
      pushToast("error", `Ukuran gambar maksimum ${maxSizeMb}MB`);
      return;
    }

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const tempId = `temp_${Date.now()}`;
      const optimisticMessage: ChatMessage = {
        message_id: -1,
        store_id: activeRoom.store_id,
        buyer_id: activeRoom.buyer_id,
        sender_id: user.user_id,
        sender_name: user.name,
        sender_role: user.role,
        message_type: "image",
        content: dataUrl,
        product_id: null,
        is_read: false,
        created_at: new Date().toISOString(),
        temp_id: tempId,
      };

      setMessages((prev) => [...prev, optimisticMessage]);

      // Langsung kirim base64 via socket (fallback tanpa endpoint upload)
      if (!isConnected) {
        pushToast("error", "Tidak terhubung ke server. Menunggu koneksi...");
        return;
      }
      sendMessage({
        message_type: "image",
        content: dataUrl,
        temp_id: tempId,
      });

      pushToast("success", "Gambar dikirim");
    } catch (error) {
      console.error("Failed to upload image:", error);
      pushToast("error", "Gagal mengirim gambar");
    }
  };

  const submitProductPreview = async () => {
    if (!activeRoom || !user) return;
    const productId = productIdInput.trim();
    if (!productId) {
      pushToast("error", "ID produk wajib diisi");
      return;
    }

    try {
      const res = await httpClient.get(`/api/products/${productId}`);
      const data = res.data;
      if (!data.success || !data.data) {
        pushToast("error", "Produk tidak ditemukan");
        return;
      }
      const p = data.data;
      const imageUrl = p.main_image_path ? `http://localhost:8080${p.main_image_path}` : "/default-store.png";
      const tempId = `temp_${Date.now()}`;

      const optimisticMessage: ChatMessage = {
        message_id: -1,
        store_id: activeRoom.store_id,
        buyer_id: activeRoom.buyer_id,
        sender_id: user.user_id,
        sender_name: user.name,
        sender_role: user.role,
        message_type: "item_preview",
        content: p.product_name || "Produk",
        product_id: p.product_id,
        product_name: p.product_name,
        product_image: imageUrl,
        product_price: p.price,
        is_read: false,
        created_at: new Date().toISOString(),
        temp_id: tempId,
      };

      setMessages((prev) => [...prev, optimisticMessage]);

      if (!isConnected) {
        pushToast("error", "Tidak terhubung ke server. Menunggu koneksi...");
        return;
      }
      sendMessage({
        message_type: "item_preview",
        content: p.product_name || "Produk",
        temp_id: tempId,
        product_id: p.product_id,
      });

      setShowProductModal(false);
      setProductIdInput("");
      pushToast("success", "Preview produk dikirim");
    } catch (error) {
      console.error("Failed to attach product:", error);
      pushToast("error", "Gagal melampirkan produk");
    }
  };

  const handleSendProduct = () => {
    setProductIdInput("");
    setProductSearch("");
    setShowProductModal(true);
    if (activeRoom?.store_id) {
      fetchProducts(activeRoom.store_id, "");
    }
  };

  const fetchProducts = async (storeId: number, search: string) => {
    try {
      setIsLoadingProducts(true);
      const params = new URLSearchParams();
      params.append("store_id", storeId.toString());
      if (search) params.append("search", search);
      const res = await httpClient.get(`/api/products?${params.toString()}`);
      const data = res.data;
      if (data.success && Array.isArray(data.data)) {
        setProductOptions(
          data.data.map(
            (p: { product_id: number; product_name: string; main_image_path?: string | null; price?: number | null }) => ({
              product_id: p.product_id,
              product_name: p.product_name,
              main_image_path: p.main_image_path,
              price: p.price,
            })
          )
        );
      } else {
        setProductOptions([]);
      }
    } catch (error) {
      console.error("Failed to fetch products:", error);
      setProductOptions([]);
    } finally {
      setIsLoadingProducts(false);
    }
  };

  const handleCreateRoom = async (storeId: number) => {
    try {
      const res = await chatApi.createRoom(storeId);
      if (res.success && res.data) {
        const room = res.data;
        setRooms((prev) => [room, ...prev]);
        setActiveRoom(room);
        setShowNewChatModal(false);
        joinRoom(room.store_id, room.buyer_id);
        setMessages([]);
        pushToast("success", "Room dibuat, mulai chat sekarang");
      } else if (res.message?.toLowerCase().includes("nonaktif")) {
        handleFeatureBlocked(res);
      }
    } catch (error) {
      console.error("Failed to create room:", error);
      pushToast("error", "Gagal membuat room");
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    // "Baru saja" (< 1 menit)
    if (diffMins < 1) return "Baru saja";

    // "5 menit lalu" (< 60 menit)
    if (diffMins < 60) return `${diffMins} menit lalu`;

    // "2 jam lalu" (< 24 jam)
    if (diffHours < 24) return `${diffHours} jam lalu`;

    // "Kemarin" (1 hari lalu)
    if (diffDays === 1) return "Kemarin";

    // "3 hari lalu" (< 7 hari)
    if (diffDays < 7) return `${diffDays} hari lalu`;

    // "12 Jan" (format: day + month short, untuk > 7 hari)
    const day = date.getDate();
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const month = monthNames[date.getMonth()];
    return `${day} ${month}`;
  };

  const truncateMessage = (text: string, maxLength = 50) => {
    return text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  };

  // Reset presence/typing when leaving room
  useEffect(() => {
    setIsTyping(null);
    if (!activeRoom) {
      setOtherOnline(false);
    }
    if (typingDisplayTimeoutRef.current) {
      clearTimeout(typingDisplayTimeoutRef.current);
      typingDisplayTimeoutRef.current = null;
    }
  }, [activeRoom]);

  const renderNavbar = () => {
    if (!user) return null;
    if (user.role === "SELLER") {
      return (
        <nav className="w-full bg-white border-b border-gray-200 sticky top-0 z-40">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
            <a href="/seller/dashboard" className="flex items-center gap-2">
              <img src="http://localhost:8080/image/logo.png" alt="Logo" className="w-9 h-9" />
              <span className="font-semibold text-gray-800">Seller Center</span>
            </a>
            <button
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-gray-200 text-gray-700"
              onClick={() => setIsSellerMenuOpen((prev) => !prev)}
              aria-label="Buka menu">
              ☰
            </button>
            <div
              className={`text-sm font-medium text-gray-700 ${
                isSellerMenuOpen
                  ? "flex flex-col gap-3 px-4 py-3 absolute left-0 right-0 top-[64px] bg-white border-b border-gray-200 shadow"
                  : "hidden"
              } md:static md:flex md:flex-row md:items-center md:gap-4 md:px-0 md:py-0 md:bg-transparent md:border-none md:shadow-none`}>
              <a href="/seller/dashboard" className="hover:text-blue-600" onClick={() => setIsSellerMenuOpen(false)}>
                Dashboard
              </a>
              <a href="/seller/products" className="hover:text-blue-600" onClick={() => setIsSellerMenuOpen(false)}>
                Produk
              </a>
              <a href="/seller/auctions" className="hover:text-blue-600" onClick={() => setIsSellerMenuOpen(false)}>
                Lelang
              </a>
              <a href="/seller/reviews" className="hover:text-blue-600" onClick={() => setIsSellerMenuOpen(false)}>
                Ulasan
              </a>
              <a href="/seller/orders" className="hover:text-blue-600" onClick={() => setIsSellerMenuOpen(false)}>
                Orders
              </a>
              <a href="/seller/profile" className="hover:text-blue-600" onClick={() => setIsSellerMenuOpen(false)}>
                Profil & Toko
              </a>
              <a href="/chat" className="text-blue-600 font-semibold" onClick={() => setIsSellerMenuOpen(false)}>
                Chat
              </a>
            </div>
          </div>
        </nav>
      );
    }
    return <BuyerNavbar />;
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50">
        {renderNavbar()}
        <div className="max-w-4xl mx-auto mt-10 bg-white shadow rounded-xl p-6 text-center">
          <h1 className="text-xl font-semibold text-gray-800">Memuat sesi...</h1>
          {authError ? (
            <p className="mt-3 text-red-600 text-sm">{authError}</p>
          ) : (
            <p className="mt-3 text-gray-500">Pastikan sudah login terlebih dahulu.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {renderNavbar()}
      <div className="max-w-6xl mx-auto px-4 py-6 h-[calc(100vh-140px)]">
        <div className="grid gap-4 md:grid-cols-[320px_1fr] h-full">
          {/* Sidebar */}
          <div
            className={`bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col h-full overflow-hidden ${
              isSidebarOpen ? "" : "hidden md:flex"
            }`}>
            <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-800">Chat</h2>
              <div className="flex items-center gap-2">
                <button
                  className="md:hidden inline-flex items-center justify-center w-9 h-9 border border-gray-200 rounded-lg text-gray-600"
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}>
                  ☰
                </button>
                {user.role === "BUYER" && (
                  <button
                    className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                    onClick={async () => {
                      const res = await chatApi.getAvailableStores();
                      if (res.success) {
                        setAvailableStores(res.data || []);
                        setShowNewChatModal(true);
                      } else if (res.message?.toLowerCase().includes("nonaktif")) {
                        handleFeatureBlocked(res);
                      }
                    }}>
                    + Chat Baru
                  </button>
                )}
              </div>
            </div>

            <div className="p-4">
              <input
                type="text"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder={user.role === "BUYER" ? "Cari toko..." : "Cari pembeli..."}
                value={searchRooms}
                onChange={(e) => setSearchRooms(e.target.value)}
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              {isLoadingRooms ? (
                <div className="py-8 text-center text-gray-500 text-sm">Memuat...</div>
              ) : rooms.length === 0 ? (
                <div className="py-10 text-center text-gray-600">
                  <p className="font-medium">Belum ada percakapan</p>
                  {user.role === "BUYER" && (
                    <button
                      className="mt-3 inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                      onClick={async () => {
                        const res = await chatApi.getAvailableStores();
                        if (res.success) {
                          setAvailableStores(res.data || []);
                          setShowNewChatModal(true);
                        } else if (res.message?.toLowerCase().includes("nonaktif")) {
                          handleFeatureBlocked(res);
                        }
                      }}>
                      Mulai Chat
                    </button>
                  )}
                </div>
              ) : (
                rooms.map((room) => (
                  <div
                    key={`${room.store_id}_${room.buyer_id}`}
                    className={`flex gap-3 px-4 py-3 cursor-pointer transition ${
                      activeRoom?.store_id === room.store_id && activeRoom?.buyer_id === room.buyer_id
                        ? "bg-blue-50"
                        : "hover:bg-gray-50"
                    }`}
                    onClick={() => {
                      setIsTyping(null);
                      setActiveRoom(room);
                    }}>
                    {user.role === "BUYER" ? (
                      storeLogoUrl(room.store_logo_path) ? (
                        <img
                          src={storeLogoUrl(room.store_logo_path)!}
                          alt={room.store_name || "Toko"}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm">
                          {(room.store_name || "T").charAt(0).toUpperCase()}
                        </div>
                      )
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center text-gray-700 font-semibold text-sm">
                        {getAvatarPlaceholder(room.buyer_name)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-semibold text-gray-900 truncate">
                          {user.role === "BUYER" ? room.store_name : room.buyer_name}
                        </h4>
                        {room.unread_count > 0 && (
                          <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full bg-blue-600 text-white text-xs font-semibold">
                            {room.unread_count}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm text-gray-600 truncate flex items-center gap-1.5 min-w-0 flex-1">
                          {room.last_message_type === "image" ? (
                            <>
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="text-gray-500 shrink-0">
                                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                <circle cx="8.5" cy="8.5" r="1.5" />
                                <polyline points="21 15 16 10 5 21" />
                              </svg>
                              <span className="truncate">Gambar</span>
                            </>
                          ) : room.last_message_type === "item_preview" ? (
                            <>
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="text-gray-500 shrink-0">
                                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                                <line x1="3" y1="6" x2="21" y2="6" />
                                <path d="M16 10a4 4 0 0 1-8 0" />
                              </svg>
                              <span className="truncate">{room.last_product_name || "Produk"}</span>
                            </>
                          ) : (
                            <span className="truncate">{truncateMessage(room.last_message || "", 50)}</span>
                          )}
                        </p>
                        {room.last_message_at && (
                          <span className="text-xs text-gray-400 shrink-0 ml-2">{formatTimestamp(room.last_message_at)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Chat Room */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col h-full overflow-hidden">
            {!activeRoom ? (
              <div className="flex-1 flex items-center justify-center text-gray-500 font-medium">
                Pilih percakapan untuk mulai chat
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200">
                  {user.role === "BUYER" ? (
                    storeLogoUrl(activeRoom.store_logo_path) ? (
                      <img
                        src={storeLogoUrl(activeRoom.store_logo_path)!}
                        alt={activeRoom.store_name || "Toko"}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm">
                        {(activeRoom.store_name || "T").charAt(0).toUpperCase()}
                      </div>
                    )
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-gray-200 flex items-center justify-center text-gray-700 font-semibold text-sm">
                      {getAvatarPlaceholder(activeRoom.buyer_name)}
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-800">
                      {user.role === "BUYER" ? activeRoom.store_name : activeRoom.buyer_name}
                    </h3>
                    <div className="flex items-center gap-2">
                      <div className={`text-sm ${counterpartOnline ? "text-green-600" : "text-gray-400"}`}>
                        {counterpartOnline ? "Online" : "Offline"}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
                        <span className="text-xs text-gray-500">{isConnected ? "Terhubung" : "Memuat ulang..."}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" ref={messagesRef}>
                  {loadingOlder && (
                    <div className="flex justify-center py-2">
                      <div className="flex items-center gap-2 text-gray-500 text-sm">
                        <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
                        <span>Memuat pesan lebih lama...</span>
                      </div>
                    </div>
                  )}
                  {isLoadingMessages ? (
                    <div className="space-y-3">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <div key={`skeleton-${idx}`} className={`flex ${idx % 2 === 0 ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                              idx % 2 === 0 ? "bg-gray-200" : "bg-gray-100"
                            }`}>
                            {idx % 2 !== 0 && <div className="h-3 bg-gray-300 rounded w-16 mb-2 animate-pulse"></div>}
                            <div className="h-4 bg-gray-300 rounded w-32 mb-1.5 animate-pulse"></div>
                            <div className="h-4 bg-gray-300 rounded w-24 animate-pulse"></div>
                            <div className="h-3 bg-gray-300 rounded w-12 mt-1.5 animate-pulse"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      {messages.map((msg, index) => (
                        <div
                          key={msg.message_id || `temp_${index}`}
                          className={`flex ${msg.sender_id === user.user_id ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[80%] rounded-2xl px-3 py-2 border text-sm leading-relaxed ${
                              msg.sender_id === user.user_id
                                ? "bg-blue-600 text-white border-blue-600"
                                : "bg-white border-gray-200 text-gray-800"
                            }`}>
                            {msg.sender_id !== user.user_id && (
                              <div className="text-xs font-semibold text-gray-600 mb-1">{getDisplaySender(msg)}</div>
                            )}
                            {msg.message_type === "image" ? (
                              <img src={msg.content} alt="Image" className="max-h-64 rounded-lg" />
                            ) : msg.message_type === "item_preview" ? (
                              <div className="flex gap-3 items-center">
                                <img
                                  src={productImageUrl(msg.product_image)}
                                  alt={msg.product_name || ""}
                                  className="w-14 h-14 rounded-lg object-cover"
                                />
                                <div>
                                  <h5 className="font-semibold">{msg.product_name}</h5>
                                  <p className="text-sm opacity-80">Rp {msg.product_price?.toLocaleString("id-ID")}</p>
                                </div>
                              </div>
                            ) : (
                              <p
                                className="wrap-break-word break-all whitespace-pre-wrap"
                                dangerouslySetInnerHTML={{ __html: sanitize(msg.content) }}
                              />
                            )}
                            <div
                              className={`mt-1 flex items-center gap-1 text-xs opacity-80 ${
                                msg.sender_id === user.user_id ? "text-blue-50 justify-end" : "text-gray-500 justify-start"
                              }`}>
                              {msg.sender_id === user.user_id && <CheckIcon status={getMessageStatus(msg)} />}
                              <span>
                                {new Date(msg.created_at).toLocaleTimeString("id-ID", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {isTyping && <div className="text-xs text-gray-500">{isTyping.name} sedang mengetik...</div>}
                      <div ref={messagesEndRef} />
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 px-4 py-3 border-t border-gray-200">
                  <button
                    className="w-10 h-10 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload gambar">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-gray-600">
                      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                    </svg>
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    style={{ display: "none" }}
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                  <button
                    className="w-10 h-10 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition-colors"
                    onClick={handleSendProduct}
                    title="Lampirkan produk">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-gray-600">
                      <circle cx="9" cy="21" r="1" />
                      <circle cx="20" cy="21" r="1" />
                      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                    </svg>
                  </button>
                  <input
                    type="text"
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Ketik pesan..."
                    value={inputMessage}
                    onChange={(e) => {
                      setInputMessage(e.target.value);
                      handleTyping();
                    }}
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleSendMessage();
                      }
                    }}
                  />
                  <button
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                    onClick={handleSendMessage}>
                    Kirim
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChatModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowNewChatModal(false)}>
          <div
            className="bg-white rounded-xl w-full max-w-xl max-h-[80vh] overflow-auto p-5"
            onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-800">Mulai Chat Baru</h3>
            <input
              type="text"
              placeholder="Cari toko..."
              value={searchStores}
              onChange={(e) => setSearchStores(e.target.value)}
              className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {availableStores
                .filter((store) => store.store_name.toLowerCase().includes(searchStores.toLowerCase()))
                .map((store) => (
                  <div
                    key={store.store_id}
                    className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:border-blue-500"
                    onClick={() => handleCreateRoom(store.store_id)}>
                    {storeLogoUrl(store.store_logo_path) ? (
                      <img
                        src={storeLogoUrl(store.store_logo_path)!}
                        alt={store.store_name}
                        className="w-12 h-12 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-sm">
                        {(store.store_name || "T").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="font-medium text-gray-800">{store.store_name}</span>
                  </div>
                ))}
            </div>
            <div className="mt-4 text-right">
              <button
                className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
                onClick={() => setShowNewChatModal(false)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Preview Modal */}
      {showProductModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowProductModal(false)}>
          <div
            className="bg-white rounded-xl w-full max-w-md max-h-[80vh] overflow-auto p-5"
            onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-gray-800">Kirim Preview Produk</h3>
            <p className="text-sm text-gray-500 mt-1">Cari produk di toko ini atau masukkan ID produk.</p>
            <input
              type="text"
              value={productSearch}
              onChange={(e) => {
                setProductSearch(e.target.value);
                if (activeRoom?.store_id) fetchProducts(activeRoom.store_id, e.target.value);
              }}
              placeholder="Cari produk..."
              className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="mt-2 max-h-48 overflow-y-auto border border-gray-100 rounded-lg">
              {isLoadingProducts ? (
                <div className="p-3 text-sm text-gray-500">Memuat produk...</div>
              ) : productOptions.length === 0 ? (
                <div className="p-3 text-sm text-gray-500">Produk tidak ditemukan</div>
              ) : (
                productOptions.map((p) => (
                  <button
                    key={p.product_id}
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-3"
                    onClick={() => {
                      setProductIdInput(String(p.product_id));
                      setProductSearch(p.product_name || "");
                    }}>
                    <img
                      src={productImageUrl(p.main_image_path)}
                      alt={p.product_name}
                      className="w-10 h-10 rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-800 truncate">{p.product_name}</div>
                      <div className="text-xs text-gray-500">Rp {p.price?.toLocaleString("id-ID") || "-"}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
            <input
              type="text"
              value={productIdInput}
              onChange={(e) => setProductIdInput(e.target.value)}
              placeholder="Atau masukkan ID Produk"
              className="mt-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                className="inline-flex items-center px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
                onClick={() => setShowProductModal(false)}>
                Batal
              </button>
              <button
                className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                onClick={submitProductPreview}>
                Kirim
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feature Disabled Modal */}
      {featureBlocked && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
          onClick={() => setFeatureBlocked(null)}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Peringatan</p>
                <h3 className="text-lg font-semibold text-gray-800">Fitur Chat Dinonaktifkan</h3>
              </div>
              <button className="text-gray-400 hover:text-gray-600" onClick={() => setFeatureBlocked(null)}>
                ✕
              </button>
            </div>
            <p className="text-sm text-gray-700">{featureBlocked.message}</p>
            {featureBlocked.reason && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                Alasan: {featureBlocked.reason}
              </div>
            )}
            <div className="flex justify-end">
              <button
                className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
                onClick={() => setFeatureBlocked(null)}>
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed top-4 right-4 space-y-2 z-50">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2 rounded-lg text-white shadow ${t.type === "success" ? "bg-green-600" : "bg-red-600"}`}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}

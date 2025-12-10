import { useEffect, useRef, useState } from "react";
import io, { Socket } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  `${window.location.protocol}//${window.location.hostname}:3000`;

export function useAuctionSocket(auctionId: number, onBid: (data: any) => void, enabled = true) {
  const socketRef = useRef<Socket | null>(null);
  const [socketInstance, setSocketInstance] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  
  const onBidRef = useRef(onBid);
  useEffect(() => {
    onBidRef.current = onBid;
  }, [onBid]);
  
  useEffect(() => {
    if (!enabled || !auctionId) return;
    
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      autoConnect: true,
      path: "/socket.io",
    });
    
    socketRef.current = socket;
    setSocketInstance(socket);
    
    socket.on("connect", () => {
      console.log("WebSocket connected:", socket.id);
      setIsConnected(true);
      socket.emit("join_auction", { auction_id: auctionId });
    });
    
    socket.on("connect_error", (error) => {
      console.error("WebSocket connection failed:", error.message);
      setIsConnected(false);
    });
    
    socket.on("disconnect", () => {
      console.log("WebSocket disconnected");
      setIsConnected(false);
    });
    
    socket.on("new_bid", (data) => {
      console.log("New bid received:", data);
      onBidRef.current({ type: "new_bid", bid: data });
    });
    
    socket.on("auction_ended", (data) => {
      console.log("Auction ended:", data);
      onBidRef.current({ type: "auction_ended", ...data });
    });
    
    socket.on("auction_activated", (data) => {
      console.log("Auction activated:", data);
      onBidRef.current({ type: "auction_activated", ...data });
    });
    
    return () => {
      if (socketRef.current) {
        socketRef.current.emit("leave_auction", { auction_id: auctionId });
        socketRef.current.disconnect();
        setSocketInstance(null);
      }
    };
  }, [auctionId, enabled]);
  
  return { socket: socketInstance, isConnected };
}

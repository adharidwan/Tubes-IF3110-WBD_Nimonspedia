import { useEffect, useRef } from "react";

export function useAuctionSocket(auctionId: number, onBid: (data: any) => void) {
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const socket = new WebSocket(`ws://localhost:3000/auction/${auctionId}`);
    wsRef.current = socket;

    socket.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      onBid(data);
    };

    return () => {
      socket.close();
    };
  }, [auctionId]);

  return wsRef.current;
}

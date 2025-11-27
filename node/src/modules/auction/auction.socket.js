import auctionService from './auction.service.js';
import { joinAuction, placeBid } from './auction.timer.js';

export default function auctionHandlers(io, socket) {
  socket.on('join_auction', async data => {
    const auction = await auctionService.getAuction(data.auction_id);
    if (!auction) return;
    joinAuction(socket, data.auction_id);
    socket.emit('auction_state', auction);
  });

  socket.on('place_bid', async data => {
    const result = await placeBid(io, socket, data);
    if (!result.success) {
      socket.emit('bid_error', { message: result.message });
    }
  });
}


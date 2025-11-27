import auctionService from './auction.service.js';

const timers = {};

export function joinAuction(socket, auction_id) {
  socket.join(`auction_${auction_id}`);
}

export async function placeBid(io, socket, data) {
  const { auction_id, user_id, bid_amount } = data;

  const auction = await auctionService.getAuction(auction_id);
  if (!auction) return { success: false, message: 'Auction not found' };
  if (auction.status !== 'active') return { success: false, message: 'Auction not active' };

  const topBid = await auctionService.getTopBid(auction_id);
  const current = topBid ? topBid.bid_amount : auction.starting_price;

  if (bid_amount < current + auction.min_increment) {
    return { success: false, message: 'Bid too low' };
  }

  await auctionService.insertBid(auction_id, user_id, bid_amount);
  await auctionService.updateAuctionPrice(auction_id, bid_amount, user_id);

  io.to(`auction_${auction_id}`).emit('bid_update', {
    auction_id,
    user_id,
    bid_amount
  });

  resetTimer(io, auction_id);

  return { success: true };
}

export function resetTimer(io, auction_id) {
  if (timers[auction_id]) clearTimeout(timers[auction_id]);

  timers[auction_id] = setTimeout(async () => {
    await auctionService.endAuction(auction_id);
    io.to(`auction_${auction_id}`).emit('auction_ended', { auction_id });
    clearTimeout(timers[auction_id]);
    delete timers[auction_id];
  }, 15000);
}


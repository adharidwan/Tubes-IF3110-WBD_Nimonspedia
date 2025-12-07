import { getAuctionById, placeBidService } from './auction.service.js';

export default function auctionHandlers(io, socket) {
  const userId = socket.userId;
  const userRole = socket.userRole;

  console.log(`User ${userId} (${userRole}) connected to auction socket`);

  socket.on('join_auction', async ({ auction_id }) => {
    try {
      const roomName = `auction_${auction_id}`;
      socket.join(roomName);
      
      console.log(`User ${userId} joined auction room: ${roomName}`);
      
      const auction = await getAuctionById(auction_id);
      socket.emit('auction_state', auction);
      
    } catch (error) {
      console.error('Error joining auction:', error);
      socket.emit('error', { message: 'Failed to join auction' });
    }
  });

  socket.on('leave_auction', ({ auction_id }) => {
    const roomName = `auction_${auction_id}`;
    socket.leave(roomName);
    console.log(`User ${userId} left auction room: ${roomName}`);
  });

  socket.on('place_bid', async ({ auction_id, amount }) => {
    try {
      if (userRole !== 'BUYER') {
        socket.emit('bid_error', { message: 'Only buyers can place bids' });
        return;
      }

      const result = await placeBidService({
        auction_id,
        bidder_id: userId,
        bid_amount: amount
      });

      if (result.success) {
        io.to(`auction_${auction_id}`).emit('new_bid', {
          bid_id: result.bid.bid_id,
          auction_id,
          bidder_id: userId,
          bid_amount: amount,
          bid_time: new Date().toISOString()
        });

        socket.emit('bid_success', { message: 'Bid placed successfully' });
      } else {
        socket.emit('bid_error', { message: result.message });
      }
    } catch (error) {
      console.error('Error placing bid:', error);
      socket.emit('bid_error', { message: error.message || 'Failed to place bid' });
    }
  });

  socket.on('disconnect', () => {
    console.log(`User ${userId} disconnected from auction socket`);
  });
}

import auctionHandlers from '../modules/auction/auction.socket.js';

export default function registerSocketHandlers(io) {
  io.on('connection', socket => {
    auctionHandlers(io, socket);
  });
}


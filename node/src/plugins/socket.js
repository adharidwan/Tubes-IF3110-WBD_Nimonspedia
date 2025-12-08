import auctionHandlers from '../modules/auction/auction.socket.js';
import chatHandlers from '../modules/chat/chat.socket.js';

export default function registerSocketHandlers(io) {
  io.on('connection', socket => {
    auctionHandlers(io, socket);
    chatHandlers(io, socket);
  });
}


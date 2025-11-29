import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import { createServer } from 'http';
import { Server as SocketIO } from 'socket.io';
import registerSocketHandlers from './plugins/socket.js';

const fastify = Fastify();
fastify.register(fastifyCors, { origin: true });

const httpServer = createServer(fastify.server);

const io = new SocketIO(httpServer, {
  cors: { origin: '*' }
});

registerSocketHandlers(io);

httpServer.listen(3000, () => {});


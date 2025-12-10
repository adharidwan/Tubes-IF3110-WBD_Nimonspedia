import "dotenv/config";
import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import { Server as SocketIO } from "socket.io";
import registerSocketHandlers from "./plugins/socket.js";
import { authenticateSocket } from "./middleware/auth.js";
import redisClient from "./utils/redis.js";
import chatRoutes from "./modules/chat/chat.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";
import paymentRoutes from "./modules/payment/payment.routes.js";
import pushRoutes from "./modules/push/push.routes.js";
import { startAuctionCron } from "./modules/auction/auction.cron.js";

const fastify = Fastify({
  logger: process.env.NODE_ENV === "development",
});

fastify.register(fastifyCors, {
  origin: true,
  credentials: true,
});

fastify.register(chatRoutes, { prefix: "/api/chat" });
fastify.register(adminRoutes, { prefix: "/api/admin" });
fastify.register(paymentRoutes, { prefix: "/api/payment" }); 
fastify.register(pushRoutes, { prefix: "/api/push" });

fastify.get("/health", async (request, reply) => {
  const redisStatus = redisClient.isReady ? "connected" : "disconnected";
  return {
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "nimonspedia-node",
    redis: redisStatus,
  };
});

const io = new SocketIO(fastify.server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "http://localhost:8080",
    credentials: true,
  },
});

io.use(authenticateSocket);
registerSocketHandlers(io);
startAuctionCron(io);

process.on("SIGTERM", async () => {
  console.log("SIGTERM received, closing connections...");
  await redisClient.quit();
  process.exit(0);
});

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await fastify.listen({ port: PORT, host: "0.0.0.0" });
    console.log(`Node.js server running on port ${PORT}`);
    console.log(`WebSocket server ready`);
    console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
    console.log(process.env.XENDIT_SECRET_KEY) 
  } catch (error) {
    console.error("Server failed to start:", error);
    process.exit(1);
  }
}

start();
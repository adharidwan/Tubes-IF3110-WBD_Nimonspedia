import "dotenv/config";
import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import { createServer } from "http";
import { Server as SocketIO } from "socket.io";
import registerSocketHandlers from "./plugins/socket.js";
import { authenticateSocket } from "./middleware/auth.js";

const fastify = Fastify({
  logger: process.env.NODE_ENV === "development",
});

// Register CORS
fastify.register(fastifyCors, {
  origin: true,
  credentials: true,
});

// Health check endpoint
fastify.get("/health", async (request, reply) => {
  return {
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "nimonspedia-node",
  };
});

// Create HTTP server
const httpServer = createServer(fastify.server);

// Initialize Socket.io with authentication
const io = new SocketIO(httpServer, {
  cors: {
    origin: "*",
    credentials: true,
  },
});

// Apply authentication middleware to all socket connections
io.use(authenticateSocket);

// Register socket event handlers
registerSocketHandlers(io);

// Start server
const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, "0.0.0.0", (err) => {
  if (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
  console.log(`Node.js server running on port ${PORT}`);
  console.log(`WebSocket server ready`);
  console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
});

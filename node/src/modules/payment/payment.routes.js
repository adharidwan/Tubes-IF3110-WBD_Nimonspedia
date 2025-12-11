import paymentService from "./payment.service.js";
import { authenticateSessionFastify } from "../../middleware/auth.js";

function toNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export default async function paymentRoutes(fastify) {
  // Create top-up invoice
  fastify.post("/topup", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    try {
      const { amount } = request.body || {};
      
      if (!amount || typeof amount !== "number") {
        return reply.code(400).send({
          success: false,
          message: "Invalid amount format"
        });
      }

      if (amount < 10000) {
        return reply.code(400).send({
          success: false,
          message: "Minimum top-up amount is Rp 10,000"
        });
      }

      if (amount > 10000000) {
        return reply.code(400).send({
          success: false,
          message: "Maximum top-up amount is Rp 10,000,000"
        });
      }

      const userId = request.user.user_id;
      const result = await paymentService.createTopUpInvoice(userId, amount);

      return reply.send({
        success: true,
        data: result
      });
    } catch (error) {
      console.error("POST /api/payment/topup error:", error);
      return reply.code(500).send({
        success: false,
        message: error.message || "Failed to create payment invoice"
      });
    }
  });

  // Get invoice status
  fastify.get("/invoice/:invoiceId", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    try {
      const { invoiceId } = request.params;
      const userId = request.user.user_id;

      const result = await paymentService.getInvoiceStatus(invoiceId, userId);

      if (!result) {
        return reply.code(404).send({
          success: false,
          message: "Invoice not found"
        });
      }

      return reply.send({
        success: true,
        data: result
      });
    } catch (error) {
      console.error("GET /api/payment/invoice/:invoiceId error:", error);
      return reply.code(500).send({
        success: false,
        message: "Failed to get invoice status"
      });
    }
  });

  // Get transaction history
  fastify.get("/transactions", { preHandler: authenticateSessionFastify }, async (request, reply) => {
    try {
      const { page = 1, limit = 10, status } = request.query || {};
      
      const result = await paymentService.getTransactionHistory(
        request.user.user_id,
        {
          page: toNumber(page, 1),
          limit: toNumber(limit, 10),
          status: status ? status.toString().toUpperCase() : null
        }
      );

      return reply.send({
        success: true,
        ...result
      });
    } catch (error) {
      console.error("GET /api/payment/transactions error:", error);
      return reply.code(500).send({
        success: false,
        message: "Failed to get transaction history"
      });
    }
  });

  // Xendit webhook (no authentication required)
  fastify.post("/webhook/xendit", async (request, reply) => {
    try {
      const webhookToken = request.headers["x-callback-token"];
      
      if (webhookToken !== process.env.XENDIT_WEBHOOK_TOKEN) {
        console.error("Invalid webhook token");
        return reply.code(401).send({
          success: false,
          message: "Unauthorized"
        });
      }

      const payload = request.body;
      
      console.log("Xendit Webhook received:", {
        id: payload.id,
        externalId: payload.external_id,
        status: payload.status,
        amount: payload.amount
      });

      await paymentService.handleXenditWebhook(payload);

      return reply.send({ success: true });
    } catch (error) {
      console.error("POST /api/payment/webhook/xendit error:", error);
      // Return 200 to prevent Xendit from retrying
      return reply.code(200).send({ 
        success: false, 
        error: error.message 
      });
    }
  });
}

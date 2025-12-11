const paymentController = require('../modules/payment/payment');

async function paymentRoutes(fastify, options) {
  
  fastify.post('/topup/create', {
    preHandler: [fastify.authenticate]
  }, paymentController.createTopUpInvoice);

  fastify.get('/topup/:invoiceId', {
    preHandler: [fastify.authenticate]
  }, paymentController.getInvoiceStatus);

  fastify.get('/transactions', {
    preHandler: [fastify.authenticate]
  }, paymentController.getTransactionHistory);

  fastify.post('/webhook/xendit', paymentController.handleXenditWebhook);
}

module.exports = paymentRoutes;
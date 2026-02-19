/**
 * Webhook Router
 *
 * Defines all webhook-related routes
 */
import { FastifyInstance } from 'fastify';
import { webhookController } from '../controllers/webhook.controller.js';

/**
 * Router for webhook endpoints
 */
async function webhookRouter(fastify: FastifyInstance): Promise<void> {
  // Health check
  fastify.get('/health', webhookController.healthCheck);

  // Info endpoint
  fastify.get('/info', webhookController.info);

  // Main WordPress webhook endpoint (generic)
  fastify.post('/wordpress-form', webhookController.handleWordPressForm);

  // Dr. Foulad consultation form endpoint (creates Opportunity)
  fastify.post('/foulad-form', webhookController.handleFouladForm);

  // Test endpoint (for debugging)
  fastify.post('/test', webhookController.testWebhook);
}

export default webhookRouter;

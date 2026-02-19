/**
 * Fastify Application Configuration
 */
import 'dotenv/config';
import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyFormBody from '@fastify/formbody';
import webhookRouter from './routes/webhook.router.js';
import { logger } from './utils/logger.js';
import { validateConfig, zenotiConfig } from './config/zenoti.config.js';

// Validate configuration at startup
try {
  validateConfig();
  logger.info('Configuration validated successfully');
} catch (error) {
  logger.error('Configuration validation failed:', error);
  // Don't exit - allow server to start for testing purposes
  logger.warn('Server will start but Zenoti API calls will fail');
}

const app = Fastify({
  logger: false, // We use our own logger
});

// Middleware
app.register(fastifyFormBody); // Parse application/x-www-form-urlencoded

app.register(fastifyCors, {
  origin: true, // Allow all origins for now (can be restricted in production)
  methods: ['GET', 'POST', 'OPTIONS'],
});

// Routes
app.register(webhookRouter, { prefix: '/webhook' });

// Root endpoint
app.get('/', (request, reply) => {
  reply.send({
    service: 'zenoti-integration',
    version: '1.0.0',
    status: 'running',
    config: {
      zenotiBaseUrl: zenotiConfig.baseUrl,
      hasApiKey: !!zenotiConfig.apiKey,
      hasDefaultCenterId: !!zenotiConfig.defaultCenterId,
    },
    endpoints: {
      webhook: {
        info: 'GET /webhook/info',
        health: 'GET /webhook/health',
        process: 'POST /webhook/wordpress-form',
        test: 'POST /webhook/test',
      },
    },
    documentation: 'See /webhook/info for detailed endpoint documentation',
  });
});

// Error handler
app.setErrorHandler((error, request, reply) => {
  logger.error('Unhandled error:', {
    message: error.message,
    stack: error.stack,
    url: request.url,
  });

  reply.status(500).send({
    success: false,
    error: 'Internal server error',
    message: error.message,
  });
});

// Not found handler
app.setNotFoundHandler((request, reply) => {
  reply.status(404).send({
    success: false,
    error: 'Not found',
    message: `Route ${request.method} ${request.url} not found`,
    available_endpoints: ['/', '/webhook/info', '/webhook/health', '/webhook/test', '/webhook/wordpress-form'],
  });
});

export default app;

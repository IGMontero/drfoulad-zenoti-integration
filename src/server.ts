/**
 * Server Entry Point
 */
import app from './app.js';
import { logger } from './utils/logger.js';

const port = parseInt(process.env.PORT || '3000', 10);
const host = process.env.HOST || '0.0.0.0';

async function start() {
  try {
    await app.listen({ port, host });

    logger.info('========================================');
    logger.info('  Zenoti Integration Server Started');
    logger.info('========================================');
    logger.info(`  URL: http://${host}:${port}`);
    logger.info(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    logger.info('');
    logger.info('  Endpoints:');
    logger.info(`    GET  http://localhost:${port}/`);
    logger.info(`    GET  http://localhost:${port}/webhook/info`);
    logger.info(`    GET  http://localhost:${port}/webhook/health`);
    logger.info(`    POST http://localhost:${port}/webhook/test`);
    logger.info(`    POST http://localhost:${port}/webhook/wordpress-form`);
    logger.info('========================================');
  } catch (err) {
    logger.error('Error starting server:', err);
    process.exit(1);
  }
}

start();

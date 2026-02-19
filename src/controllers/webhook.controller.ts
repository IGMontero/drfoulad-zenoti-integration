/**
 * Webhook Controller
 *
 * Handles HTTP requests for webhook endpoints
 */
import { FastifyRequest, FastifyReply } from 'fastify';
import { webhookService } from '../services/webhook.service.js';
import { fouladWebhookService } from '../services/foulad-webhook.service.js';
import { webhookValidator } from '../validators/webhook.validator.js';
import { zenotiConfig } from '../config/zenoti.config.js';
import { logger } from '../utils/logger.js';
import { FouladConsultationForm } from '../types/wordpress-form.types.js';

// Request types
interface WebhookBody {
  [key: string]: unknown;
}

interface WebhookQuery {
  center_id?: string;
  form_id?: string;
  dry_run?: string;
}

/**
 * Controller for webhook endpoints
 */
export const webhookController = {
  /**
   * POST /webhook/wordpress-form
   *
   * Receives WordPress form submissions and processes them to Zenoti
   *
   * Query params:
   * - center_id: Override center ID (default uses ZENOTI_DEFAULT_CENTER_ID)
   * - form_id: Zenoti form ID to create submission for
   * - dry_run: Set to "true" to validate without writing
   */
  async handleWordPressForm(
    request: FastifyRequest<{ Body: WebhookBody; Querystring: WebhookQuery }>,
    reply: FastifyReply
  ): Promise<void> {
    const startTime = Date.now();

    try {
      logger.info('Received WordPress form webhook', {
        contentType: request.headers['content-type'],
        bodyKeys: Object.keys(request.body || {}),
      });

      // 1. Validate payload
      const validation = webhookValidator.validateWebhookPayload(request.body);

      if (!validation.valid) {
        logger.warn('Webhook validation failed', { errors: validation.errors });
        reply.status(400).send({
          success: false,
          error: 'Validation failed',
          details: validation.errors,
          receivedFields: Object.keys(request.body || {}),
        });
        return;
      }

      // 2. Get configuration
      const centerId = request.query.center_id || zenotiConfig.defaultCenterId;
      const formId = request.query.form_id;
      const dryRun = request.query.dry_run === 'true';

      if (!centerId) {
        reply.status(400).send({
          success: false,
          error: 'center_id is required (via query param or ZENOTI_DEFAULT_CENTER_ID env)',
        });
        return;
      }

      if (!formId) {
        reply.status(400).send({
          success: false,
          error: 'form_id query parameter is required',
        });
        return;
      }

      // 3. Process webhook
      const result = await webhookService.processWordPressFormSubmission(
        validation.data!,
        {
          centerId,
          zenotiFormId: formId,
          dryRun,
        }
      );

      const processingTime = Date.now() - startTime;

      if (result.success) {
        logger.info('Webhook processed successfully', {
          guestId: result.guestId,
          isNewGuest: result.guestIsNew,
          dryRun: result.dryRun,
          processingTimeMs: processingTime,
        });

        reply.status(200).send({
          success: true,
          data: {
            guest_id: result.guestId,
            guest_is_new: result.guestIsNew,
            form_submitted: result.formSubmitted,
            dry_run: result.dryRun,
            mapped_data: result.mappedData,
          },
          meta: {
            processing_time_ms: processingTime,
          },
        });
      } else {
        logger.error('Webhook processing failed', {
          error: result.error,
          processingTimeMs: processingTime,
        });

        reply.status(500).send({
          success: false,
          error: result.error,
          data: result.guestId
            ? {
                guest_id: result.guestId,
                guest_is_new: result.guestIsNew,
                form_submitted: result.formSubmitted,
              }
            : undefined,
          mapped_data: result.mappedData,
        });
      }
    } catch (error) {
      logger.error('Unexpected error in webhook handler:', error);
      reply.status(500).send({
        success: false,
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * GET /webhook/health
   *
   * Health check endpoint
   */
  async healthCheck(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    reply.status(200).send({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'zenoti-integration',
      config: {
        hasApiKey: !!zenotiConfig.apiKey,
        hasDefaultCenterId: !!zenotiConfig.defaultCenterId,
        baseUrl: zenotiConfig.baseUrl,
      },
    });
  },

  /**
   * POST /webhook/test
   *
   * Test endpoint that validates and maps the payload without sending to Zenoti
   * Useful for debugging WordPress integration
   */
  async testWebhook(
    request: FastifyRequest<{ Body: WebhookBody }>,
    reply: FastifyReply
  ): Promise<void> {
    const validation = webhookValidator.validateWebhookPayload(request.body);

    // Also do the mapping to show the result
    let mappedResult = null;
    if (validation.valid && validation.data) {
      mappedResult = await webhookService.validateAndMapFormData(validation.data);
    }

    reply.status(200).send({
      received: true,
      timestamp: new Date().toISOString(),
      validation: {
        valid: validation.valid,
        errors: validation.errors,
      },
      mapped_data: mappedResult?.mappedData,
      raw_body: request.body,
      headers: {
        'content-type': request.headers['content-type'],
        'user-agent': request.headers['user-agent'],
      },
    });
  },

  /**
   * POST /webhook/foulad-form
   *
   * Receives Dr. Foulad's consultation form submissions from WordPress CF7
   * Creates Guest + Opportunity + Notes in Zenoti
   *
   * Query params:
   * - center_id: Override center ID (default uses ZENOTI_DEFAULT_CENTER_ID)
   */
  async handleFouladForm(
    request: FastifyRequest<{ Body: FouladConsultationForm; Querystring: WebhookQuery }>,
    reply: FastifyReply
  ): Promise<void> {
    const startTime = Date.now();

    try {
      logger.info('Received Foulad consultation form webhook', {
        contentType: request.headers['content-type'],
        email: request.body?.email,
        bodyKeys: Object.keys(request.body || {}),
      });

      // Validate required fields
      if (!request.body?.email) {
        reply.status(400).send({
          success: false,
          error: 'email is required',
          receivedFields: Object.keys(request.body || {}),
        });
        return;
      }

      if (!request.body?.['first-name']) {
        reply.status(400).send({
          success: false,
          error: 'first-name is required',
          receivedFields: Object.keys(request.body || {}),
        });
        return;
      }

      // Get configuration
      const centerId = request.query.center_id || zenotiConfig.defaultCenterId;

      if (!centerId) {
        reply.status(400).send({
          success: false,
          error: 'center_id is required (via query param or ZENOTI_DEFAULT_CENTER_ID env)',
        });
        return;
      }

      // Process the form
      const result = await fouladWebhookService.processConsultationForm(
        request.body,
        { center_id: centerId }
      );

      const processingTime = Date.now() - startTime;

      if (result.success) {
        logger.info('Foulad form processed successfully', {
          guestId: result.guest?.id,
          isNewGuest: result.guest?.is_new,
          opportunityId: result.opportunity?.id,
          processingTimeMs: processingTime,
        });

        reply.status(200).send({
          success: true,
          data: {
            guest_id: result.guest?.id,
            guest_is_new: result.guest?.is_new,
            guest_email: result.guest?.email,
            opportunity_id: result.opportunity?.id,
            opportunity_title: result.opportunity?.title,
            note_added: result.note_added,
            dry_run: result.dry_run,
          },
          meta: {
            processing_time_ms: processingTime,
          },
        });
      } else {
        logger.error('Foulad form processing failed', {
          error: result.error,
          errors: result.errors,
          processingTimeMs: processingTime,
        });

        reply.status(500).send({
          success: false,
          error: result.error,
          errors: result.errors,
          data: result.guest
            ? {
                guest_id: result.guest.id,
                guest_is_new: result.guest.is_new,
              }
            : undefined,
        });
      }
    } catch (error) {
      logger.error('Unexpected error in Foulad webhook handler:', error);
      reply.status(500).send({
        success: false,
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * GET /webhook/info
   *
   * Returns information about how to use the webhook
   */
  async info(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    reply.status(200).send({
      service: 'Zenoti Integration - WordPress Webhook',
      endpoints: {
        'POST /webhook/wordpress-form': {
          description: 'Process WordPress form submission',
          query_params: {
            center_id: 'Zenoti center ID (required if not set in env)',
            form_id: 'Zenoti form ID (required)',
            dry_run: 'Set to "true" to validate without writing',
          },
          body: {
            required: ['email', 'name (or first_name + last_name)'],
            optional: ['phone', 'address', 'city', 'zip', '...other fields'],
          },
        },
        'POST /webhook/test': {
          description: 'Test endpoint - validates and maps without sending to Zenoti',
        },
        'GET /webhook/health': {
          description: 'Health check',
        },
      },
      example_curl: `curl -X POST "http://localhost:3000/webhook/wordpress-form?center_id=XXX&form_id=YYY&dry_run=true" \\
  -H "Content-Type: application/json" \\
  -d '{"email":"test@example.com","first_name":"John","last_name":"Doe"}'`,
    });
  },
};

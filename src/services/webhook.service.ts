/**
 * Webhook Service
 *
 * Orchestrates the complete WordPress to Zenoti flow:
 * 1. Receive WordPress form data
 * 2. Map fields to Zenoti format
 * 3. Find or create guest
 * 4. Create form submission
 */
import { guestService } from './guest.service.js';
import { formService } from './form.service.js';
import { wordpressToZenotiMapper } from '../mappers/wordpress-zenoti.mapper.js';
import { WordPressFormSubmission } from '../types/wordpress.types.js';
import { logger } from '../utils/logger.js';

export interface WebhookProcessResult {
  success: boolean;
  guestId?: string;
  guestIsNew?: boolean;
  formSubmitted?: boolean;
  dryRun?: boolean;
  error?: string;
  mappedData?: {
    guestData: Record<string, unknown>;
    formFields: Record<string, unknown>;
  };
}

export interface WebhookConfig {
  centerId: string;
  zenotiFormId: string;
  dryRun?: boolean; // If true, only validates and maps, doesn't write to Zenoti
}

/**
 * Service for orchestrating WordPress form webhooks
 */
export const webhookService = {
  /**
   * Processes a WordPress form submission webhook
   *
   * Complete flow:
   * 1. Map WordPress data to Zenoti format
   * 2. Validate mapped data
   * 3. Find or create guest in Zenoti
   * 4. Create form submission for the guest
   */
  async processWordPressFormSubmission(
    formData: WordPressFormSubmission,
    config: WebhookConfig
  ): Promise<WebhookProcessResult> {
    const { centerId, zenotiFormId, dryRun = false } = config;

    try {
      logger.info('Processing WordPress form submission', {
        email: formData.email || formData['your-email'],
        dryRun,
      });

      // 1. Map WordPress data to Zenoti format
      const mappedData = wordpressToZenotiMapper.mapFormData(formData);

      logger.info('Mapped form data', {
        email: mappedData.guestData.email,
        firstName: mappedData.guestData.firstName,
        lastName: mappedData.guestData.lastName,
        formFieldCount: Object.keys(mappedData.formFields).length,
      });

      // Validate required fields
      if (!mappedData.guestData.email) {
        return {
          success: false,
          error: 'Email is required but was not found in form data',
          mappedData: {
            guestData: mappedData.guestData as unknown as Record<string, unknown>,
            formFields: mappedData.formFields,
          },
        };
      }

      if (!mappedData.guestData.firstName) {
        return {
          success: false,
          error: 'First name is required but was not found in form data',
          mappedData: {
            guestData: mappedData.guestData as unknown as Record<string, unknown>,
            formFields: mappedData.formFields,
          },
        };
      }

      // If dry run, return the mapped data without writing
      if (dryRun) {
        logger.info('DRY RUN: Would process with data:', {
          guestData: mappedData.guestData,
          formFieldsPreview: Object.keys(mappedData.formFields),
        });

        return {
          success: true,
          dryRun: true,
          mappedData: {
            guestData: mappedData.guestData as unknown as Record<string, unknown>,
            formFields: mappedData.formFields,
          },
        };
      }

      // 2. Find or create guest
      const guestResult = await guestService.findOrCreateGuest(
        mappedData.guestData,
        centerId
      );

      if (!guestResult.success || !guestResult.data) {
        return {
          success: false,
          error: `Failed to find/create guest: ${guestResult.error?.message}`,
          mappedData: {
            guestData: mappedData.guestData as unknown as Record<string, unknown>,
            formFields: mappedData.formFields,
          },
        };
      }

      const { guest, isNew } = guestResult.data;

      // 3. Create form submission
      const formResult = await formService.createFormSubmission(guest.id, {
        formId: zenotiFormId,
        formData: mappedData.formFields,
        guestData: {
          email: mappedData.guestData.email,
          first_name: mappedData.guestData.firstName,
          last_name: mappedData.guestData.lastName,
        },
        source: 'WordPress',
      });

      if (!formResult.success) {
        logger.warn('Form submission failed, but guest was processed', {
          guestId: guest.id,
          error: formResult.error?.message,
        });

        return {
          success: false,
          guestId: guest.id,
          guestIsNew: isNew,
          formSubmitted: false,
          error: `Guest processed but form submission failed: ${formResult.error?.message}`,
        };
      }

      logger.info('WordPress form processed successfully', {
        guestId: guest.id,
        isNewGuest: isNew,
        formSubmitted: true,
      });

      return {
        success: true,
        guestId: guest.id,
        guestIsNew: isNew,
        formSubmitted: true,
      };
    } catch (error) {
      logger.error('Error processing WordPress form submission:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  },

  /**
   * Validates and maps form data without writing to Zenoti
   * Useful for testing the mapping
   */
  async validateAndMapFormData(
    formData: WordPressFormSubmission
  ): Promise<WebhookProcessResult> {
    return this.processWordPressFormSubmission(formData, {
      centerId: 'test',
      zenotiFormId: 'test',
      dryRun: true,
    });
  },
};

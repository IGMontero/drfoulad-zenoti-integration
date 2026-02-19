/**
 * Form Service
 *
 * Handles form-related operations in Zenoti:
 * - Get form structure
 * - Create form submissions
 * - Get guest forms
 */
import { zenotiClient } from '../clients/zenoti.client.js';
import { ZenotiApiResponse } from '../types/zenoti.types.js';
import { logger } from '../utils/logger.js';

export interface FormSubmissionData {
  formId: string;
  formData: Record<string, unknown>;
  guestData?: Record<string, unknown>;
  source: string;
  tagId?: string;
}

export interface FormSubmissionResult {
  success: boolean;
  formId?: string;
}

/**
 * Service for form management in Zenoti
 */
export const formService = {
  /**
   * Creates a form submission for a guest
   *
   * NOTE: This method WRITES data. Only use when ready for production.
   *
   * @param guestId - Guest ID in Zenoti
   * @param submissionData - Form data to submit
   */
  async createFormSubmission(
    guestId: string,
    submissionData: FormSubmissionData
  ): Promise<ZenotiApiResponse<FormSubmissionResult>> {
    try {
      logger.info(
        `Creating form submission for guest: ${guestId}, form: ${submissionData.formId}`
      );

      // Prepare the request according to Zenoti structure
      const formRequest = {
        form_id: submissionData.formId,
        data: JSON.stringify(submissionData.formData),
        guest_data: JSON.stringify(submissionData.guestData || {}),
        is_form_submitted: true,
        is_required_filled: true,
        Source: submissionData.source,
        tag_id: submissionData.tagId,
      };

      // TODO: Uncomment when ready to write to production
      // const result = await zenotiClient.createGuestForm(guestId, formRequest);
      // if (result.success) {
      //   logger.info(`Form submission created successfully for guest: ${guestId}`);
      // }
      // return {
      //   success: result.success,
      //   data: { success: result.data?.success || false, formId: submissionData.formId },
      //   error: result.error,
      // };

      // For now, return success in dry-run mode
      logger.warn('Form submission is in DRY-RUN mode - no data written');
      logger.info('Would submit form with data:', {
        guestId,
        formId: submissionData.formId,
        dataPreview: JSON.stringify(submissionData.formData).substring(0, 200),
      });

      return {
        success: true,
        data: {
          success: true,
          formId: submissionData.formId,
        },
      };
    } catch (error) {
      logger.error('Error in createFormSubmission:', error);
      return {
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      };
    }
  },

  /**
   * Gets the structure/fields of a form (read-only)
   */
  async getFormStructure(formId: string): Promise<ZenotiApiResponse<unknown>> {
    return zenotiClient.getFormFields(formId);
  },

  /**
   * Gets existing forms for a guest (read-only)
   */
  async getGuestForms(guestId: string): Promise<ZenotiApiResponse<unknown>> {
    return zenotiClient.getGuestForms(guestId);
  },

  /**
   * Lists available forms (read-only)
   */
  async listForms(): Promise<ZenotiApiResponse<unknown>> {
    return zenotiClient.listForms();
  },
};

/**
 * Webhook Payload Validator
 *
 * Validates incoming webhook data from WordPress
 */
import { WordPressFormSubmission } from '../types/wordpress.types.js';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  data?: WordPressFormSubmission;
}

/**
 * Validator for WordPress webhooks
 */
export const webhookValidator = {
  /**
   * Validates the complete webhook payload
   */
  validateWebhookPayload(payload: unknown): ValidationResult {
    const errors: string[] = [];

    if (!payload) {
      return { valid: false, errors: ['Payload is empty'] };
    }

    if (typeof payload !== 'object') {
      return { valid: false, errors: ['Payload must be an object'] };
    }

    const payloadObj = payload as Record<string, unknown>;

    // The payload can come directly as form data or wrapped
    let formData: WordPressFormSubmission;

    if (payloadObj.submission && typeof payloadObj.submission === 'object') {
      // Wrapped format
      formData = payloadObj.submission as WordPressFormSubmission;
    } else {
      // Direct format
      formData = payloadObj as unknown as WordPressFormSubmission;
    }

    // Validate required fields - check multiple possible email field names
    const email =
      formData.email ||
      formData['your-email'] ||
      (formData as Record<string, unknown>)['email-address'];

    if (!email) {
      errors.push('email is required (tried: email, your-email, email-address)');
    } else if (!this.isValidEmail(email as string)) {
      errors.push('email format is invalid');
    }

    // Validate that there's at least a name
    const hasName =
      formData.first_name ||
      formData.firstName ||
      formData.name ||
      formData.full_name ||
      formData['your-name'];

    if (!hasName) {
      errors.push('name is required (tried: first_name, firstName, name, full_name, your-name)');
    }

    return {
      valid: errors.length === 0,
      errors,
      data: errors.length === 0 ? formData : undefined,
    };
  },

  /**
   * Validates email format
   */
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Validates phone format (basic)
   */
  isValidPhone(phone: string): boolean {
    if (!phone) return true; // Optional
    // At least 7 digits
    const digitsOnly = phone.replace(/\D/g, '');
    return digitsOnly.length >= 7;
  },

  /**
   * Validates webhook signature (if security is implemented)
   */
  validateWebhookSignature(
    payload: string,
    signature: string,
    secret: string
  ): boolean {
    // Return true if no secret is configured
    if (!secret) return true;

    // TODO: Implement HMAC-SHA256 validation if needed
    // const crypto = await import('crypto');
    // const expectedSignature = crypto
    //   .createHmac('sha256', secret)
    //   .update(payload)
    //   .digest('hex');
    // return signature === expectedSignature;

    return true;
  },
};

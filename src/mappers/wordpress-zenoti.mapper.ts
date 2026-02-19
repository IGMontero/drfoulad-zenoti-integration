/**
 * WordPress to Zenoti Field Mapper
 *
 * Converts WordPress form data to Zenoti guest and form structures.
 * Handles multiple variations of field names from different WP form plugins.
 */
import { WordPressFormSubmission } from '../types/wordpress.types.js';

export interface MappedGuestData {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  phoneCountryCode?: number;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
}

export interface MappedFormData {
  guestData: MappedGuestData;
  formFields: Record<string, unknown>;
}

/**
 * Mapper for converting WordPress form data to Zenoti format
 */
export const wordpressToZenotiMapper = {
  /**
   * Maps complete form data
   */
  mapFormData(wpData: WordPressFormSubmission): MappedFormData {
    const guestData = this.extractGuestData(wpData);
    const formFields = this.extractFormFields(wpData);

    return {
      guestData,
      formFields,
    };
  },

  /**
   * Extracts and normalizes guest data from multiple possible field names
   */
  extractGuestData(wpData: WordPressFormSubmission): MappedGuestData {
    // Email (required) - check multiple possible field names
    const email =
      wpData.email ||
      wpData['your-email'] ||
      (wpData as Record<string, unknown>)['email-address'] ||
      '';

    // Name - handle multiple formats
    let firstName = '';
    let lastName = '';

    if (wpData.first_name || wpData.firstName) {
      firstName = (wpData.first_name || wpData.firstName || '') as string;
      lastName = (wpData.last_name || wpData.lastName || '') as string;
    } else if (wpData.name || wpData.full_name || wpData['your-name']) {
      // Split full name
      const fullName = (wpData.name || wpData.full_name || wpData['your-name'] || '') as string;
      const nameParts = fullName.trim().split(/\s+/);
      firstName = nameParts[0] || '';
      lastName = nameParts.slice(1).join(' ') || '';
    }

    // Phone - handle multiple formats
    const rawPhone =
      wpData.phone ||
      wpData.phone_number ||
      wpData.mobile ||
      wpData.telephone ||
      wpData['your-phone'] ||
      '';
    const phone = this.normalizePhone(rawPhone as string);

    // Address
    const address = (wpData.address || wpData.address_line_1 || wpData.street_address || '') as string;
    const city = (wpData.city || '') as string;
    const state = (wpData.state || '') as string;
    const zipCode = (wpData.zip || wpData.zip_code || wpData.postal_code || '') as string;
    const country = (wpData.country || '') as string;

    // Detect country code from phone
    const phoneCountryCode = this.detectCountryCode(phone, country);

    return {
      email: email as string,
      firstName,
      lastName,
      phone: this.cleanPhoneNumber(phone),
      phoneCountryCode,
      address,
      city,
      state,
      zipCode,
      country,
    };
  },

  /**
   * Extracts additional form fields that are not guest data
   */
  extractFormFields(wpData: WordPressFormSubmission): Record<string, unknown> {
    // Fields already extracted as guest data
    const guestFields = new Set([
      'email',
      'your-email',
      'email-address',
      'first_name',
      'firstName',
      'last_name',
      'lastName',
      'name',
      'full_name',
      'your-name',
      'phone',
      'phone_number',
      'mobile',
      'telephone',
      'your-phone',
      'address',
      'address_line_1',
      'street_address',
      'city',
      'state',
      'zip',
      'zip_code',
      'postal_code',
      'country',
      // Metadata fields to exclude
      'form_id',
      'form_type',
      'submission_id',
      'submission_date',
      '_wpcf7',
      '_wpcf7_version',
      '_wpcf7_locale',
      '_wpcf7_unit_tag',
      '_wpcf7_container_post',
    ]);

    const formFields: Record<string, unknown> = {};

    // Copy all fields that are not guest data
    for (const [key, value] of Object.entries(wpData)) {
      if (!guestFields.has(key) && value !== undefined && value !== null && value !== '') {
        // Clean up CF7 field names (remove 'your-' prefix if present)
        const cleanKey = key.startsWith('your-') ? key.substring(5) : key;
        formFields[cleanKey] = value;
      }
    }

    // Add metadata
    formFields._submitted_at = new Date().toISOString();
    formFields._source = 'WordPress';

    return formFields;
  },

  /**
   * Normalizes phone format
   */
  normalizePhone(phone: string): string {
    if (!phone) return '';
    // Remove spaces and special characters except + at the start
    return phone.replace(/[^\d+]/g, '');
  },

  /**
   * Cleans phone number removing country code
   */
  cleanPhoneNumber(phone: string): string {
    if (!phone) return '';
    // If starts with +1, remove it
    if (phone.startsWith('+1')) {
      return phone.substring(2);
    }
    // If starts with +, remove country code (assuming 1-3 digits)
    if (phone.startsWith('+')) {
      const match = phone.match(/^\+\d{1,3}(\d+)$/);
      return match ? match[1] : phone.replace('+', '');
    }
    return phone;
  },

  /**
   * Detects country code from phone number
   */
  detectCountryCode(phone: string, country?: string): number {
    // If phone has explicit country code
    if (phone.startsWith('+1')) return 1; // USA/Canada
    if (phone.startsWith('+52')) return 52; // Mexico
    if (phone.startsWith('+44')) return 44; // UK

    // Based on country
    const countryLower = (country || '').toLowerCase();
    if (countryLower.includes('mexico') || countryLower === 'mx') return 52;
    if (countryLower.includes('canada') || countryLower === 'ca') return 1;
    if (countryLower.includes('uk') || countryLower.includes('united kingdom')) return 44;

    // Default: USA
    return 1;
  },

  /**
   * Creates a custom mapping for specific forms
   * Useful when the exact WordPress form structure is known
   */
  createCustomMapping(
    wpData: Record<string, unknown>,
    fieldMappings: Array<{
      from: string;
      to: string;
      transform?: (val: unknown) => unknown;
    }>
  ): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const mapping of fieldMappings) {
      const value = wpData[mapping.from];
      if (value !== undefined) {
        result[mapping.to] = mapping.transform ? mapping.transform(value) : value;
      }
    }

    return result;
  },
};

/**
 * WordPress Form Types
 *
 * Types for data coming from WordPress forms (Contact Form 7, etc.)
 */

// Generic WordPress form submission structure
export interface WordPressFormSubmission {
  // Form identification
  form_id?: string;
  form_type?: string;
  submission_id?: string;
  submission_date?: string;

  // Personal data (field names may vary)
  email: string;
  first_name?: string;
  firstName?: string;
  last_name?: string;
  lastName?: string;
  name?: string; // Full name
  full_name?: string;
  'your-name'?: string; // CF7 default
  'your-email'?: string; // CF7 default

  // Contact
  phone?: string;
  phone_number?: string;
  mobile?: string;
  telephone?: string;
  'your-phone'?: string; // CF7 style

  // Address
  address?: string;
  address_line_1?: string;
  street_address?: string;
  city?: string;
  state?: string;
  zip?: string;
  zip_code?: string;
  postal_code?: string;
  country?: string;

  // Medical fields (common for healthcare forms)
  medical_history?: string;
  allergies?: string;
  conditions?: string;
  medications?: string;
  health_concerns?: string;

  // Appointment preferences
  preferred_date?: string;
  preferred_time?: string;
  service_type?: string;
  provider_preference?: string;

  // Dynamic additional fields
  [key: string]: unknown;
}

// Webhook payload wrapper (if WordPress sends additional metadata)
export interface WordPressWebhookPayload {
  action?: string;
  form_name?: string;
  submission: WordPressFormSubmission;
  meta?: {
    source_url?: string;
    user_agent?: string;
    ip_address?: string;
    timestamp?: string;
  };
}

// Field mapping configuration
export interface FieldMapping {
  wordpressField: string;
  zenotiField: string;
  transform?: (value: unknown) => unknown;
  required?: boolean;
}

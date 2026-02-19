/**
 * WordPress Contact Form 7 - Dr. Foulad Consultation Form
 *
 * This defines the structure of the form submission from WordPress
 */

export interface FouladConsultationForm {
  // Personal Information
  'first-name': string;
  'last-name': string;
  'dob': string;              // MM/DD/YYYY
  'sex': 'Male' | 'Female';
  'phone': string;
  'email': string;
  'address': string;
  'city': string;
  'state': string;
  'zip': string;
  'country': string;
  'contact-method': 'Email' | 'Phone' | 'Text';
  'contact-time': string;
  'referral': string;

  // Procedures of Interest
  'procedures': string | string[];  // Can be single or multiple selections
  'other-procedure'?: string;

  // Medical History
  'height': string;
  'weight': string;
  'weight-loss': 'Yes' | 'No';
  'goal-weight'?: string;
  'weight-loss-medications': string;
  'medical-conditions': string;
  'medications': string;
  'allergies': string;
  'smoking': 'Yes' | 'No';
  'tobacco-history': 'Yes' | 'No';
  'surgery-timeline': string;
  'past-surgeries': string;
  'complications': string;
  'satisfaction': string;
  'previous-treatments'?: string | string[];
  'recent-treatments'?: 'Yes' | 'No';

  // Photos (file paths or URLs)
  'front-photo'?: string;
  'left-profile'?: string;
  'right-profile'?: string;
  'left-oblique'?: string;
  'right-oblique'?: string;

  // Consent
  'consent': string;

  // CF7 Metadata (optional)
  '_wpcf7'?: string;
  '_wpcf7_version'?: string;
  '_wpcf7_locale'?: string;
  '_wpcf7_unit_tag'?: string;
}

/**
 * Procedure options available in the form
 */
export const PROCEDURE_OPTIONS = [
  'Extended Deep Plane Facelift and Deep Neck Lift',
  'MIDS Neck Lift',
  'Neck Liposuction',
  'Fat Transfer to Face',
  'Browlift / Forehead Lift',
  'Upper Eyelid Lift (Upper Blepharoplasty)',
  'Lower Eyelid Lift (Lower Blepharoplasty)',
  'Lip Lift',
  'Chin Implant',
  'Rhinoplasty',
  'Buccal Fat Reduction',
  'Fractional CO2 Laser',
  'Earlobe Reduction or Repair',
  'Other',
] as const;

/**
 * Previous treatment options
 */
export const PREVIOUS_TREATMENT_OPTIONS = [
  'Botox or other neuromodulators',
  'Hyaluronic Acid Fillers',
  'Sculptra',
  'Radiesse',
  'Ultherapy',
  'Thermage',
  'RF Microneedling (e.g., Morpheus8)',
  'Fraxel',
  'Laser Treatment for Facial Capillaries',
  'Laser Hair Removal',
  'Thread lift',
] as const;

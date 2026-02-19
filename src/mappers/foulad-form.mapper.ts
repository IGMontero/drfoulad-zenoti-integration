/**
 * Dr. Foulad Consultation Form Mapper
 *
 * Maps WordPress CF7 form data to Zenoti Guest and Opportunity structures
 */

import { FouladConsultationForm } from '../types/wordpress-form.types.js';

/**
 * Zenoti Guest structure for creation
 */
export interface ZenotiGuestPayload {
  center_id: string;
  personal_info: {
    first_name: string;
    last_name: string;
    email: string;
    date_of_birth?: string;
    gender?: number;  // 0 = Female, 1 = Male
    mobile_phone?: {
      country_code: number;
      number: string;
    };
  };
  address_info?: {
    address_1?: string;
    city?: string;
    state_id?: number;
    zip_code?: string;
    country_id?: number;
  };
  referral?: {
    source?: string;
  };
  preferences?: {
    receive_transactional_email?: boolean;
    receive_transactional_sms?: boolean;
    receive_marketing_email?: boolean;
    receive_marketing_sms?: boolean;
  };
}

/**
 * Zenoti Opportunity structure for creation
 */
export interface ZenotiOpportunityPayload {
  center_id: string;
  guest_id: string;
  created_by_id: string;
  type: 'Memberships' | 'Packages' | 'Others';
  opportunity_title: string;
  description?: string;
  followup_date: string;  // Required by Zenoti API
}

/**
 * Mapped result containing both Guest and Opportunity data
 */
export interface MappedFormResult {
  guest: ZenotiGuestPayload;
  opportunity: Omit<ZenotiOpportunityPayload, 'guest_id'>;
  medicalHistory: string;
  proceduresOfInterest: string[];
  photoUrls: {
    front?: string;
    leftProfile?: string;
    rightProfile?: string;
    leftOblique?: string;
    rightOblique?: string;
  };
  raw: FouladConsultationForm;
}

/**
 * Mapper for Dr. Foulad's consultation form
 */
export const fouladFormMapper = {
  /**
   * Maps the complete WordPress form to Zenoti structures
   */
  mapForm(formData: FouladConsultationForm, centerId: string, createdById: string): MappedFormResult {
    const guest = this.mapToGuest(formData, centerId);
    const procedures = this.extractProcedures(formData);
    const medicalHistory = this.formatMedicalHistory(formData);
    const opportunity = this.mapToOpportunity(formData, centerId, createdById, procedures);
    const photoUrls = this.extractPhotoUrls(formData);

    return {
      guest,
      opportunity,
      medicalHistory,
      proceduresOfInterest: procedures,
      photoUrls,
      raw: formData,
    };
  },

  /**
   * Maps form data to Zenoti Guest payload
   */
  mapToGuest(formData: FouladConsultationForm, centerId: string): ZenotiGuestPayload {
    return {
      center_id: centerId,
      personal_info: {
        first_name: formData['first-name']?.trim() || '',
        last_name: formData['last-name']?.trim() || '',
        email: formData['email']?.trim().toLowerCase() || '',
        date_of_birth: this.convertDateFormat(formData['dob']),
        gender: this.mapGender(formData['sex']),
        mobile_phone: this.parsePhone(formData['phone']),
      },
      address_info: {
        address_1: formData['address']?.trim(),
        city: formData['city']?.trim(),
        // Note: state_id and country_id need to be mapped to Zenoti IDs
        // For now, we'll store the text values in a note
        zip_code: formData['zip']?.trim(),
      },
      referral: {
        source: formData['referral']?.trim(),
      },
      preferences: {
        receive_transactional_email: formData['contact-method'] === 'Email',
        receive_transactional_sms: formData['contact-method'] === 'Text',
        receive_marketing_email: false,
        receive_marketing_sms: false,
      },
    };
  },

  /**
   * Maps form data to Zenoti Opportunity payload
   */
  mapToOpportunity(
    formData: FouladConsultationForm,
    centerId: string,
    createdById: string,
    procedures: string[]
  ): Omit<ZenotiOpportunityPayload, 'guest_id'> {
    const proceduresSummary = procedures.length > 0
      ? procedures.slice(0, 3).join(', ') + (procedures.length > 3 ? '...' : '')
      : 'General Consultation';

    // Set followup_date to 3 days from now (business days consideration)
    const followupDate = new Date();
    followupDate.setDate(followupDate.getDate() + 3);
    const followupDateStr = followupDate.toISOString();

    return {
      center_id: centerId,
      created_by_id: createdById,
      type: 'Others',
      opportunity_title: `[AUTO] Website Consultation - ${proceduresSummary}`,
      description: this.formatOpportunityDescription(formData, procedures),
      followup_date: followupDateStr,
    };
  },

  /**
   * Formats the complete medical history as a text block
   */
  formatMedicalHistory(formData: FouladConsultationForm): string {
    const sections: string[] = [];

    // Physical Info
    sections.push('=== PHYSICAL INFORMATION ===');
    sections.push(`Height: ${formData['height'] || 'Not provided'}`);
    sections.push(`Weight: ${formData['weight'] || 'Not provided'}`);
    sections.push(`Currently losing weight: ${formData['weight-loss'] || 'Not specified'}`);
    if (formData['goal-weight']) {
      sections.push(`Pounds from goal weight: ${formData['goal-weight']}`);
    }

    // Medications
    sections.push('\n=== MEDICATIONS ===');
    sections.push(`Weight loss medications: ${formData['weight-loss-medications'] || 'None'}`);
    sections.push(`Current medications: ${formData['medications'] || 'None'}`);
    sections.push(`Allergies: ${formData['allergies'] || 'None'}`);

    // Medical Conditions
    sections.push('\n=== MEDICAL CONDITIONS ===');
    sections.push(`Conditions: ${formData['medical-conditions'] || 'None'}`);

    // Tobacco/Smoking
    sections.push('\n=== TOBACCO/NICOTINE USE ===');
    sections.push(`Currently smokes/uses nicotine: ${formData['smoking'] || 'Not specified'}`);
    sections.push(`History of tobacco/nicotine use: ${formData['tobacco-history'] || 'Not specified'}`);

    // Surgery History
    sections.push('\n=== SURGICAL HISTORY ===');
    sections.push(`Past surgeries: ${formData['past-surgeries'] || 'None'}`);
    sections.push(`Complications: ${formData['complications'] || 'None'}`);
    sections.push(`Satisfaction with previous procedures: ${formData['satisfaction'] || 'N/A'}`);

    // Previous Treatments
    if (formData['previous-treatments']) {
      const treatments = Array.isArray(formData['previous-treatments'])
        ? formData['previous-treatments']
        : [formData['previous-treatments']];
      sections.push('\n=== PREVIOUS TREATMENTS ===');
      sections.push(treatments.join(', '));
    }

    if (formData['recent-treatments']) {
      sections.push(`Recent threads/Sculptra/Radiesse (last 6 months): ${formData['recent-treatments']}`);
    }

    // Timeline
    sections.push('\n=== SURGERY TIMELINE ===');
    sections.push(`Interested in having surgery: ${formData['surgery-timeline'] || 'Not specified'}`);

    return sections.join('\n');
  },

  /**
   * Formats the opportunity description with all relevant info
   */
  formatOpportunityDescription(formData: FouladConsultationForm, procedures: string[]): string {
    const sections: string[] = [];

    // Contact Preferences
    sections.push('CONTACT PREFERENCES:');
    sections.push(`- Preferred method: ${formData['contact-method'] || 'Not specified'}`);
    sections.push(`- Best time: ${formData['contact-time'] || 'Not specified'}`);
    sections.push(`- Referral source: ${formData['referral'] || 'Not specified'}`);

    // Procedures
    sections.push('\nPROCEDURES OF INTEREST:');
    if (procedures.length > 0) {
      procedures.forEach(p => sections.push(`- ${p}`));
    } else {
      sections.push('- Not specified');
    }

    if (formData['other-procedure']) {
      sections.push(`- Other: ${formData['other-procedure']}`);
    }

    // Location
    sections.push('\nLOCATION:');
    sections.push(`${formData['address'] || ''}`);
    sections.push(`${formData['city'] || ''}, ${formData['state'] || ''} ${formData['zip'] || ''}`);
    sections.push(`${formData['country'] || ''}`);

    // Surgery Timeline
    sections.push(`\nSURGERY TIMELINE: ${formData['surgery-timeline'] || 'Not specified'}`);

    return sections.join('\n');
  },

  /**
   * Extracts procedures of interest from checkbox selections
   */
  extractProcedures(formData: FouladConsultationForm): string[] {
    const procedures = formData['procedures'];
    if (!procedures) return [];

    if (Array.isArray(procedures)) {
      return procedures;
    }

    // Single selection or comma-separated
    return procedures.split(',').map(p => p.trim()).filter(Boolean);
  },

  /**
   * Extracts photo URLs/paths
   */
  extractPhotoUrls(formData: FouladConsultationForm) {
    return {
      front: formData['front-photo'],
      leftProfile: formData['left-profile'],
      rightProfile: formData['right-profile'],
      leftOblique: formData['left-oblique'],
      rightOblique: formData['right-oblique'],
    };
  },

  /**
   * Converts MM/DD/YYYY to YYYY-MM-DD format for Zenoti
   */
  convertDateFormat(dateStr: string | undefined): string | undefined {
    if (!dateStr) return undefined;

    // Handle MM/DD/YYYY format
    const match = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (match) {
      const [, month, day, year] = match;
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }

    // If already in correct format or unrecognized, return as-is
    return dateStr;
  },

  /**
   * Maps gender string to Zenoti numeric value
   */
  mapGender(sex: string | undefined): number | undefined {
    if (!sex) return undefined;
    const normalized = sex.toLowerCase();
    if (normalized === 'female') return 0;
    if (normalized === 'male') return 1;
    return undefined;
  },

  /**
   * Parses phone number into country code and number
   */
  parsePhone(phone: string | undefined): { country_code: number; number: string } | undefined {
    if (!phone) return undefined;

    // Remove all non-digit characters except +
    let cleaned = phone.replace(/[^\d+]/g, '');

    // Default to US country code
    let countryCode = 1;
    let number = cleaned;

    // If starts with +, extract country code
    if (cleaned.startsWith('+')) {
      if (cleaned.startsWith('+1')) {
        countryCode = 1;
        number = cleaned.substring(2);
      } else {
        // For other country codes, assume first 1-3 digits after +
        const match = cleaned.match(/^\+(\d{1,3})(\d+)$/);
        if (match) {
          countryCode = parseInt(match[1], 10);
          number = match[2];
        }
      }
    } else if (cleaned.startsWith('1') && cleaned.length === 11) {
      // US number with leading 1
      countryCode = 1;
      number = cleaned.substring(1);
    }

    return {
      country_code: countryCode,
      number: number,
    };
  },
};

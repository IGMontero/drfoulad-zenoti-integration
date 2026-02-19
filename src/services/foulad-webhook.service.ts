/**
 * Foulad Webhook Service
 *
 * Orchestrates the complete WordPress to Zenoti flow for Dr. Foulad's consultation form:
 * 1. Receive WordPress form data
 * 2. Map fields to Zenoti format
 * 3. Find or create guest
 * 4. Create Opportunity (sales lead)
 * 5. Add medical history as a note to the Opportunity
 *
 * NOTE: All write operations are disabled by default (DRY_RUN mode).
 * Set ZENOTI_DRY_RUN=false in .env to enable actual writes.
 */

import { guestService } from './guest.service.js';
import { opportunityService } from './opportunity.service.js';
import { fouladFormMapper, MappedFormResult, ZenotiOpportunityPayload } from '../mappers/foulad-form.mapper.js';
import { FouladConsultationForm } from '../types/wordpress-form.types.js';
import { zenotiConfig } from '../config/zenoti.config.js';
import { logger } from '../utils/logger.js';

const DRY_RUN = process.env.ZENOTI_DRY_RUN !== 'false';

// Default employee ID for "Care Hub" - used as created_by_id for opportunities
const DEFAULT_CREATED_BY_ID = '6c7f4a99-87e3-4fdb-b4c1-955bd8dfed52';

export interface FouladWebhookResult {
  success: boolean;
  dry_run: boolean;
  guest?: {
    id: string;
    is_new: boolean;
    email: string;
  };
  opportunity?: {
    id: string;
    title: string;
  };
  note_added?: boolean;
  mapped_data?: MappedFormResult;
  error?: string;
  errors?: string[];
}

export interface FouladWebhookConfig {
  center_id?: string;
  created_by_id?: string;
}

/**
 * Service for processing Dr. Foulad's consultation form webhooks
 */
export const fouladWebhookService = {
  /**
   * Processes a Dr. Foulad consultation form submission
   *
   * Complete flow:
   * 1. Map WordPress form data to Zenoti structures
   * 2. Find or create guest by email
   * 3. Create Opportunity linked to the guest
   * 4. Add medical history as a note to the Opportunity
   */
  async processConsultationForm(
    formData: FouladConsultationForm,
    config: FouladWebhookConfig = {}
  ): Promise<FouladWebhookResult> {
    const centerId = config.center_id || zenotiConfig.defaultCenterId;
    const createdById = config.created_by_id || DEFAULT_CREATED_BY_ID;
    const errors: string[] = [];

    logger.info('Processing Foulad consultation form', {
      email: formData.email,
      dry_run: DRY_RUN,
      center_id: centerId,
    });

    // Validate center_id
    if (!centerId) {
      return {
        success: false,
        dry_run: DRY_RUN,
        error: 'center_id is required. Set ZENOTI_DEFAULT_CENTER_ID in .env or pass in config.',
      };
    }

    // 1. Map WordPress form data to Zenoti structures
    const mappedData = fouladFormMapper.mapForm(formData, centerId, createdById);

    logger.info('Mapped form data', {
      guest_email: mappedData.guest.personal_info.email,
      guest_name: `${mappedData.guest.personal_info.first_name} ${mappedData.guest.personal_info.last_name}`,
      procedures_count: mappedData.proceduresOfInterest.length,
      opportunity_title: mappedData.opportunity.opportunity_title,
    });

    // Validate required fields
    if (!mappedData.guest.personal_info.email) {
      return {
        success: false,
        dry_run: DRY_RUN,
        error: 'Email is required but was not found in form data',
        mapped_data: mappedData,
      };
    }

    if (!mappedData.guest.personal_info.first_name) {
      return {
        success: false,
        dry_run: DRY_RUN,
        error: 'First name is required but was not found in form data',
        mapped_data: mappedData,
      };
    }

    // 2. Find or create guest
    let guestId: string;
    let guestIsNew: boolean;

    const guestResult = await guestService.findGuestByEmail(
      mappedData.guest.personal_info.email,
      centerId
    );

    if (!guestResult.success) {
      return {
        success: false,
        dry_run: DRY_RUN,
        error: `Failed to search for guest: ${guestResult.error?.message}`,
        mapped_data: mappedData,
      };
    }

    if (guestResult.data) {
      // Guest exists
      guestId = guestResult.data.id;
      guestIsNew = false;
      logger.info(`Found existing guest: ${guestId}`);
    } else {
      // Create new guest
      logger.info(`Guest not found, creating new guest for: ${mappedData.guest.personal_info.email}`);

      const createResult = await guestService.createGuestFromPayload(mappedData.guest);

      if (!createResult.success || !createResult.data) {
        return {
          success: false,
          dry_run: DRY_RUN,
          error: `Failed to create guest: ${createResult.error?.message}`,
          mapped_data: mappedData,
        };
      }

      guestId = createResult.data.id;
      guestIsNew = true;
      logger.info(`Created new guest: ${guestId}`);
    }

    // 3. Create Opportunity
    const opportunityPayload: ZenotiOpportunityPayload = {
      ...mappedData.opportunity,
      guest_id: guestId,
    };

    const opportunityResult = await opportunityService.createOpportunity(opportunityPayload);

    if (!opportunityResult.success || !opportunityResult.data) {
      errors.push(`Failed to create opportunity: ${opportunityResult.error?.message}`);
      logger.error('Failed to create opportunity', {
        guest_id: guestId,
        error: opportunityResult.error,
      });

      return {
        success: false,
        dry_run: DRY_RUN,
        guest: {
          id: guestId,
          is_new: guestIsNew,
          email: mappedData.guest.personal_info.email,
        },
        error: errors.join('; '),
        errors,
        mapped_data: mappedData,
      };
    }

    const opportunityId = opportunityResult.data.opportunity_id;
    logger.info(`Created opportunity: ${opportunityId}`);

    // 4. Add identifier note first
    const timestamp = new Date().toISOString();
    const identifierNote = `[AUTO-CREATED]\nSource: Website Consultation Form\nCreated: ${timestamp}\nGuest Email: ${mappedData.guest.personal_info.email}\nGuest New: ${guestIsNew ? 'Yes' : 'No (existing)'}`;

    await opportunityService.addNoteToOpportunity(opportunityId, identifierNote);

    // 5. Add medical history as a note
    let noteAdded = false;

    if (mappedData.medicalHistory) {
      const noteResult = await opportunityService.addNoteToOpportunity(
        opportunityId,
        `MEDICAL HISTORY:\n\n${mappedData.medicalHistory}`
      );

      if (noteResult.success) {
        noteAdded = true;
        logger.info('Added medical history note to opportunity');
      } else {
        errors.push(`Failed to add medical history note: ${noteResult.error?.message}`);
        logger.warn('Failed to add medical history note', {
          opportunity_id: opportunityId,
          error: noteResult.error,
        });
      }
    }

    // Add photo URLs as a separate note if available
    const photoUrls = Object.entries(mappedData.photoUrls)
      .filter(([, url]) => url)
      .map(([type, url]) => `${type}: ${url}`)
      .join('\n');

    if (photoUrls) {
      const photoNoteResult = await opportunityService.addNoteToOpportunity(
        opportunityId,
        `PHOTOS SUBMITTED:\n\n${photoUrls}`
      );

      if (!photoNoteResult.success) {
        errors.push(`Failed to add photos note: ${photoNoteResult.error?.message}`);
        logger.warn('Failed to add photos note', {
          opportunity_id: opportunityId,
          error: photoNoteResult.error,
        });
      }
    }

    // Success!
    logger.info('Foulad consultation form processed successfully', {
      guest_id: guestId,
      guest_is_new: guestIsNew,
      opportunity_id: opportunityId,
      note_added: noteAdded,
      dry_run: DRY_RUN,
    });

    return {
      success: true,
      dry_run: DRY_RUN,
      guest: {
        id: guestId,
        is_new: guestIsNew,
        email: mappedData.guest.personal_info.email,
      },
      opportunity: {
        id: opportunityId,
        title: mappedData.opportunity.opportunity_title,
      },
      note_added: noteAdded,
      mapped_data: mappedData,
      errors: errors.length > 0 ? errors : undefined,
    };
  },

  /**
   * Validates and maps form data without writing to Zenoti
   * Useful for testing the mapping
   */
  async validateAndMapFormData(
    formData: FouladConsultationForm,
    config: FouladWebhookConfig = {}
  ): Promise<FouladWebhookResult> {
    const centerId = config.center_id || zenotiConfig.defaultCenterId || 'test-center';
    const createdById = config.created_by_id || DEFAULT_CREATED_BY_ID;

    const mappedData = fouladFormMapper.mapForm(formData, centerId, createdById);

    // Validate required fields
    const errors: string[] = [];

    if (!mappedData.guest.personal_info.email) {
      errors.push('Email is required');
    }

    if (!mappedData.guest.personal_info.first_name) {
      errors.push('First name is required');
    }

    if (!mappedData.guest.personal_info.last_name) {
      errors.push('Last name is required');
    }

    return {
      success: errors.length === 0,
      dry_run: true,
      mapped_data: mappedData,
      error: errors.length > 0 ? errors.join('; ') : undefined,
      errors: errors.length > 0 ? errors : undefined,
    };
  },

  /**
   * Returns current DRY_RUN status
   */
  isDryRunEnabled(): boolean {
    return DRY_RUN;
  },
};

/**
 * Opportunity Service
 *
 * Handles creating and managing Opportunities in Zenoti.
 *
 * NOTE: All write operations are disabled by default (DRY_RUN mode).
 * Set ZENOTI_DRY_RUN=false in .env to enable actual writes.
 */

import { zenotiClient } from '../clients/zenoti.client.js';
import { ZenotiOpportunityPayload } from '../mappers/foulad-form.mapper.js';
import { ZenotiApiResponse } from '../types/zenoti.types.js';
import { logger } from '../utils/logger.js';

const DRY_RUN = process.env.ZENOTI_DRY_RUN !== 'false';

export interface OpportunityResult {
  opportunity_id: string;
  success: boolean;
}

export const opportunityService = {
  /**
   * Creates an opportunity in Zenoti
   *
   * In DRY_RUN mode, this only logs what would be created
   */
  async createOpportunity(
    payload: ZenotiOpportunityPayload
  ): Promise<ZenotiApiResponse<OpportunityResult>> {
    logger.info('Creating opportunity', {
      guest_id: payload.guest_id,
      title: payload.opportunity_title,
      dry_run: DRY_RUN,
    });

    if (DRY_RUN) {
      logger.info('[DRY RUN] Would create opportunity:', payload);
      return {
        success: true,
        data: {
          opportunity_id: 'dry-run-' + Date.now(),
          success: true,
        },
      };
    }

    // Actual API call (only when DRY_RUN is disabled)
    return zenotiClient.createOpportunity(payload);
  },

  /**
   * Adds a note to an existing opportunity
   */
  async addNoteToOpportunity(
    opportunityId: string,
    note: string
  ): Promise<ZenotiApiResponse<{ success: boolean }>> {
    logger.info('Adding note to opportunity', {
      opportunity_id: opportunityId,
      note_length: note.length,
      dry_run: DRY_RUN,
    });

    if (DRY_RUN) {
      logger.info('[DRY RUN] Would add note to opportunity:', {
        opportunity_id: opportunityId,
        note_preview: note.substring(0, 200) + '...',
      });
      return {
        success: true,
        data: { success: true },
      };
    }

    // Actual API call (only when DRY_RUN is disabled)
    return zenotiClient.addOpportunityNote(opportunityId, note);
  },

  /**
   * Lists opportunities for a guest
   */
  async getGuestOpportunities(
    guestId: string,
    centerId: string
  ): Promise<ZenotiApiResponse<unknown[]>> {
    return zenotiClient.listOpportunities({
      view_id: centerId,
      guest_id: guestId,
    });
  },
};

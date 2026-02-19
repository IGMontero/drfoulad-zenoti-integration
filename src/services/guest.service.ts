/**
 * Guest Service
 *
 * Handles guest-related operations in Zenoti:
 * - Search for existing guests
 * - Create new guests
 * - Find or create guests by email
 *
 * NOTE: All write operations are disabled by default (DRY_RUN mode).
 * Set ZENOTI_DRY_RUN=false in .env to enable actual writes.
 */
import { zenotiClient } from '../clients/zenoti.client.js';
import {
  ZenotiGuest,
  ZenotiApiResponse,
  ZenotiCreateGuestRequest,
} from '../types/zenoti.types.js';
import { ZenotiGuestPayload } from '../mappers/foulad-form.mapper.js';
import { logger } from '../utils/logger.js';

const DRY_RUN = process.env.ZENOTI_DRY_RUN !== 'false';

export interface GuestData {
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
  dateOfBirth?: string;
  gender?: number;
}

export interface GuestServiceResult {
  guest: ZenotiGuest;
  isNew: boolean;
}

/**
 * Service for guest management in Zenoti
 */
export const guestService = {
  /**
   * Finds a guest by email. If not found, creates a new one.
   *
   * Flow:
   * 1. Search guest by email
   * 2. If exists, return it
   * 3. If not exists, create new guest
   */
  async findOrCreateGuest(
    data: GuestData,
    centerId: string
  ): Promise<ZenotiApiResponse<GuestServiceResult>> {
    try {
      logger.info(`Finding or creating guest for email: ${data.email}`);

      // 1. Search for existing guest
      const searchResult = await zenotiClient.findGuestByEmail(data.email, centerId);

      if (!searchResult.success) {
        return { success: false, error: searchResult.error };
      }

      // 2. If exists, return it
      if (searchResult.data) {
        logger.info(`Found existing guest: ${searchResult.data.id}`);
        return {
          success: true,
          data: {
            guest: searchResult.data,
            isNew: false,
          },
        };
      }

      // 3. If not exists, create new guest
      logger.info(`Guest not found, creating new guest for: ${data.email}`);

      const createResult = await this.createGuest(data, centerId);

      if (!createResult.success || !createResult.data) {
        return { success: false, error: createResult.error };
      }

      logger.info(`Created new guest: ${createResult.data.id}`);
      return {
        success: true,
        data: {
          guest: createResult.data,
          isNew: true,
        },
      };
    } catch (error) {
      logger.error('Error in findOrCreateGuest:', error);
      return {
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      };
    }
  },

  /**
   * Creates a new guest in Zenoti
   *
   * In DRY_RUN mode, this only logs what would be created
   */
  async createGuest(
    data: GuestData,
    centerId: string
  ): Promise<ZenotiApiResponse<ZenotiGuest>> {
    try {
      logger.info(`Creating guest: ${data.email} in center: ${centerId}`, {
        dry_run: DRY_RUN,
      });

      const createRequest: ZenotiCreateGuestRequest = {
        center_id: centerId,
        personal_info: {
          first_name: data.firstName,
          last_name: data.lastName,
          email: data.email,
          date_of_birth: data.dateOfBirth,
          gender: data.gender,
          mobile_phone: data.phone
            ? {
                country_code: data.phoneCountryCode || 1,
                number: data.phone,
              }
            : undefined,
        },
        address_info: {
          address_1: data.address,
          city: data.city,
          zip_code: data.zipCode,
        },
        preferences: {
          receive_transactional_email: true,
          receive_marketing_email: false,
        },
      };

      if (DRY_RUN) {
        logger.info('[DRY RUN] Would create guest:', createRequest);
        // Return a mock guest for dry run
        return {
          success: true,
          data: {
            id: 'dry-run-' + Date.now(),
            center_id: centerId,
            personal_info: {
              first_name: data.firstName,
              last_name: data.lastName,
              email: data.email,
            },
          },
        };
      }

      // Actual API call (only when DRY_RUN is disabled)
      return zenotiClient.createGuest(createRequest);
    } catch (error) {
      logger.error('Error creating guest:', error);
      return {
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Unknown error',
        },
      };
    }
  },

  /**
   * Creates a guest from a ZenotiGuestPayload (used by foulad-webhook.service)
   */
  async createGuestFromPayload(
    payload: ZenotiGuestPayload
  ): Promise<ZenotiApiResponse<ZenotiGuest>> {
    logger.info('Creating guest from payload', {
      email: payload.personal_info.email,
      center_id: payload.center_id,
      dry_run: DRY_RUN,
    });

    if (DRY_RUN) {
      logger.info('[DRY RUN] Would create guest:', payload);
      return {
        success: true,
        data: {
          id: 'dry-run-' + Date.now(),
          center_id: payload.center_id,
          personal_info: {
            first_name: payload.personal_info.first_name,
            last_name: payload.personal_info.last_name,
            email: payload.personal_info.email,
          },
        },
      };
    }

    return zenotiClient.createGuest(payload as ZenotiCreateGuestRequest);
  },

  /**
   * Searches for a guest by email (read-only)
   */
  async findGuestByEmail(
    email: string,
    centerId?: string
  ): Promise<ZenotiApiResponse<ZenotiGuest | null>> {
    return zenotiClient.findGuestByEmail(email, centerId);
  },

  /**
   * Gets guest details by ID (read-only)
   */
  async getGuest(guestId: string): Promise<ZenotiApiResponse<ZenotiGuest>> {
    return zenotiClient.getGuest(guestId);
  },
};

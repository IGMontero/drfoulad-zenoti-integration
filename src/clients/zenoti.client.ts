/**
 * Zenoti API Client
 *
 * IMPORTANTE: Este cliente actualmente solo implementa métodos READ-ONLY (GET)
 * para exploración segura de datos de producción.
 *
 * Los métodos de escritura (POST/PUT/DELETE) se implementarán después
 * de validar la estructura de datos con el cliente.
 */
import axios, { AxiosInstance, AxiosError } from 'axios';
import { zenotiConfig } from '../config/zenoti.config.js';
import {
  ZenotiCenter,
  ZenotiCentersResponse,
  ZenotiGuest,
  ZenotiSearchGuestsResponse,
  ZenotiGuestFormResponse,
  ZenotiApiResponse,
  ZenotiCreateGuestRequest,
  ZenotiCreateGuestResponse,
  ZenotiOpportunity,
  ZenotiOpportunitiesResponse,
  ZenotiCreateOpportunityRequest,
  ZenotiCreateOpportunityResponse,
} from '../types/zenoti.types.js';
import { logger } from '../utils/logger.js';

export class ZenotiClient {
  private client: AxiosInstance;
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = zenotiConfig.baseUrl;

    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `apikey ${zenotiConfig.apiKey}`,
        // Some endpoints may also require these headers
        'application_id': zenotiConfig.applicationId,
        'application_secret': zenotiConfig.secretCode,
      },
      timeout: 30000,
    });

    // Request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.debug(`Zenoti API Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        logger.error('Zenoti API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        logger.debug(`Zenoti API Response: ${response.status} from ${response.config.url}`);
        return response;
      },
      (error: AxiosError) => {
        const errorData = error.response?.data as Record<string, unknown>;
        logger.error('Zenoti API Error:', {
          status: error.response?.status,
          message: errorData?.message || error.message,
          url: error.config?.url,
          data: errorData,
        });
        return Promise.reject(error);
      }
    );
  }

  // ============================================
  // CENTERS (READ-ONLY)
  // ============================================

  /**
   * Lista todos los centers de la organización
   * GET /v1/centers
   */
  async listCenters(): Promise<ZenotiApiResponse<ZenotiCenter[]>> {
    try {
      const response = await this.client.get<ZenotiCentersResponse>('/centers');
      return {
        success: true,
        data: response.data.centers || [],
      };
    } catch (error) {
      return this.handleError(error, 'listCenters');
    }
  }

  /**
   * Obtiene un center específico por ID
   * GET /v1/centers/{center_id}
   */
  async getCenter(centerId: string): Promise<ZenotiApiResponse<ZenotiCenter>> {
    try {
      const response = await this.client.get<ZenotiCenter>(`/centers/${centerId}`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return this.handleError(error, 'getCenter');
    }
  }

  // ============================================
  // GUESTS (READ-ONLY)
  // ============================================

  /**
   * Busca guests por diferentes criterios
   * GET /v1/guests/search
   */
  async searchGuests(params: {
    email?: string;
    phone?: string;
    first_name?: string;
    last_name?: string;
    user_code?: string;
    center_id?: string;
    page?: number;
    size?: number;
  }): Promise<ZenotiApiResponse<ZenotiGuest[]>> {
    try {
      const queryParams = new URLSearchParams();

      if (params.email) queryParams.append('email', params.email);
      if (params.phone) queryParams.append('phone', params.phone);
      if (params.first_name) queryParams.append('first_name', params.first_name);
      if (params.last_name) queryParams.append('last_name', params.last_name);
      if (params.user_code) queryParams.append('user_code', params.user_code);
      if (params.center_id) queryParams.append('center_id', params.center_id);
      if (params.page) queryParams.append('page', params.page.toString());
      if (params.size) queryParams.append('size', params.size.toString());

      const response = await this.client.get<ZenotiSearchGuestsResponse>(
        `/guests/search?${queryParams.toString()}`
      );

      return {
        success: true,
        data: response.data.guests || [],
      };
    } catch (error) {
      return this.handleError(error, 'searchGuests');
    }
  }

  /**
   * Busca un guest específicamente por email
   */
  async findGuestByEmail(
    email: string,
    centerId?: string
  ): Promise<ZenotiApiResponse<ZenotiGuest | null>> {
    const result = await this.searchGuests({
      email,
      center_id: centerId || zenotiConfig.defaultCenterId,
    });

    if (!result.success) {
      return { success: false, error: result.error };
    }

    const guest = result.data && result.data.length > 0 ? result.data[0] : null;
    return { success: true, data: guest };
  }

  /**
   * Obtiene detalles de un guest por ID
   * GET /v1/guests/{guest_id}
   */
  async getGuest(guestId: string): Promise<ZenotiApiResponse<ZenotiGuest>> {
    try {
      const response = await this.client.get<ZenotiGuest>(`/guests/${guestId}`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return this.handleError(error, 'getGuest');
    }
  }

  // ============================================
  // FORMS (READ-ONLY)
  // ============================================

  /**
   * Obtiene los forms de un guest
   * GET /v1/Guests/{guest_id}/Forms
   */
  async getGuestForms(
    guestId: string,
    versionNo?: number
  ): Promise<ZenotiApiResponse<ZenotiGuestFormResponse>> {
    try {
      const params = versionNo ? `?version_no=${versionNo}` : '';
      const response = await this.client.get<ZenotiGuestFormResponse>(
        `/Guests/${guestId}/Forms${params}`
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return this.handleError(error, 'getGuestForms');
    }
  }

  /**
   * Obtiene la estructura/campos de un form
   * GET /v1/forms/{form_id}/objects
   */
  async getFormFields(formId: string): Promise<ZenotiApiResponse<unknown>> {
    try {
      const response = await this.client.get(`/forms/${formId}/objects`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return this.handleError(error, 'getFormFields');
    }
  }

  /**
   * Lista forms disponibles (intenta diferentes endpoints)
   */
  async listForms(): Promise<ZenotiApiResponse<unknown>> {
    try {
      // Intentar endpoint de forms
      const response = await this.client.get('/forms');
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return this.handleError(error, 'listForms');
    }
  }

  // ============================================
  // GUESTS (WRITE)
  // ============================================

  /**
   * Creates a new guest in Zenoti
   * POST /v1/guests
   */
  async createGuest(
    request: ZenotiCreateGuestRequest
  ): Promise<ZenotiApiResponse<ZenotiGuest>> {
    try {
      logger.info('Creating guest', {
        email: request.personal_info.email,
        center_id: request.center_id,
      });

      const response = await this.client.post<ZenotiCreateGuestResponse>(
        '/guests',
        request
      );

      // Get the guest ID from response
      const guestId = response.data.guest_id || response.data.id;

      if (!guestId) {
        return {
          success: false,
          error: {
            message: 'Guest created but no ID returned',
            details: JSON.stringify(response.data),
          },
        };
      }

      // Fetch the full guest details
      return this.getGuest(guestId);
    } catch (error) {
      return this.handleError(error, 'createGuest');
    }
  }

  // ============================================
  // OPPORTUNITIES (READ)
  // ============================================

  /**
   * Lists opportunities with optional filters
   * GET /v1/opportunities
   */
  async listOpportunities(params: {
    view_id: string;
    guest_id?: string;
    page?: number;
    size?: number;
  }): Promise<ZenotiApiResponse<ZenotiOpportunity[]>> {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('view_id', params.view_id);

      if (params.guest_id) queryParams.append('guest_id', params.guest_id);
      if (params.page) queryParams.append('page', params.page.toString());
      if (params.size) queryParams.append('size', params.size.toString());

      const response = await this.client.get<ZenotiOpportunitiesResponse>(
        `/opportunities?${queryParams.toString()}`
      );

      return {
        success: true,
        data: response.data.opportunities || [],
      };
    } catch (error) {
      return this.handleError(error, 'listOpportunities');
    }
  }

  // ============================================
  // OPPORTUNITIES (WRITE)
  // ============================================

  /**
   * Creates a new opportunity in Zenoti
   * POST /v1/opportunities
   */
  async createOpportunity(
    request: ZenotiCreateOpportunityRequest
  ): Promise<ZenotiApiResponse<{ opportunity_id: string; success: boolean }>> {
    try {
      logger.info('Creating opportunity', {
        guest_id: request.guest_id,
        title: request.opportunity_title,
        type: request.type,
      });

      const response = await this.client.post<ZenotiCreateOpportunityResponse>(
        '/opportunities',
        request
      );

      const opportunityId = response.data.opportunity_id || response.data.id;

      if (!opportunityId) {
        return {
          success: false,
          error: {
            message: 'Opportunity created but no ID returned',
            details: JSON.stringify(response.data),
          },
        };
      }

      return {
        success: true,
        data: {
          opportunity_id: opportunityId,
          success: true,
        },
      };
    } catch (error) {
      return this.handleError(error, 'createOpportunity');
    }
  }

  /**
   * Adds a note to an existing opportunity
   * POST /v1/opportunities/{opportunity_id}/notes
   */
  async addOpportunityNote(
    opportunityId: string,
    note: string
  ): Promise<ZenotiApiResponse<{ success: boolean }>> {
    try {
      logger.info('Adding note to opportunity', {
        opportunity_id: opportunityId,
        note_length: note.length,
      });

      await this.client.post(`/opportunities/${opportunityId}/notes`, {
        notes: note,
      });

      return {
        success: true,
        data: { success: true },
      };
    } catch (error) {
      return this.handleError(error, 'addOpportunityNote');
    }
  }

  // ============================================
  // HEALTH CHECK
  // ============================================

  /**
   * Verifica la conexión con la API de Zenoti
   */
  async testConnection(): Promise<boolean> {
    try {
      const result = await this.listCenters();
      return result.success;
    } catch {
      return false;
    }
  }

  // ============================================
  // ERROR HANDLING
  // ============================================

  private handleError(error: unknown, method: string): ZenotiApiResponse<never> {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<Record<string, unknown>>;
      const errorMessage =
        (axiosError.response?.data?.message as string) || axiosError.message;

      logger.error(`ZenotiClient.${method} failed:`, {
        status: axiosError.response?.status,
        message: errorMessage,
        data: axiosError.response?.data,
      });

      return {
        success: false,
        error: {
          code: axiosError.response?.status?.toString(),
          message: errorMessage,
          details: JSON.stringify(axiosError.response?.data),
        },
      };
    }

    logger.error(`ZenotiClient.${method} unexpected error:`, error);
    return {
      success: false,
      error: {
        message: error instanceof Error ? error.message : 'Unknown error',
      },
    };
  }
}

// Singleton instance
export const zenotiClient = new ZenotiClient();

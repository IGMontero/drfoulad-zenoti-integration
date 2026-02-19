/**
 * Zenoti API Configuration
 */
export interface ZenotiConfig {
  baseUrl: string;
  apiKey: string;
  applicationId: string;
  secretCode: string;
  defaultCenterId?: string;
}

export const zenotiConfig: ZenotiConfig = {
  baseUrl: process.env.ZENOTI_API_BASE_URL || 'https://api.zenoti.com/v1',
  apiKey: process.env.ZENOTI_API_KEY || '',
  applicationId: process.env.ZENOTI_APPLICATION_ID || '',
  secretCode: process.env.ZENOTI_SECRET_CODE || '',
  defaultCenterId: process.env.ZENOTI_DEFAULT_CENTER_ID || undefined,
};

export const validateConfig = (): void => {
  if (!zenotiConfig.apiKey) {
    throw new Error('ZENOTI_API_KEY is required');
  }
  if (!zenotiConfig.applicationId) {
    throw new Error('ZENOTI_APPLICATION_ID is required');
  }
  if (!zenotiConfig.secretCode) {
    throw new Error('ZENOTI_SECRET_CODE is required');
  }
};

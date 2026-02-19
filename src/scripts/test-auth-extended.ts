/**
 * Script extendido para probar autenticación con Zenoti
 * Prueba múltiples URLs y formatos de headers
 *
 * SEGURO: Solo hace requests GET
 */
import 'dotenv/config';
import axios from 'axios';

const API_KEY = process.env.ZENOTI_API_KEY || '';
const APP_ID = process.env.ZENOTI_APPLICATION_ID || '';
const SECRET = process.env.ZENOTI_SECRET_CODE || '';

// Account name based on website
const ACCOUNT_NAME = 'fouladmd';

// Different possible base URLs including account-specific
const BASE_URLS = [
  `https://api.zenoti.com/v1`,
  `https://${ACCOUNT_NAME}.zenoti.com/api/v1`,
  `https://apiamrs02.zenoti.com/v1`,
  `https://api.zenoti.com/${ACCOUNT_NAME}/v1`,
];

type HeaderConfig = {
  name: string;
  headers: Record<string, string>;
};
// Different header combinations to try
const HEADER_CONFIGS: HeaderConfig[] = [
  {
    name: 'API Key only',
    headers: {
      'Authorization': `apikey ${API_KEY}`,
    },
  },
  {
    name: 'API Key + App headers',
    headers: {
      'Authorization': `apikey ${API_KEY}`,
      'application_id': APP_ID,
      'application_secret': SECRET,
    },
  },
  {
    name: 'X-Api-Key header',
    headers: {
      'X-Api-Key': API_KEY,
    },
  },
  {
    name: 'x-api-key lowercase',
    headers: {
      'x-api-key': API_KEY,
    },
  },
  {
    name: 'Custom Zenoti headers',
    headers: {
      'Authorization': `apikey ${API_KEY}`,
      'X-Zenoti-AppId': APP_ID,
      'X-Zenoti-AppSecret': SECRET,
    },
  },
];

async function testEndpoint(baseUrl: string, config: HeaderConfig) {
  try {
    const response = await axios.get(`${baseUrl}/centers`, {
      headers: {
        'Content-Type': 'application/json',
        ...config.headers,
      },
      timeout: 10000,
      validateStatus: () => true,
    });

    return {
      status: response.status,
      success: response.status >= 200 && response.status < 300,
      data: response.data,
    };
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      return {
        status: 0,
        success: false,
        data: { error: error.code, message: error.message },
      };
    }

    return {
      status: 0,
      success: false,
      data: { error: String(error) },
    };
  }
}

async function main() {
  console.log('========================================');
  console.log('  Extended Zenoti Auth Testing');
  console.log('========================================\n');

  console.log('Testing with account: ' + ACCOUNT_NAME);
  console.log('API Key: ' + API_KEY.substring(0, 12) + '...');
  console.log('App ID:  ' + APP_ID);
  console.log('Secret:  ' + SECRET.substring(0, 12) + '...');
  console.log('');

  const results: Array<{ url: string; config: string; status: number; success: boolean }> = [];

  for (const baseUrl of BASE_URLS) {
    console.log(`\n─── ${baseUrl} ───`);

    for (const config of HEADER_CONFIGS) {
      const result = await testEndpoint(baseUrl, config);
      results.push({ url: baseUrl, config: config.name, status: result.status, success: result.success });

      const icon = result.success ? '✓' : result.status === 0 ? '?' : '✗';
      console.log(`  ${icon} ${config.name}: ${result.status || 'ERROR'}`);

      if (result.success) {
        console.log('\n========================================');
        console.log('  SUCCESS! WORKING CONFIGURATION!');
        console.log('========================================');
        console.log(`  URL: ${baseUrl}`);
        console.log(`  Headers: ${config.name}`);
        console.log(`  Response preview: ${JSON.stringify(result.data).substring(0, 200)}`);
        process.exit(0);
      }

      // Show error message for non-404/401 errors
      if (result.status !== 401 && result.status !== 404 && result.status !== 0) {
        console.log(`    Message: ${JSON.stringify(result.data).substring(0, 100)}`);
      }
    }
  }

  // Summary
  console.log('\n\n========================================');
  console.log('  SUMMARY - All attempts failed');
  console.log('========================================\n');

  // Show any non-401 results as they might be interesting
  const interesting = results.filter(r => r.status !== 401 && r.status !== 0);
  if (interesting.length > 0) {
    console.log('Interesting responses (not 401):');
    interesting.forEach(r => console.log(`  ${r.status}: ${r.url} (${r.config})`));
  }

  console.log('\nThe API Key might need to be activated or configured');
  console.log('in the Zenoti Admin portal with proper permissions.');
  console.log('\nAsk the employee who provided the keys to verify:');
  console.log('  1. The API Key is active (not expired)');
  console.log('  2. APIKEY Groups permissions are set correctly');
  console.log('  3. The correct API base URL for this organization');
}

main();

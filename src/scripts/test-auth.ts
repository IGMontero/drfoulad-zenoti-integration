/**
 * Script para probar diferentes métodos de autenticación con Zenoti
 *
 * SEGURO: Solo hace requests GET para probar autenticación
 */
import 'dotenv/config';
import axios from 'axios';

const API_KEY = process.env.ZENOTI_API_KEY || '';
const APP_ID = process.env.ZENOTI_APPLICATION_ID || '';
const SECRET = process.env.ZENOTI_SECRET_CODE || '';

// Different possible base URLs
const BASE_URLS = [
  'https://api.zenoti.com/v1',
  'https://apiamrs02.zenoti.com/v1',  // Americas regional
  'https://apiapac.zenoti.com/v1',     // APAC regional (possible)
  'https://apiemea.zenoti.com/v1',     // EMEA regional (possible)
];

// Different auth header formats to try
const AUTH_FORMATS = [
  { name: 'apikey lowercase', value: `apikey ${API_KEY}` },
  { name: 'Apikey capitalized', value: `Apikey ${API_KEY}` },
  { name: 'APIKEY uppercase', value: `APIKEY ${API_KEY}` },
  { name: 'Bearer', value: `Bearer ${API_KEY}` },
  { name: 'Basic', value: `Basic ${Buffer.from(`${APP_ID}:${SECRET}`).toString('base64')}` },
];

async function testAuth(baseUrl: string, authFormat: { name: string; value: string }) {
  try {
    const response = await axios.get(`${baseUrl}/centers`, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authFormat.value,
        'application_id': APP_ID,
        'application_secret': SECRET,
      },
      timeout: 10000,
    });
    return { success: true, status: response.status, data: response.data };
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      return {
        success: false,
        status: error.response?.status || 0,
        message: error.response?.data?.Message || error.message,
      };
    }
    return { success: false, status: 0, message: String(error) };
  }
}

async function main() {
  console.log('========================================');
  console.log('  Testing Zenoti Auth Configurations');
  console.log('========================================\n');

  console.log('Credentials loaded:');
  console.log(`  API Key: ${API_KEY.substring(0, 8)}...`);
  console.log(`  App ID:  ${APP_ID}`);
  console.log(`  Secret:  ${SECRET.substring(0, 8)}...`);
  console.log('');

  for (const baseUrl of BASE_URLS) {
    console.log(`\n─── Testing ${baseUrl} ───\n`);

    for (const authFormat of AUTH_FORMATS) {
      const result = await testAuth(baseUrl, authFormat);
      const status = result.success ? '✓' : '✗';
      const statusCode = result.status;

      console.log(`  ${status} ${authFormat.name}: ${statusCode}`);

      if (result.success) {
        console.log('    SUCCESS! This configuration works!');
        console.log('    Response:', JSON.stringify(result.data).substring(0, 100) + '...');
        console.log('\n========================================');
        console.log('  WORKING CONFIGURATION FOUND!');
        console.log('========================================');
        console.log(`\n  Base URL: ${baseUrl}`);
        console.log(`  Auth Header: ${authFormat.name}`);
        console.log(`  Full value: ${authFormat.value.substring(0, 30)}...`);
        process.exit(0);
      } else if (statusCode !== 401) {
        // Any status other than 401 is interesting
        console.log(`    Response: ${result.message}`);
      }
    }
  }

  console.log('\n========================================');
  console.log('  No working configuration found');
  console.log('========================================');
  console.log('\nPossible issues:');
  console.log('  1. API Key may not be active or has expired');
  console.log('  2. API Key may not have the required permissions (APIKEY Groups)');
  console.log('  3. The organization may use a different regional URL');
  console.log('\nRecommendation:');
  console.log('  1. Log into Zenoti Admin portal');
  console.log('  2. Go to Admin > Setup > Apps');
  console.log('  3. Verify the API key is active and has correct permissions');
  console.log('  4. Check if there is a specific API URL for your organization');
}

main();

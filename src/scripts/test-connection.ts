/**
 * Script para probar la conexión con Zenoti API
 *
 * Ejecutar: npm run test:connection
 *
 * SEGURO: Este script SOLO lee datos, NO modifica nada.
 */
import 'dotenv/config';
import { zenotiClient } from '../clients/zenoti.client.js';
import { validateConfig, zenotiConfig } from '../config/zenoti.config.js';

async function main() {
  console.log('========================================');
  console.log('  Testing Zenoti API Connection');
  console.log('  (READ-ONLY - Safe for production)');
  console.log('========================================\n');

  try {
    // 1. Validate configuration
    console.log('1. Validating configuration...');
    validateConfig();
    console.log('   ✓ Configuration is valid\n');

    console.log('   API Base URL:', zenotiConfig.baseUrl);
    console.log('   API Key:', zenotiConfig.apiKey.substring(0, 8) + '...');
    console.log('   App ID:', zenotiConfig.applicationId);
    console.log('');

    // 2. Test connection
    console.log('2. Testing API connection...');
    const isConnected = await zenotiClient.testConnection();

    if (isConnected) {
      console.log('   ✓ SUCCESS: Connected to Zenoti API!\n');
    } else {
      console.log('   ✗ FAILED: Could not connect to Zenoti API.\n');
      process.exit(1);
    }

    // 3. List centers as additional test
    console.log('3. Fetching centers list...');
    const centersResult = await zenotiClient.listCenters();

    if (centersResult.success && centersResult.data) {
      console.log(`   ✓ Found ${centersResult.data.length} center(s)\n`);

      if (centersResult.data.length > 0) {
        console.log('   Centers:');
        centersResult.data.forEach((center, index) => {
          console.log(`   ${index + 1}. ${center.name || 'Unnamed'}`);
          console.log(`      ID: ${center.id}`);
          console.log(`      Code: ${center.code || 'N/A'}`);
          console.log('');
        });
      }
    } else {
      console.log('   ✗ Could not fetch centers:', centersResult.error?.message);
    }

    console.log('========================================');
    console.log('  Connection test completed!');
    console.log('========================================');
    console.log('\nNext step: Run "npm run test:centers" for detailed center info');

  } catch (error) {
    console.error('\n✗ Error:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

main();

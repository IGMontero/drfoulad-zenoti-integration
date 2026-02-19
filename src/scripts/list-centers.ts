/**
 * Script para listar todos los centers de Zenoti
 *
 * Ejecutar: npm run test:centers
 *
 * SEGURO: Este script SOLO lee datos, NO modifica nada.
 *
 * IMPORTANTE: Guardar el CENTER_ID que necesites usar y agregarlo
 * a tu archivo .env como ZENOTI_DEFAULT_CENTER_ID
 */
import 'dotenv/config';
import { zenotiClient } from '../clients/zenoti.client.js';

async function main() {
  console.log('========================================');
  console.log('  Listing Zenoti Centers');
  console.log('  (READ-ONLY - Safe for production)');
  console.log('========================================\n');

  const result = await zenotiClient.listCenters();

  if (!result.success) {
    console.error('✗ Error fetching centers:', result.error?.message);
    console.error('  Details:', result.error?.details);
    process.exit(1);
  }

  const centers = result.data || [];

  console.log(`Total centers found: ${centers.length}\n`);

  if (centers.length === 0) {
    console.log('No centers found. This might indicate:');
    console.log('  - The API key might not have permission to list centers');
    console.log('  - The organization might not have any centers configured');
    process.exit(0);
  }

  console.log('─'.repeat(60));

  centers.forEach((center, index) => {
    console.log(`\nCenter #${index + 1}`);
    console.log(`  Name:         ${center.name || 'N/A'}`);
    console.log(`  Display Name: ${center.display_name || 'N/A'}`);
    console.log(`  ID:           ${center.id}`);
    console.log(`  Code:         ${center.code || 'N/A'}`);
    console.log(`  Active:       ${center.is_active !== undefined ? center.is_active : 'N/A'}`);

    if (center.address_info) {
      const addr = center.address_info;
      console.log(`  Address:      ${addr.address_1 || 'N/A'}`);
      if (addr.address_2) console.log(`                ${addr.address_2}`);
      console.log(`  City:         ${addr.city || 'N/A'}`);
      console.log(`  Zip:          ${addr.zip_code || 'N/A'}`);
    }

    if (center.contact_info) {
      console.log(`  Phone:        ${center.contact_info.phone || 'N/A'}`);
      console.log(`  Email:        ${center.contact_info.email || 'N/A'}`);
    }
  });

  console.log('\n' + '─'.repeat(60));
  console.log('\n========================================');
  console.log('  NEXT STEP:');
  console.log('========================================');
  console.log('\n1. Copy the CENTER ID you want to use');
  console.log('2. Add it to your .env file:');
  console.log('   ZENOTI_DEFAULT_CENTER_ID=<paste-center-id-here>');
  console.log('\n3. Then run: npm run test:guest -- --email=test@example.com');
  console.log('   to search for guests in that center');
  console.log('');
}

main();

/**
 * Script para explorar forms de Zenoti
 *
 * Ejecutar:
 *   npm run test:forms -- --guest-id=<guest_id>    # Ver forms de un guest
 *   npm run test:forms -- --form-id=<form_id>      # Ver estructura de un form
 *   npm run test:forms -- --list                   # Intentar listar forms
 *
 * SEGURO: Este script SOLO lee datos, NO modifica nada.
 */
import 'dotenv/config';
import { zenotiClient } from '../clients/zenoti.client.js';

async function main() {
  const args = process.argv.slice(2);
  const guestIdArg = args.find((arg) => arg.startsWith('--guest-id='));
  const formIdArg = args.find((arg) => arg.startsWith('--form-id='));
  const listArg = args.includes('--list');

  console.log('========================================');
  console.log('  Exploring Zenoti Forms');
  console.log('  (READ-ONLY - Safe for production)');
  console.log('========================================\n');

  // Option 1: List available forms
  if (listArg) {
    console.log('Attempting to list available forms...\n');

    const result = await zenotiClient.listForms();

    if (result.success) {
      console.log('Forms response:');
      console.log(JSON.stringify(result.data, null, 2));
    } else {
      console.log('Could not list forms:', result.error?.message);
      console.log('\nNote: The /forms endpoint might require specific permissions');
      console.log('or might not be available. Try exploring guest forms instead:');
      console.log('  npm run test:forms -- --guest-id=<guest_id>');
    }
    return;
  }

  // Option 2: Explore forms of a specific guest
  if (guestIdArg) {
    const guestId = guestIdArg.split('=')[1];
    console.log(`Fetching forms for guest: ${guestId}\n`);

    const result = await zenotiClient.getGuestForms(guestId);

    if (!result.success) {
      console.error('✗ Error fetching guest forms:', result.error?.message);
      console.error('  Details:', result.error?.details);
      process.exit(1);
    }

    console.log('─'.repeat(50));
    console.log('\nGuest Forms Response:');
    console.log(JSON.stringify(result.data, null, 2));

    // Try to parse the data field if it's a JSON string
    if (result.data?.data) {
      try {
        const parsedData = JSON.parse(result.data.data as string);
        console.log('\n─'.repeat(50));
        console.log('\nParsed Form Data:');
        console.log(JSON.stringify(parsedData, null, 2));
      } catch {
        // Data is not JSON, that's fine
      }
    }

    // Extract form_id if present
    if (result.data?.form_id) {
      console.log('\n─'.repeat(50));
      console.log('\nForm ID found:', result.data.form_id);
      console.log('\nTo explore this form\'s structure:');
      console.log(`  npm run test:forms -- --form-id=${result.data.form_id}`);
    }

    return;
  }

  // Option 3: Get structure of a specific form
  if (formIdArg) {
    const formId = formIdArg.split('=')[1];
    console.log(`Fetching form structure for: ${formId}\n`);

    const result = await zenotiClient.getFormFields(formId);

    if (!result.success) {
      console.error('✗ Error fetching form structure:', result.error?.message);
      console.error('  Details:', result.error?.details);
      console.log('\nNote: This endpoint might require specific permissions.');
      process.exit(1);
    }

    console.log('─'.repeat(50));
    console.log('\nForm Structure:');
    console.log(JSON.stringify(result.data, null, 2));

    return;
  }

  // No arguments provided - show usage
  console.log('Usage:');
  console.log('');
  console.log('  1. Explore forms of a guest:');
  console.log('     npm run test:forms -- --guest-id=<guest_id>');
  console.log('');
  console.log('  2. Get structure of a specific form:');
  console.log('     npm run test:forms -- --form-id=<form_id>');
  console.log('');
  console.log('  3. List available forms (may require permissions):');
  console.log('     npm run test:forms -- --list');
  console.log('');
  console.log('Example workflow:');
  console.log('  1. First, find a guest: npm run test:guest -- --email=test@example.com');
  console.log('  2. Then explore their forms: npm run test:forms -- --guest-id=<id>');
  console.log('');
}

main();

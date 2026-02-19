/**
 * Script para buscar guests por email
 *
 * Ejecutar: npm run test:guest -- --email=test@example.com
 *
 * SEGURO: Este script SOLO lee datos, NO modifica nada.
 */
import 'dotenv/config';
import { zenotiClient } from '../clients/zenoti.client.js';
import { zenotiConfig } from '../config/zenoti.config.js';

async function main() {
  const args = process.argv.slice(2);
  const emailArg = args.find((arg) => arg.startsWith('--email='));
  const centerIdArg = args.find((arg) => arg.startsWith('--center-id='));
  const listArg = args.includes('--list');

  console.log('========================================');
  console.log('  Searching Zenoti Guests');
  console.log('  (READ-ONLY - Safe for production)');
  console.log('========================================\n');

  // If --list flag, list some guests from the center
  if (listArg) {
    const centerId = centerIdArg?.split('=')[1] || zenotiConfig.defaultCenterId;

    if (!centerId) {
      console.log('Usage for listing guests:');
      console.log('  npm run test:guest -- --list --center-id=<center_id>');
      console.log('\nOr set ZENOTI_DEFAULT_CENTER_ID in your .env file');
      process.exit(1);
    }

    console.log(`Listing guests from center: ${centerId}\n`);

    const result = await zenotiClient.searchGuests({
      center_id: centerId,
      size: 10,
    });

    if (!result.success) {
      console.error('✗ Error listing guests:', result.error?.message);
      process.exit(1);
    }

    const guests = result.data || [];
    console.log(`Found ${guests.length} guest(s):\n`);

    guests.forEach((guest, index) => {
      console.log(`Guest #${index + 1}`);
      console.log(`  ID:    ${guest.id}`);
      console.log(`  Name:  ${guest.personal_info.first_name} ${guest.personal_info.last_name}`);
      console.log(`  Email: ${guest.personal_info.email}`);
      console.log('');
    });

    return;
  }

  // Search by email
  if (!emailArg) {
    console.log('Usage:');
    console.log('  npm run test:guest -- --email=test@example.com');
    console.log('  npm run test:guest -- --email=test@example.com --center-id=<id>');
    console.log('  npm run test:guest -- --list --center-id=<id>');
    console.log('\nOptional: Set ZENOTI_DEFAULT_CENTER_ID in .env for default center');
    process.exit(1);
  }

  const email = emailArg.split('=')[1];
  const centerId = centerIdArg?.split('=')[1] || zenotiConfig.defaultCenterId;

  console.log(`Email:     ${email}`);
  console.log(`Center ID: ${centerId || 'Not specified (org-wide search)'}\n`);

  const result = await zenotiClient.searchGuests({
    email,
    center_id: centerId,
  });

  if (!result.success) {
    console.error('✗ Error searching guests:', result.error?.message);
    console.error('  Details:', result.error?.details);
    process.exit(1);
  }

  const guests = result.data || [];

  if (guests.length === 0) {
    console.log('─'.repeat(50));
    console.log('\n✓ No guests found with that email.');
    console.log('\nThis means:');
    console.log('  - A new guest would need to be CREATED for this email');
    console.log('  - (We will NOT create guests in read-only mode)');
    console.log('');
  } else {
    console.log('─'.repeat(50));
    console.log(`\n✓ Found ${guests.length} guest(s):\n`);

    guests.forEach((guest, index) => {
      console.log(`Guest #${index + 1}`);
      console.log(`  ID:        ${guest.id}`);
      console.log(`  Code:      ${guest.code || 'N/A'}`);
      console.log(`  Name:      ${guest.personal_info.first_name} ${guest.personal_info.last_name}`);
      console.log(`  Email:     ${guest.personal_info.email}`);
      console.log(`  Center:    ${guest.center_id}`);

      if (guest.personal_info.mobile_phone) {
        const phone = guest.personal_info.mobile_phone;
        console.log(`  Phone:     +${phone.country_code} ${phone.number}`);
      }

      if (guest.address_info) {
        const addr = guest.address_info;
        if (addr.city) console.log(`  City:      ${addr.city}`);
      }

      console.log('');
    });

    console.log('This guest already EXISTS in Zenoti.');
    console.log('When processing forms, we would REUSE this guest ID.');
    console.log('');

    // Print the first guest ID for easy copy
    console.log('─'.repeat(50));
    console.log('\nGuest ID to use: ' + guests[0].id);
    console.log('\nNext step: Explore this guest\'s forms:');
    console.log(`  npm run test:forms -- --guest-id=${guests[0].id}`);
  }
}

main();

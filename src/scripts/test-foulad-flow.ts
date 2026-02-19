/**
 * Test script for Dr. Foulad consultation form flow
 *
 * This script tests the complete WordPress → Zenoti flow in DRY_RUN mode.
 * It validates:
 * 1. Form data mapping
 * 2. Guest search (real API call)
 * 3. Guest creation (simulated in DRY_RUN)
 * 4. Opportunity creation (simulated in DRY_RUN)
 * 5. Note addition (simulated in DRY_RUN)
 *
 * Usage:
 *   npm run test:foulad
 *   npm run test:foulad -- --email=existing@patient.com  # Test with existing guest
 */

import 'dotenv/config';
import { fouladWebhookService } from '../services/foulad-webhook.service.js';
import { FouladConsultationForm } from '../types/wordpress-form.types.js';
import { logger } from '../utils/logger.js';

// Sample form data that mimics what WordPress CF7 would send
const sampleFormData: FouladConsultationForm = {
  'first-name': 'Test',
  'last-name': 'Patient',
  'dob': '05/15/1985',
  'sex': 'Female',
  'phone': '555123456',  // 9 digits as required by Zenoti
  'email': 'test.patient2@example.com',
  'address': '123 Beverly Hills Dr',
  'city': 'Beverly Hills',
  'state': 'California',
  'zip': '90210',
  'country': 'United States',
  'contact-method': 'Email',
  'contact-time': 'Morning',
  'referral': 'Google Search',
  'procedures': [
    'Extended Deep Plane Facelift and Deep Neck Lift',
    'Upper Eyelid Lift (Upper Blepharoplasty)',
    'Lip Lift',
  ],
  'other-procedure': '',
  'height': '5\'6"',
  'weight': '135 lbs',
  'weight-loss': 'No',
  'goal-weight': '',
  'weight-loss-medications': 'None',
  'medical-conditions': 'None',
  'medications': 'Vitamin D, Multivitamin',
  'allergies': 'Penicillin',
  'smoking': 'No',
  'tobacco-history': 'No',
  'surgery-timeline': 'Within 6 months',
  'past-surgeries': 'Appendectomy (2010)',
  'complications': 'None',
  'satisfaction': 'N/A - First consultation',
  'previous-treatments': ['Botox or other neuromodulators', 'Hyaluronic Acid Fillers'],
  'recent-treatments': 'No',
  'consent': 'I agree',
};

async function main() {
  console.log('\n========================================');
  console.log('  Dr. Foulad Consultation Form Test');
  console.log('========================================\n');

  // Check command line arguments
  const args = process.argv.slice(2);
  const emailArg = args.find(arg => arg.startsWith('--email='));

  if (emailArg) {
    const email = emailArg.split('=')[1];
    sampleFormData.email = email;
    console.log(`Using custom email: ${email}\n`);
  }

  // Check DRY_RUN status
  const isDryRun = fouladWebhookService.isDryRunEnabled();
  console.log(`DRY_RUN mode: ${isDryRun ? 'ENABLED (safe mode)' : 'DISABLED (will write to Zenoti!)'}`);
  console.log('');

  if (!isDryRun) {
    console.log('WARNING: DRY_RUN is disabled! This will create real data in Zenoti.');
    console.log('Press Ctrl+C to cancel, or wait 5 seconds to continue...\n');
    await new Promise(resolve => setTimeout(resolve, 5000));
  }

  // Step 1: Test validation only
  console.log('Step 1: Validating form data mapping...\n');

  const validationResult = await fouladWebhookService.validateAndMapFormData(sampleFormData);

  if (!validationResult.success) {
    console.error('Validation failed:', validationResult.error);
    process.exit(1);
  }

  console.log('Mapped Guest Data:');
  console.log(JSON.stringify(validationResult.mapped_data?.guest, null, 2));
  console.log('');

  console.log('Mapped Opportunity Data:');
  console.log(JSON.stringify(validationResult.mapped_data?.opportunity, null, 2));
  console.log('');

  console.log('Procedures of Interest:');
  validationResult.mapped_data?.proceduresOfInterest.forEach(p => console.log(`  - ${p}`));
  console.log('');

  console.log('Medical History Preview (first 500 chars):');
  console.log(validationResult.mapped_data?.medicalHistory.substring(0, 500) + '...');
  console.log('');

  // Step 2: Test full flow
  console.log('Step 2: Running full flow...\n');

  const result = await fouladWebhookService.processConsultationForm(sampleFormData);

  console.log('========================================');
  console.log('  Result:');
  console.log('========================================');
  console.log(`Success: ${result.success}`);
  console.log(`DRY_RUN: ${result.dry_run}`);

  if (result.guest) {
    console.log(`\nGuest:`);
    console.log(`  ID: ${result.guest.id}`);
    console.log(`  Is New: ${result.guest.is_new}`);
    console.log(`  Email: ${result.guest.email}`);
  }

  if (result.opportunity) {
    console.log(`\nOpportunity:`);
    console.log(`  ID: ${result.opportunity.id}`);
    console.log(`  Title: ${result.opportunity.title}`);
  }

  if (result.note_added !== undefined) {
    console.log(`\nMedical History Note Added: ${result.note_added}`);
  }

  if (result.errors && result.errors.length > 0) {
    console.log(`\nWarnings/Non-fatal Errors:`);
    result.errors.forEach(e => console.log(`  - ${e}`));
  }

  if (result.error) {
    console.log(`\nError: ${result.error}`);
  }

  console.log('\n========================================');
  console.log('  Test Complete');
  console.log('========================================\n');

  process.exit(result.success ? 0 : 1);
}

main().catch(error => {
  logger.error('Test failed:', error);
  process.exit(1);
});

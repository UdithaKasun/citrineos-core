#!/usr/bin/env node

/**
 * Simple utility to generate password hashes for CITRINEOS_CHARGEPOINT_PASSWORD_HASH
 *
 * Usage: node scripts/generate-password-hash.js <password>
 * Example: node scripts/generate-password-hash.js mySecurePassword123
 */

const crypto = require('crypto');

const iterations = 1000;
const keyLen = 64;
const digest = 'sha512';

function generatePasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, iterations, keyLen, digest).toString('hex');
  return `PBKDF2:${iterations}:${keyLen}:${digest}:${salt}:${hash}`;
}

// Get password from command line arguments
const password = process.argv[2];

if (!password) {
  console.error('Error: Password argument is required');
  console.log('Usage: node scripts/generate-password-hash.js <password>');
  console.log('Example: node scripts/generate-password-hash.js mySecurePassword123');
  process.exit(1);
}

const hash = generatePasswordHash(password);

console.log('\n=================================================');
console.log('Generated Password Hash:');
console.log('=================================================');
console.log(hash);
console.log('=================================================');
console.log('\nSet this as your CITRINEOS_CHARGEPOINT_PASSWORD_HASH environment variable:');
console.log(`export CITRINEOS_CHARGEPOINT_PASSWORD_HASH="${hash}"`);
console.log('\nOr in your .env file:');
console.log(`CITRINEOS_CHARGEPOINT_PASSWORD_HASH=${hash}`);
console.log('=================================================\n');

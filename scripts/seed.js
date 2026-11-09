const pool = require('../src/models/db');
const cipherServices = require('../src/services/ciphers');

// Catalogue metadata; availability follows the implemented cipher services.
const algorithms = [
  ['Atbash', 'Substitution', false],
  ['Caesar', 'Substitution', true],
  ['Affine', 'Substitution', true],
  ['Vigenere', 'Polyalphabetic substitution', true],
  ['Beaufort', 'Polyalphabetic substitution', true],
  ['Autokey', 'Polyalphabetic substitution', true],
  ['Playfair', 'Polyalphabetic substitution', true],
  ['Four-Square', 'Polyalphabetic substitution', true],
  ['Hill', 'Polyalphabetic substitution', true],
  ['Baconian', 'Symbol-based substitution', false],
  ['Pigpen', 'Symbol-based substitution', false],
  ['Monome-Dinome', 'Symbol-based substitution', true],
  ['Rail Fence', 'Transposition', true],
  ['Columnar Transposition', 'Transposition', true],
  ['General Transposition', 'Transposition', true],
  ['XOR Cipher', 'Mathematical / Bitwise', true],
  ['Morse Code', 'Encoding', false],
  ['Zodiac 340', 'Historical challenge', false],
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const [displayName, category, requiresKey] of algorithms) {
      await client.query(
        `INSERT INTO cipher_algorithms (display_name, category, requires_key, is_available)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (display_name) DO UPDATE SET
           category = EXCLUDED.category,
           requires_key = EXCLUDED.requires_key,
           is_available = EXCLUDED.is_available`,
        [displayName, category, requiresKey, Object.hasOwn(cipherServices, displayName)],
      );
    }
    await client.query('COMMIT');
    console.log(
      `Seeded ${algorithms.length} cipher definitions; enabled: ${Object.keys(cipherServices).join(', ')}.`,
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

seed()
  .catch((error) => {
    console.error('Database seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

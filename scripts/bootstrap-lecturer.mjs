/**
 * Provision akun dosen awal DFA-NIM.
 *
 * Skrip ini TIDAK menyimpan password ke repository. Password hanya dikirim
 * ke Data Table `lecturer_accounts` dalam bentuk hash scrypt + salt.
 *
 * Pemakaian:
 *   N8N_MCP_TOKEN=... node scripts/bootstrap-lecturer.mjs --username dosen --generate
 *   N8N_MCP_TOKEN=... node scripts/bootstrap-lecturer.mjs --username dosen --password "..."
 *
 * Opsi:
 *   --username <name>        wajib, username dosen
 *   --display-name <name>    opsional, default "Dosen"
 *   --generate               buat password acak, tulis ke .secrets/lecturer-initial.txt
 *   --password <value>       pakai password yang diberikan (tidak dicetak)
 *   --skip-login-check       lewati verifikasi login lewat webhook
 */

import { randomBytes, scryptSync } from 'node:crypto';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import {
  createClient,
  DATA_TABLES,
  parseArgs,
  PROJECT_ID,
  WEBHOOK_BASE_URL,
} from './n8n-mcp.mjs';

const SCRYPT_OPTIONS = { N: 16384, r: 8, p: 1 };
const KEY_BYTES = 64;
const SALT_BYTES = 16;
const MIN_PASSWORD_LENGTH = 8;
const SECRET_FILE = resolve(process.cwd(), '.secrets', 'lecturer-initial.txt');

class CliError extends Error {}

function fail(message) {
  throw new CliError(message);
}

function generatePassword() {
  return `Dfa-${randomBytes(18).toString('base64url')}`;
}

function hashPassword(password) {
  const salt = randomBytes(SALT_BYTES);
  const derived = scryptSync(password, salt, KEY_BYTES, SCRYPT_OPTIONS);
  return { hash: derived.toString('hex'), salt: salt.toString('hex') };
}

function writeSecretFile({ username, password, displayName }) {
  mkdirSync(dirname(SECRET_FILE), { recursive: true });
  const lines = [
    'DFA-NIM - akun dosen awal',
    `dibuat: ${new Date().toISOString()}`,
    `username: ${username}`,
    `password: ${password}`,
    `display_name: ${displayName}`,
    '',
    'Ganti password setelah login pertama lewat PATCH /api/lecturer/settings/password.',
    'File ini gitignored. Jangan commit atau bagikan.',
  ];
  writeFileSync(SECRET_FILE, `${lines.join('\n')}\n`, { encoding: 'utf8', mode: 0o600 });
  try {
    chmodSync(SECRET_FILE, 0o600);
  } catch {
    // Windows tidak selalu mendukung chmod; abaikan.
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const username = typeof args.username === 'string' ? args.username.trim() : '';
  const displayName =
    typeof args.displayName === 'string' && args.displayName.trim() !== ''
      ? args.displayName.trim()
      : 'Dosen';
  const generated = args.generate === true;
  const providedPassword = typeof args.password === 'string' ? args.password : '';

  if (!username) {
    fail('--username wajib diisi.');
  }
  if (generated && providedPassword) {
    fail('pilih salah satu: --generate atau --password.');
  }
  if (!generated && !providedPassword) {
    fail('isi --password atau pakai --generate.');
  }

  const password = generated ? generatePassword() : providedPassword;
  if (password.length < MIN_PASSWORD_LENGTH) {
    fail(`password minimal ${MIN_PASSWORD_LENGTH} karakter.`);
  }

  const client = createClient();

  const existing = await client.call('get_data_table_rows', {
    dataTableId: DATA_TABLES.lecturer_accounts,
    projectId: PROJECT_ID,
    filter: {
      type: 'and',
      filters: [{ columnName: 'username', condition: 'eq', value: username }],
    },
    limit: 1,
  });
  if ((existing.count ?? 0) > 0) {
    fail(`username "${username}" sudah ada. Hapus dulu lewat n8n jika ingin membuat ulang.`);
  }

  const { hash, salt } = hashPassword(password);
  await client.call('add_data_table_rows', {
    dataTableId: DATA_TABLES.lecturer_accounts,
    projectId: PROJECT_ID,
    rows: [
      {
        username,
        password_hash: hash,
        password_salt: salt,
        display_name: displayName,
        active_token_hash: '',
        token_expires_at: null,
      },
    ],
  });

  const stored = await client.call('get_data_table_rows', {
    dataTableId: DATA_TABLES.lecturer_accounts,
    projectId: PROJECT_ID,
    filter: {
      type: 'and',
      filters: [{ columnName: 'username', condition: 'eq', value: username }],
    },
    limit: 5,
  });
  const rows = stored.rows ?? [];
  const row = rows[0] ?? null;
  const hashMatches =
    row && row.password_hash === hash && row.password_salt === salt && rows.length === 1;

  if (!hashMatches) {
    fail('baris akun tersimpan tetapi verifikasi hash/salt tidak cocok.');
  }

  let loginStatus = 'dilewati';
  if (args.skipLoginCheck !== true) {
    const response = await fetch(`${WEBHOOK_BASE_URL}/api/lecturer/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    loginStatus = String(response.status);
    if (response.status === 200) {
      const body = await response.json();
      const token = body?.data?.access_token;
      if (token) {
        await fetch(`${WEBHOOK_BASE_URL}/api/lecturer/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
    }
  }

  if (generated) {
    writeSecretFile({ username, password, displayName });
  }

  console.log('Akun dosen awal dibuat.');
  console.log(`  username    : ${username}`);
  console.log(`  display name: ${displayName}`);
  console.log(`  row id      : ${row.id}`);
  console.log(`  hash        : scrypt N=16384 r=8 p=1, 64 byte, salt 16 byte`);
  console.log(`  login check : ${loginStatus}`);
  if (generated) {
    console.log(`  password    : ditulis ke ${SECRET_FILE} (gitignored, jangan di-commit)`);
  } else {
    console.log('  password    : tidak dicetak');
  }
}

main().catch((error) => {
  console.error(`Gagal: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

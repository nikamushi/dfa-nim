/**
 * Backup Data Tables dan workflow DFA-NIM ke folder lokal.
 *
 * Pemakaian:
 *   N8N_MCP_TOKEN=... node scripts/backup.mjs
 *   N8N_MCP_TOKEN=... node scripts/backup.mjs --out .backup/manual
 *
 * Hasil ada di `.backup/<timestamp>/` (gitignored) berisi:
 *   tables/<nama>.json   seluruh baris Data Table
 *   workflows/<id>.json  definisi workflow
 *   manifest.json        daftar file + sha256 + jumlah baris
 *
 * Folder backup dapat memuat hash password dosen. Jangan commit ke repository.
 */

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { createClient, DATA_TABLES, parseArgs, PROJECT_ID } from './n8n-mcp.mjs';

const PAGE_SIZE = 100;

class CliError extends Error {}

function fail(message) {
  throw new CliError(message);
}

function slug(value) {
  return String(value).replace(/[^a-zA-Z0-9._-]+/g, '-');
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex');
}

async function exportTable(client, name, dataTableId) {
  const rows = [];
  let skip = 0;
  for (;;) {
    const page = await client.call('get_data_table_rows', {
      dataTableId,
      projectId: PROJECT_ID,
      limit: PAGE_SIZE,
      skip,
      sortBy: 'id:asc',
    });
    const batch = page.rows ?? [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    skip += PAGE_SIZE;
  }
  return rows;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outDir = resolve(process.cwd(), typeof args.out === 'string' ? args.out : join('.backup', stamp));
  const client = createClient();

  mkdirSync(join(outDir, 'tables'), { recursive: true });
  mkdirSync(join(outDir, 'workflows'), { recursive: true });

  const files = [];

  for (const [name, id] of Object.entries(DATA_TABLES)) {
    const rows = await exportTable(client, name, id);
    const body = `${JSON.stringify({ table: name, dataTableId: id, exportedAt: stamp, rows }, null, 2)}\n`;
    const file = join('tables', `${slug(name)}.json`);
    writeFileSync(join(outDir, file), body, 'utf8');
    files.push({ file, kind: 'table', id, rows: rows.length, sha256: sha256(body) });
    console.log(`  table ${name.padEnd(20)} ${rows.length} baris`);
  }

  const listing = await client.call('search_workflows', {
    projectId: PROJECT_ID,
    query: 'DFA-NIM',
    limit: 200,
    sortBy: 'name:asc',
  });
  const workflows = (listing.data ?? []).filter((item) => !item.name?.includes('| TMP |'));

  for (const item of workflows) {
    const detail = await client.call('get_workflow_details', { workflowId: item.id });
    const body = `${JSON.stringify(detail.workflow, null, 2)}\n`;
    const file = join('workflows', `${slug(item.name ?? item.id)}-${item.id}.json`);
    writeFileSync(join(outDir, file), body, 'utf8');
    files.push({ file, kind: 'workflow', id: item.id, name: item.name, sha256: sha256(body) });
  }
  console.log(`  workflow ${String(workflows.length).padEnd(17)} ${workflows.length} file`);

  const manifest = {
    instance: process.env.N8N_MCP_URL || 'https://whispersbas.app.n8n.cloud/mcp-server/http',
    projectId: PROJECT_ID,
    exportedAt: new Date().toISOString(),
    dataTables: DATA_TABLES,
    files,
  };
  writeFileSync(join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  console.log(`Backup selesai: ${outDir}`);
  console.log('Isi folder dapat memuat hash password dosen. Jangan commit.');
}

main().catch((error) => {
  console.error(`Gagal: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});

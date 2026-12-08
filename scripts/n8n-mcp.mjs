/**
 * Klien JSON-RPC minimal untuk n8n MCP server.
 *
 * Token TIDAK boleh ditulis di file ini. Isi lewat environment:
 *   N8N_MCP_TOKEN  (wajib)
 *   N8N_MCP_URL    (opsional, default instance DFA-NIM)
 */

const DEFAULT_MCP_URL = 'https://whispersbas.app.n8n.cloud/mcp-server/http';

export function createClient(env = process.env) {
  const url = env.N8N_MCP_URL || DEFAULT_MCP_URL;
  const token = env.N8N_MCP_TOKEN;

  if (!token) {
    throw new Error(
      'N8N_MCP_TOKEN belum diisi. Set token MCP di environment sebelum menjalankan skrip ini.',
    );
  }

  let requestId = 0;

  async function call(name, args = {}) {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: (requestId += 1),
        method: 'tools/call',
        params: { name, arguments: args },
      }),
    });

    const text = await response.text();
    if (!response.ok) {
      throw new Error(`${name} gagal: HTTP ${response.status}`);
    }

    const dataLine = text
      .split('\n')
      .filter((line) => line.startsWith('data: '))
      .pop();
    const payload = JSON.parse(dataLine ? dataLine.slice(6) : text);

    if (payload.error) {
      throw new Error(`${name}: ${JSON.stringify(payload.error)}`);
    }

    const content = payload.result?.content?.[0]?.text;
    if (payload.result?.isError) {
      throw new Error(`${name}: ${content ?? 'unknown MCP error'}`);
    }
    if (content === undefined) {
      return payload.result;
    }

    try {
      return JSON.parse(content);
    } catch {
      return content;
    }
  }

  return { call };
}

export function parseArgs(argv) {
  const result = { _: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith('--')) {
      result._.push(arg);
      continue;
    }
    const [rawKey, inlineValue] = arg.slice(2).split('=');
    const key = rawKey.replace(/-([a-z])/g, (_, char) => char.toUpperCase());
    if (inlineValue !== undefined) {
      result[key] = inlineValue;
    } else if (argv[index + 1] && !argv[index + 1].startsWith('--')) {
      result[key] = argv[index + 1];
      index += 1;
    } else {
      result[key] = true;
    }
  }
  return result;
}

export const PROJECT_ID = process.env.N8N_PROJECT_ID || 'jNvicyVBzHqj3cyt';
export const WEBHOOK_BASE_URL =
  process.env.N8N_WEBHOOK_BASE_URL || 'https://whispersbas.app.n8n.cloud/webhook';

export const DATA_TABLES = {
  validation_history: '9UxTjl614tppzE08',
  anonymous_sessions: 'Mk2YfNEbVr9oluBq',
  lecturer_accounts: 'jfRECaSiPM3k2GX3',
  workflow_monitoring: 'DFpTfdhk2JW5utpg',
};

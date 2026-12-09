# DFA-NIM

Validasi NIM berbasis Deterministic Finite Automata (DFA) dengan React frontend dan n8n Cloud backend.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
npm test         # Playwright: API + E2E Chromium + smoke Edge
npm run test:perf
```

`npm run dev` memakai proxy `/api` ke `N8N_WEBHOOK_BASE_URL` dari `.env` (lihat `.env.example`). Test dosen membaca kredensial dari `TEST_LECTURER_USERNAME`/`TEST_LECTURER_PASSWORD` atau `.secrets/lecturer-initial.txt`; tanpa itu test dosen di-skip. Test memakai n8n Cloud nyata, jadi jalankan seperlunya.

## Operasional

```bash
# provisioning akun dosen awal (password acak -> .secrets/lecturer-initial.txt)
N8N_MCP_TOKEN=... npm run bootstrap:lecturer -- --username dosen --generate

# backup Data Tables + workflow ke .backup/<timestamp>/
N8N_MCP_TOKEN=... npm run backup
```

Keduanya butuh token MCP n8n di environment dan tidak menyimpan kredensial ke repository.

## Stack

React, TypeScript, Vite, Tailwind CSS, React Router, n8n Cloud, n8n Data Tables.

## Dokumentasi

Sumber kebenaran proyek ada di [`docs/`](docs/). Mulai dari [`docs/README.md`](docs/README.md); urutan pekerjaan ada di [`docs/TASK.md`](docs/TASK.md).

## Status

Phase 2 (DFA engine), Phase 3 (backend workflow and persistence), Phase 4 (frontend features), dan Phase 5 (testing and quality assurance) selesai. Hasil pengujian ada di [`docs/testing/test-report.md`](docs/testing/test-report.md) dan analisis performa di [`docs/testing/performance-report.md`](docs/testing/performance-report.md); Phase 6 (documentation and academic report) belum dimulai.

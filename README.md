# DFA-NIM

Validasi NIM berbasis Deterministic Finite Automata (DFA) dengan React frontend dan n8n Cloud backend.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

`npm run dev` memakai proxy `/api` ke `N8N_WEBHOOK_BASE_URL` dari `.env` (lihat `.env.example`).

## Stack

React, TypeScript, Vite, Tailwind CSS, React Router, n8n Cloud, n8n Data Tables.

## Dokumentasi

Sumber kebenaran proyek ada di [`docs/`](docs/). Mulai dari [`docs/README.md`](docs/README.md); urutan pekerjaan ada di [`docs/TASK.md`](docs/TASK.md).

## Status

Phase 2 (DFA engine) selesai. Phase 3 (backend workflow and persistence) belum dimulai.

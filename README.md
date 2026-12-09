# DFA-NIM

Validasi NIM berbasis **Deterministic Finite Automata (DFA)**. Frontend React memanggil backend n8n Cloud; DFA berjalan sepenuhnya di backend dan frontend hanya merender trace.

## Fitur

**Mahasiswa**

- Validasi NIM mentah tanpa trim atau normalisasi.
- Simulator trace manual (`Next`, `Finish`, `Reset`) dan otomatis (`Play`, `Pause`).
- Visualisasi 15 state (`q0`–`q13`, `qE`) dan tabel transisi.
- Dashboard statistik, riwayat dengan filter status/NIM/tanggal, pagination cursor.
- Detail record, hapus satuan dan massal, panduan DFA.

**Dosen**

- Login dengan satu token aktif; login baru membatalkan token lama.
- Dashboard seluruh data, acceptance rate, grafik aktivitas 30 hari.
- Riwayat seluruh sesi dengan filter dan hapus.
- Monitoring workflow (status tercatat, bukan live) dan pengaturan akun.
- Ganti password (sesi aktif diinvalidasi).

## Aturan DFA

| Aturan | Nilai |
|---|---|
| Panjang diterima | tepat 13 digit ASCII |
| Leading zero | diperbolehkan, tidak di-trim |
| Initial state | `q0` |
| Accepting state | `q13` |
| Dead state | `qE` |
| Non-digit | masuk `qE`, `NON_DIGIT_CHARACTER` |
| Karakter ke-14 | `q13` → `qE`, `EXCESS_LENGTH` |
| Kurang dari 13 digit | `INSUFFICIENT_LENGTH` |
| Setelah `qE` | input tidak diproses lagi |

## Stack

React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 8, Context, `fetch`, Playwright, n8n Cloud (workflow + Data Tables). Tanpa Express, SQL DB, Redis, Redux/Zustand, atau auth provider eksternal.

## Arsitektur ringkas

```text
Browser (React)
   │  fetch /api/*
   ▼
Vite dev proxy / Vite host
   │  N8N_WEBHOOK_BASE_URL + /api/*
   ▼
n8n Cloud
   ├─ WF-01 Student API   (sesi, validasi, dashboard, riwayat)
   ├─ WF-02 Lecturer API  (login, dashboard, riwayat, monitoring, settings)
   ├─ WF-03 DFA Engine    (sub-workflow, murni komputasi)
   ├─ WF-04 Shared Auth   (hash token, scrypt password, invalidasi token)
   ├─ WF-05 Error Monitoring
   └─ WF-06 Demo Seed
   ▼
n8n Data Tables: anonymous_sessions, validation_history,
                 lecturer_accounts, workflow_monitoring
```

Kontrak response selalu `{ success, data, error }`; frontend memetakan `error.code` ke pesan Indonesia.

## Halaman

| Rute | Halaman |
|---|---|
| `/` | Landing |
| `/dashboard` | Dashboard mahasiswa |
| `/validator` | Validator + simulator DFA |
| `/riwayat`, `/riwayat/:recordId` | Riwayat dan detail mahasiswa |
| `/panduan` | Panduan DFA |
| `/dosen/login` | Login dosen |
| `/dosen` | Dashboard dosen |
| `/dosen/riwayat`, `/dosen/riwayat/:recordId` | Riwayat dan detail dosen |
| `/dosen/workflow` | Monitoring workflow |
| `/dosen/pengaturan`, `/dosen/password` | Pengaturan dan ganti password |

## Struktur

```text
src/
  app/         router dan provider
  components/  dfa, layout, shared, ui
  contexts/    student-session, lecturer-auth
  features/    dashboard, guide, history, landing, lecturer-auth,
               settings, validation-detail, validator, workflow-monitoring
  hooks/       use-api-resource, use-lecturer-resource
  lib/         format, trace, cn, env
  services/    api, session, student, lecturer
  styles/      Tailwind + token desain
  types/       tipe API
tests/
  api/         kontrak API dan DFA
  e2e/         alur mahasiswa, dosen, siklus sesi
  browser/     smoke Microsoft Edge
  perf/        pengukuran performa
  support/     client API, kredensial, matriks kasus DFA
scripts/       bootstrap-lecturer, backup
docs/          sumber kebenaran proyek
```

## Menjalankan

Prasyarat: Node.js 20.19+ dan instance n8n Cloud dengan workflow WF-01..WF-06 aktif.

```bash
npm install
cp .env.example .env     # isi N8N_WEBHOOK_BASE_URL
npm run dev              # http://localhost:5173
```

`.env` hanya berisi `N8N_WEBHOOK_BASE_URL=https://<instance>.app.n8n.cloud/webhook`. Vite mem-proxy `/api` ke alamat tersebut dan mempertahankan prefix `/api` karena webhook n8n memakai path `api/...`.

## Script

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server Vite |
| `npm run build` | Typecheck (`tsc -b`) + build produksi |
| `npm run preview` | Preview hasil build |
| `npm run lint` | oxlint |
| `npm test` | Playwright: API + E2E Chromium + smoke Edge |
| `npm run test:api` | Hanya test API |
| `npm run test:perf` | Pengukuran performa (10 run × 5 panjang + 5 pengguna) |
| `npm run test:report` | Buka laporan HTML Playwright |
| `npm run backup` | Backup Data Tables + workflow ke `.backup/<timestamp>/` |
| `npm run bootstrap:lecturer` | Provisioning akun dosen awal |

## Pengujian

Status terakhir: **79 test, 79 Pass, 0 Fail** (48 API, 16 E2E Chromium, 4 Edge, 11 siklus sesi/error handling, 6 performa).

- Laporan: [`docs/testing/test-report.md`](docs/testing/test-report.md)
- Performa: [`docs/testing/performance-report.md`](docs/testing/performance-report.md)
- Data mentah: [`docs/testing/evidence/`](docs/testing/evidence/)
- Test memakai n8n Cloud nyata, bukan mock. Setiap validasi mengurangi kuota eksekusi; jalankan seperlunya.
- Test dosen membaca `TEST_LECTURER_USERNAME`/`TEST_LECTURER_PASSWORD`, lalu `.secrets/lecturer-initial.txt`; jika tidak ada, test dosen di-skip.
- Artefak Playwright ditulis ke `tests/.artifacts/` dan `test-results/` (gitignored karena trace dapat memuat token sesi).

## Operasional

```bash
# provisioning akun dosen (password acak -> .secrets/lecturer-initial.txt)
N8N_MCP_TOKEN=... npm run bootstrap:lecturer -- --username dosen --generate

# backup Data Tables + workflow
N8N_MCP_TOKEN=... npm run backup
```

Keduanya membutuhkan token MCP n8n dari environment dan tidak menyimpan kredensial ke repository.

## Keamanan

- Sesi mahasiswa: token di `localStorage`, berlaku 30 hari, auto-renew saat 401.
- Sesi dosen: token di `sessionStorage`, berlaku 1 jam, hanya satu token aktif per akun.
- Backend menyimpan hash token dan hash password (scrypt + salt), tidak pernah token/password mentah.
- Frontend hanya memegang `N8N_WEBHOOK_BASE_URL`; tidak ada kredensial dosen, token backend, atau secret lain di repo maupun variabel `VITE_*`.
- `.env`, `.secrets/`, `.backup/`, `tests/.artifacts/`, dan `test-results/` gitignored.

## Dokumentasi

`docs/` adalah sumber kebenaran. Mulai dari [`docs/README.md`](docs/README.md); urutan pekerjaan di [`docs/TASK.md`](docs/TASK.md).

Dokumen utama: [`PRD.md`](docs/PRD.md), [`Architecture.md`](docs/Architecture.md), [`techical-audit.md`](docs/techical-audit.md), [`ERD.md`](docs/ERD.md), [`DESIGN.md`](docs/DESIGN.md), [`DesignSystem.md`](docs/DesignSystem.md), [`api/`](docs/api/), [`n8n/`](docs/n8n/), [`testing/`](docs/testing/), [`uml/`](docs/uml/).

## Status

Phase 2 (DFA engine), Phase 3 (backend dan persistensi), Phase 4 (frontend), dan Phase 5 (testing dan QA) selesai. Phase 6 (dokumentasi dan laporan akademik) belum dimulai.

Keterbatasan yang diketahui: pengujian browser memakai Chromium 159 (engine Chrome) dan Microsoft Edge; Chrome branded tidak terpasang di mesin uji. Perubahan password hanya diuji pada jalur password lama salah agar kredensial asli tidak termutasi. Kegagalan total n8n tidak disimulasikan.

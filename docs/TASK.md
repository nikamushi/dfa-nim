# Project Task Breakdown
# DFA-NIM

| Informasi | Detail |
|---|---|
| Proyek | DFA-NIM |
| Versi | 1.0 |
| Terakhir diperbarui | 2026-12-10 |
| Status | Phase 0–5 complete (implementation and testing done, 79/79 tests pass); Phase 6 documentation and academic report not started; Phase 7 presentation readiness not started |
| Referensi | `docs/PRD.md` |

## 1. Tujuan

Dokumen ini berisi daftar pekerjaan pengembangan DFA-NIM yang dibagi berdasarkan tahapan, dependensi, dan hasil yang diharapkan.

Task disusun agar implementasi dapat dilakukan secara bertahap, terukur, dan dapat dievaluasi.

## 2. Status Task

Gunakan status berikut:

- `TODO`: Belum dikerjakan.
- `IN_PROGRESS`: Sedang dikerjakan.
- `BLOCKED`: Terhambat.
- `REVIEW`: Menunggu pemeriksaan.
- `DONE`: Selesai.

Seluruh task pada dokumen awal ini dimulai dengan status `TODO`.

---

## 3. Phase 0 — Technical Spike

**Tujuan:** Membuktikan bahwa teknologi utama dapat bekerja sesuai rancangan sebelum implementasi fitur.

### 0.1 Environment Verification

- [x] Memeriksa versi Node.js. — `v24.5.0`
- [x] Memastikan npm tersedia. — `npm 11.18.0`
- [x] Memastikan frontend dapat dijalankan secara lokal. — Vite `8.4.1` + React `19.3.1`; `npm run dev` → HTTP 200 di `http://localhost:5173`; `npm run build` sukses
- [x] Memastikan akun n8n Cloud dapat digunakan. — `GET https://whispersbas.app.n8n.cloud/healthz` → `{"status":"ok"}`
- [x] Memeriksa ketersediaan fitur Data Tables pada akun. — menu Data Tables tersedia; tabel `anonymous_sessions`, `validation_history`, `lecturer_accounts`, `workflow_monitoring` sudah dibuat (skema: `docs/n8n/data-tables.md`)

**Hasil 0.1 (2026-12-04):**

| Item | Bukti |
|---|---|
| Node.js | v24.5.0 |
| npm | 11.18.0 |
| Frontend | Vite 8.4.1 + React 19.3.1 + TypeScript 7.0.2; dev HTTP 200; build sukses |
| n8n Cloud | `/healthz` → `{"status":"ok"}` (instance `whispersbas`) |
| Data Tables | Fitur ada, 4 tabel dibuat; kolom lengkap diverifikasi pada 0.4 |

**Catatan/risiko:**

- Scaffold Vite+TS di root repo adalah bagian awal Phase 1.2; Tailwind, React Router, Context, dan Vite proxy belum dipasang (menunggu Phase 1.2).
- npm registry masih `http://registry.npmjs.org/` (warning TLS dari npm). Install berhasil, tapi sebaiknya diganti `https://`.
- Kolom kustom Data Tables awalnya tampak belum lengkap; 0.4 membuktikan keempat tabel sudah punya kolom sesuai `docs/n8n/data-tables.md`.


### 0.2 Vite Proxy Verification

- [x] Membuat endpoint uji pada n8n Cloud. — workflow `SPIKE-proxy` (`xfA3YDNT8ptyyRgI`), dipublikasikan untuk pengujian lalu diarsipkan pada 0.6
- [x] Mengonfigurasi Vite development proxy. — `/api` → `N8N_WEBHOOK_BASE_URL`, `changeOrigin`, strip `/api`
- [x] Menguji request GET. — `GET /api/spike-echo?probe=1` → 200, `query.probe` utuh
- [x] Menguji request POST dengan JSON. — `POST /api/spike-post` → 200, `body` utuh
- [x] Menguji pengiriman Authorization header. — `Authorization: Bearer spike-token` terekam di webhook
- [x] Memastikan browser tidak mengalami masalah CORS. — 3 request dari `localhost:5173/spike-proxy.html` → HTTP 200, tanpa error console

**Hasil 0.2 (2026-12-04):**

| Aspek | Bukti |
|---|---|
| Rewrite path | `webhookUrl` = `https://whispersbas.app.n8n.cloud/webhook/spike-echo` (prefix `/api` terhapus) |
| GET + query | 200, `query: { probe: "1" }` |
| POST + body | 200, `body: { hello: "proxy", n: 1 }`, `content-type: application/json` |
| Authorization | 200, `headers.authorization: "Bearer spike-token"` |
| Browser/CORS | same-origin `localhost:5173/api/...` → 200, tanpa preflight lintas origin |

**Catatan/risiko:**

- Proxy hanya untuk development (`docs/Architecture.md` §6); production tidak memakainya.
- `spike-proxy.html` dihapus setelah verifikasi; workflow n8n `SPIKE-proxy` dipertahankan sampai pengujian selesai, lalu diarsipkan pada cleanup 0.6.
- MCP instance-level aktif; `SPIKE-proxy` sempat `availableInMCP` saat pengujian, lalu diarsipkan setelah Phase 0.


### 0.3 n8n Crypto Verification

- [x] Menguji ketersediaan modul crypto pada Code node. — `require('crypto')` tersedia; workflow `SPIKE-crypto` (`eepmFP2BqLsHsffg`) eksekusi `#10` sukses
- [x] Menguji pembuatan random salt. — `crypto.randomBytes(16).toString('hex')` → 32 karakter hex (16 byte)
- [x] Menguji fungsi scrypt. — `crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 })` → 128 karakter hex (64 byte), 165 ms
- [x] Menguji verifikasi password. — hash ulang identik (`verifyOk: true`); password salah ditolak (`wrongRejected: true`)
- [x] Memastikan parameter hash dan salt dapat disimpan dan dibaca kembali. — tersimpan di tabel `spike_crypto` (row `id: 1`), dibaca ulang utuh via API

**Hasil 0.3 (2026-12-04):**

| Aspek | Bukti |
|---|---|
| Modul crypto | `require('crypto')` jalan di Code node (mode `runOnceForAllItems`) |
| Salt | `81988b35096eabef8db2d7ed263e7998` (16 byte acak, hex) |
| scrypt | `N=16384, r=8, p=1`, keylen 64 byte → hash hex 128 karakter |
| Verifikasi | hash ulang `===` hash awal; password salah menghasilkan hash berbeda |
| Waktu | 165 ms untuk hash+verify+wrong-check (eksekusi node total 1.972 ms, termasuk cold start) |
| Round-trip | hash & salt sama persis setelah insert → read dari `spike_crypto` |

**Catatan/risiko:**

- `scryptSync` memblokir thread selama ~165 ms pada parameter di atas; masih wajar untuk 1 request, tetapi jangan dinaikkan tanpa mengukur ulang.
- Cold start eksekusi pertama ~1,8 s; request production pertama setelah idle bisa lebih lambat dari pengukuran hangat.
- Tabel `spike_crypto` dihapus pada cleanup Phase 0 (2026-12-05).

### 0.4 Data Tables Verification

- [x] Membuat tabel percobaan. — `spike_dt` (`lb2jBBnsH6ppXsKY`): `seq` number, `label`/`bucket`/`note`/`trace_json` string
- [x] Menguji operasi insert. — 25 baris sekali jalan, `id` 1–25, satu baris per item
- [x] Menguji operasi read. — `returnAll` mengembalikan seluruh baris (12 setelah delete)
- [x] Menguji filtering. — `bucket eq 'A'`, `id gt 10`, `createdAt gt '2026-01-01T00:00:00.000Z'` semuanya bekerja
- [x] Menguji update. — `seq eq 3` → `note = 'updated'`, 1 baris terpengaruh, `updatedAt` berubah
- [x] Menguji delete. — `bucket eq 'B'` → 13 baris terhapus sekaligus, sisa 12 baris
- [x] Memeriksa native row ID. — `id` integer auto-increment, dikembalikan oleh insert, dipakai sebagai cursor
- [x] Menguji mekanisme cursor pagination. — halaman 1 `id` 1–10, halaman 2 `id gt 10` → 11–20, tanpa tumpang tindih
- [x] Memeriksa perilaku ketika data berubah selama proses pembacaan. — baris `id 13` dihapus setelah halaman 1 dibaca; halaman 2 (`id gt 17`) → 18–22, tidak ada baris terlewat

**Hasil 0.4 (2026-12-04):**

| Aspek | Bukti |
|---|---|
| Tabel | `spike_dt`, workflow `SPIKE-datatables` (`qdxP9WIRevJvPGE8`) eksekusi `#11` sukses |
| Insert massal | 25 item → 25 baris, `id` 1..25 (satu baris per item input) |
| Filter + sort | `bucket eq A` + `orderBy id ASC` + `limit 10` → `id` 1..10 |
| Cursor | `id gt 10` → `id` 11..20, `overlapWithPage1: 0` |
| Filter tanggal | `createdAt gt 2026-01-01` + `orderBy createdAt DESC` → 5 baris |
| Update | 1 baris, `updatedAt` berubah, terbaca ulang `note: "updated"` |
| Delete | 13 baris `bucket B` terhapus; hasil delete mengembalikan baris yang terhapus |
| Trace JSON | 857 byte per trace 13 langkah; 25 baris ≈ 21 KB |
| Perubahan saat baca | `SPIKE-concurrent-read` (`Qm2pvhs1UUGG3TFf`) eksekusi `#12`: halaman 1 `id` 13..17, hapus `id 13`, halaman 2 `id` 18..22, `skipped: []`, `duplicates: false` |

**Temuan penting:**

- Node Data Table `get` **tidak punya offset/skip**; hanya `returnAll`, `limit` (default 50), `filters`, dan `orderBy`. Pagination harus memakai cursor.
- Cursor yang teruji: `id gt <lastId>` + `orderBy id ASC` + `limit`. Penghapusan satu row yang sudah dibaca tidak melewatkan atau menggandakan row tersisa; insert paralel belum diuji dan tidak ada snapshot konsisten.
- `createdAt` **tidak cukup** sebagai cursor: beberapa baris lahir pada milidetik yang sama (`id 24` dan `25` sama), sehingga urutan tidak deterministik tanpa tie-breaker `id`.
- `id` bertipe number; nilai filter dari ekspresi dikirim sebagai string dan tetap dibandingkan benar pada kolom number.
- Tidak ada unique constraint dan tidak ada transaksi; insert 2 request bersamaan tetap bisa menghasilkan duplikat (relevan untuk 0.5).

**Catatan/risiko:**

- `limit` maksimum pada API adalah 100; untuk halaman lebih besar harus dipecah.
- Filter hanya mendukung `eq/neq/like/ilike/gt/gte/lt/lte/isEmpty/isNotEmpty`; tidak ada filter gabungan OR antar kolom selain `matchType: anyCondition`.
- Tabel `spike_dt` dan `spike_crypto` dihapus; seluruh workflow SPIKE diarsipkan (dapat dipulihkan) pada cleanup 0.6 (2026-12-05). Hasil uji tetap dicatat di dokumen ini.

### 0.5 Workflow Reliability Verification

- [x] Menguji pemanggilan sub-workflow. — `SPIKE-parent` (`pBuXitr2p0b8NIZR`) → `SPIKE-sub` (`AGedUEHQSl6oh1Ls`), balasan sub (`length`, `digitsOnly`, `subWorkflow`) sampai ke respons
- [x] Menguji Respond to Webhook. — respons dikirim oleh node Respond, bukan oleh trigger
- [x] Menguji HTTP status code. — 200 (valid), 201 (created), 400 (NIM salah), 404 (not found), 409 (request_id bentrok)
- [x] Menguji Error Trigger. — `SPIKE-fail` (`W72RVGna59BtTvv4`) melempar error; Error Trigger mencatat eksekusi `21`
- [x] Memastikan kegagalan workflow dapat dicatat ke monitoring. — baris `workflow_monitoring` `id: 1` (`workflow_key: spike_fail`, `status: error`, `failure_details` berisi pesan error)
- [x] Menguji retry request menggunakan request_id yang sama. — request pertama 201 + 1 baris; retry 200 `duplicate: true` + `cached`, tetap 1 baris
- [x] Menguji dua request identik yang dikirim hampir bersamaan. — keduanya 201 dan **2 baris** tersimpan (`req-race-3`), membuktikan race condition

**Hasil 0.5 (2026-12-04):**

| Aspek | Bukti |
|---|---|
| Sub-workflow | Parent mengirim `{nim, case}`, sub mengembalikan `echo`, `length`, `digitsOnly`; nilai sub terlihat di respons parent |
| Respond + status | `{nim:"2411102441052"}` → 200; `{"nim":"2411"}` → 400; `case:"notfound"` → 404; semua lewat satu node Respond dengan `responseCode` ekspresi |
| Error Trigger | `POST /webhook/spike-fail` → 200 `{"message":"Workflow was started"}`, lalu eksekusi gagal `#21` tercatat ke `workflow_monitoring` |
| Monitoring row | `workflow_key: spike_fail`, `execution_id: 21`, `status: error`, `failure_details: "SPIKE deliberate failure at ..."`, kolom `date` menerima ISO string |
| Idempotency (retry) | `req-seq-3`: 201 → 200 `duplicate: true`, `cached.id: 1`; jumlah baris tetap 1 |
| Idempotency (payload beda) | `req-seq-3` + NIM lain → 409 `conflict: true` |
| Race | `req-race-3` dua request paralel → dua-duanya 201, baris `id: 2` dan `id: 3` |

**Temuan penting:**

- **Node Data Table `get` yang mengembalikan 0 item menghentikan seluruh cabang.** Lookup `request_id` harus memakai `alwaysOutputData: true` agar cabang "belum ada" tetap jalan; tanpa itu webhook membalas 200 kosong tanpa error.
- Sub-workflow harus **dipublish lebih dulu**; publish parent ditolak jika sub-workflow yang direferensikan belum published.
- Node IF versi 2.4 dengan validasi `strict` menolak `rightValue: ""` untuk operator boolean; pakai `rightValue: true` + `typeValidation: "loose"` (atau `looseTypeValidation: true`).
- Error Trigger di dalam workflow yang sama menangkap kegagalan **eksekusi production**; eksekusi manual tidak memicunya.
- Idempotency berbasis `request_id` bersifat best-effort: dua request paralel sama-sama lolos pemeriksaan lalu sama-sama insert. Sesuai batasan `docs/n8n/data-tables.md` §11, jangan menjanjikan exactly-once.

**Catatan/risiko:**

- Respons webhook bergantung pada node Respond; jika cabang berhenti sebelum Respond, klien menerima 200 tanpa body. Setiap endpoint production wajib punya jalur Respond di semua cabang.
- `dfa_runtime_ms` terukur 0–1 ms untuk DFA 13 langkah; `Date.now()` hanya beresolusi integer milidetik. Jika butuh presisi lebih tinggi, verifikasi clock beresolusi tinggi pada Code node sebelum dipakai.
- Workflow SPIKE telah diarsipkan pada 0.6; baris uji di `validation_history` dan `workflow_monitoring` dihapus berdasarkan request ID/key uji yang spesifik.

### 0.6 Technical Spike Review

- [x] Mencatat hasil setiap eksperimen. — 0.1–0.5 di atas, tiap butir disertai bukti
- [x] Mencatat keterbatasan yang ditemukan. — lihat "Batasan platform" di bawah
- [x] Menentukan penyesuaian arsitektur jika diperlukan. — lihat "Keputusan teknis" di bawah
- [x] Menyetujui fondasi teknis sebelum melanjutkan. — disetujui pengguna pada 2026-12-05; Phase 1 tetap ditunda

**Ringkasan hasil (2026-12-04):**

| Eksperimen | Status | Bukti kunci |
|---|---|---|
| 0.1 Environment | Lolos | Node 24.5.0, Vite 8.4.1, n8n `/healthz` ok, Data Tables aktif |
| 0.2 Vite proxy | Lolos | GET/POST/Auth lewat `localhost:5173/api/...` → 200, tanpa CORS |
| 0.3 Crypto | Lolos | `scryptSync` 165 ms, salt 16 byte, verify benar, round-trip tabel |
| 0.4 Data Tables | Lolos | CRUD, filter termasuk `record_source`, sort, cursor `id gt`, delete massal, perubahan saat baca |
| 0.5 Reliability | Lolos | Sub-workflow, status 200/201/400/404/409, Error Trigger, idempotency best-effort |

**Batasan platform yang ditemukan:**

1. Node Data Table `get` tidak punya offset/skip → pagination wajib cursor.
2. `get` yang menghasilkan 0 item menghentikan cabang → lookup butuh `alwaysOutputData: true`.
3. Tidak ada unique constraint/transaksi → idempotency hanya best-effort (race terbukti: 2 baris).
4. `createdAt` bisa sama persis antar baris → butuh tie-breaker `id` untuk urutan stabil.
5. Sub-workflow harus published sebelum parent; Error Trigger hanya menangkap eksekusi production.
6. Respons webhook hanya terkirim jika node Respond tercapai; cabang yang berhenti menghasilkan 200 kosong.
7. `limit` default 50 (API maksimum 100) → halaman besar harus dipecah.
8. Cold start eksekusi pertama ±1,8 s; `Date.now()` memberi resolusi integer ms (hasil DFA 0–1 ms), cukup untuk kebutuhan saat ini tetapi tidak untuk pengukuran sub-milidetik.

**Keputusan teknis Phase 0 (disetujui pengguna, 2026-12-05):**

| # | Keputusan | Bukti / penerapan |
|---|---|---|
| 1 | Pagination memakai native row `id`, `id ASC`, halaman 10; query 11 row untuk menentukan `has_more`, cursor adalah ID row ke-10 dalam string opaque. Filter kepemilikan selalu ikut pada setiap halaman. | Cursor/filter/sort diuji di 0.4; strategi final di `docs/n8n/data-tables.md` §10 dan AUD-08. |
| 2 | Lookup yang perlu menangani hasil kosong menggunakan `alwaysOutputData: true`, lalu memeriksa native `id` untuk membedakan row asli dari `{}` sintetis. | Diuji di 0.5; dicatat di `docs/n8n/data-tables.md` §8.2. |
| 3 | Idempotency tetap best-effort; duplikasi request paralel adalah keterbatasan Data Tables, bukan jaminan exactly-once. | Diuji di 0.5 dan sesuai `docs/n8n/data-tables.md` §11. |
| 4 | Runtime DFA disimpan dalam milidetik integer (`Date.now()`); jangan mengklaim presisi sub-milidetik. | Pengukuran 0–1 ms; resolusi di bawah 1 ms tidak dibutuhkan untuk DFA 13 digit. |
| 5 | Semua endpoint webhook harus mencapai node Respond pada setiap cabang yang valid, termasuk error/duplicate/conflict. | Diuji di 0.5: cabang yang tidak mencapai Respond menghasilkan HTTP 200 kosong. Terapkan saat workflow API dibuat. |
| 6 | Password menggunakan `scrypt` dengan `N=16384, r=8, p=1`, key length 64 byte dan salt random 16 byte. | Kompatibilitas dan round-trip dibuktikan di 0.3; sesuai AUD-01. |

**Cleanup Phase 0 (2026-12-05):**

- Workflow SPIKE (proxy, crypto, datatables, concurrent-read, sub, parent, fail, idempotency) diarsipkan; bukan dihapus permanen.
- Tabel sementara `spike_dt` dan `spike_crypto` dihapus.
- Hanya data uji yang dibersihkan dari tabel produk: 3 row `validation_history` dengan `request_id=req-seq-3` / `req-race-3`, dan 1 row `workflow_monitoring` dengan `workflow_key=spike_fail`. Verifikasi setelah cleanup: 0 row yang cocok.
- Workflow cleanup (`kQNQOBn9tYyAhD0a`) dan tes filter `record_source` (`vWwvMmrS10jtTUDx`) juga diarsipkan; tabel `spike_record_source` dihapus setelah row `demo_seed` terhapus dan row `user` terbukti tetap ada.

**Deliverable:**
- Hasil verifikasi teknis.
- Daftar risiko dan batasan aktual.
- Keputusan teknis final untuk implementasi.

---

## 4. Phase 1 — Project Foundation

**Tujuan:** Menyiapkan fondasi repository dan dokumentasi.

### 1.1 Repository

- [x] Membuat repository proyek. — `https://github.com/nikamushi/dfa-nim.git`
- [x] Menyiapkan struktur folder. — `src/{app,features,components/{ui,layout,shared},contexts,services,hooks,lib,types,styles}`; folder diisi saat fase terkait (Architecture §5.1)
- [x] Membuat `.gitignore`. — `node_modules/`, `dist/`, `.env*`, `.agents/`, `graphify-out/`, log
- [x] Membuat `README.md` awal. — stack, perintah, tautan dokumentasi, status
- [x] Menginisialisasi Git. — branch `main`, remote `origin`
- [x] Membuat initial commit. — commit awal repo; riwayat Phase 0 dimulai dari `0a0f07a`

### 1.2 Frontend Foundation

- [x] Membuat proyek React menggunakan Vite. — Vite 8.4.1, `src/main.tsx` merender `RouterProvider`
- [x] Mengaktifkan TypeScript. — `tsconfig.app.json` strict, `npm run build` lolos (`tsc -b && vite build`)
- [x] Mengonfigurasi Tailwind CSS. — `tailwindcss` + `@tailwindcss/vite` v4; `@import 'tailwindcss'` di `src/styles/globals.css`
- [x] Memasang React Router. — `react-router` v8; `createBrowserRouter` di `src/app/router.tsx`
- [x] Menyiapkan Context API. — `src/app/providers.tsx` sebagai composition root; context sesi/auth menyusul Phase 3
- [x] Menyiapkan struktur feature-based. — `features/landing`, `components/{layout,shared,ui}`, `app/`
- [x] Mengonfigurasi Vite proxy. — `/api` → `N8N_WEBHOOK_BASE_URL`, tetap seperti 0.2
- [x] Menguji frontend dan proxy. — `npm run build` lolos; dev server menyajikan halaman; proxy sudah dibuktikan di 0.2

### 1.3 Design Foundation

- [x] Menentukan design tokens. — blok `@theme` di `src/styles/globals.css`, mengikuti `docs/DesignSystem.md` §14
- [x] Menentukan warna utama. — Paper `#F5F1E8`, Blue `#0000FF`, Magenta `#FF00FF`, Green `#00FF00`, Cyan `#00FFFF`, Black, White, plus token semantik
- [x] Menentukan tipografi. — Inter (UI) dan JetBrains Mono (NIM/state/trace) dimuat di `index.html`; skala `display`–`h4` sebagai token
- [x] Menentukan border dan shadow. — border 2px hitam pada komponen; `shadow-sm/md/lg` = 3/5/7px hard offset; radius 2/4/6px
- [x] Menentukan komponen dasar. — `src/components/ui/{button,input,card,badge}.tsx` sesuai §8.1–8.4
- [x] Memeriksa responsivitas awal. — layout fluid (`min-h-svh`, `max-w-2xl`, padding `px-6`), tanpa lebar tetap; breakpoint Tailwind default tetap utuh; `npm run build` lolos

**Deliverable:**
- Repository awal.
- Frontend dapat dijalankan.
- Fondasi styling dan routing tersedia.

---

## 5. Phase 2 — DFA Engine

**Tujuan:** Membangun implementasi DFA sebagai mesin validasi utama.

### 2.1 Formal Model

- [x] Menetapkan definisi formal DFA. — `docs/n8n/dfa-engine.md` §3: `M = (Q, Σ, δ, q0, F)`
- [x] Menetapkan himpunan state. — `Q = {q0, q1, …, q13, qE}`, 15 state
- [x] Menetapkan alfabet input implementasi. — `Σ = {0..9}`; karakter lain di luar alfabet formal masuk `qE`
- [x] Menetapkan initial state. — `q0`
- [x] Menetapkan accepting state. — `F = {q13}`
- [x] Menetapkan dead state. — `qE` dengan self-loop, proses berhenti saat mencapainya
- [x] Menetapkan fungsi transisi. — `δ(qi, d) = q(i+1)` untuk digit, `δ(qi, c) = qE` untuk non-digit, `δ(q13, c) = qE`
- [x] Memeriksa konsistensi formal dan implementasi. — tabel pemetaan di `docs/n8n/dfa-engine.md` §15; cocok dengan WF-03

### 2.2 DFA Workflow

- [x] Membuat workflow DFA Engine. — `DFA-NIM | WF-03 | DFA Engine` (`Ll9Se1toWAACmaNI`), dipublikasikan
- [x] Menerima input mentah. — Execute Workflow Trigger menerima `nim` tanpa trim/normalisasi
- [x] Memproses karakter secara berurutan. — perulangan `for...of Array.from(nim)` di node `Run DFA Transitions`
- [x] Memproses digit ASCII. — uji `^[0-9]$`, lanjut ke state berikutnya
- [x] Menangani karakter non-digit. — masuk `qE`, `rejection_reason = NON_DIGIT_CHARACTER`
- [x] Menangani karakter tambahan. — state `q13` + karakter apa pun → `qE`, `rejection_reason = EXCESS_LENGTH`
- [x] Menghasilkan state akhir. — `final_state` per hasil eksekusi
- [x] Menghasilkan status Accepted atau Rejected. — `status` hanya `Accepted` bila akhir `q13`
- [x] Menghasilkan rejection reason. — `INSUFFICIENT_LENGTH`, `NON_DIGIT_CHARACTER`, `EXCESS_LENGTH`
- [x] Menghasilkan transition trace. — array `position`, `character`, `from_state`, `to_state`, maksimum 14 langkah
- [x] Mengukur DFA runtime. — `dfa_runtime_ms` dari `Date.now()`, integer ms, terpisah dari durasi workflow

### 2.3 DFA Testing

- [x] Menguji input valid 13 digit. — `2411102441317`, `2511102441110`, `2611102441111` → Accepted, `q13`, 13 langkah
- [x] Menguji input kurang dari 13 digit. — `241110244131` → Rejected, `q12`, `INSUFFICIENT_LENGTH`, 12 langkah
- [x] Menguji input lebih dari 13 digit. — `24111024413177` → Rejected, `qE`, `EXCESS_LENGTH`, 14 langkah, karakter ke-14 tercatat
- [x] Menguji input dengan huruf. — `24111024A1317` → Rejected, `qE`, `NON_DIGIT_CHARACTER`, berhenti di posisi 9
- [x] Menguji input dengan simbol. — `24111024-1317` → Rejected, `qE`, `NON_DIGIT_CHARACTER`, berhenti di posisi 9
- [x] Menguji input dengan spasi. — `1234567890123 ` → `qE`, `EXCESS_LENGTH`; ` 123456789012` → `qE`, `NON_DIGIT_CHARACTER`; spasi tidak di-trim
- [x] Menguji input kosong. — `""` → Rejected, `q0`, `INSUFFICIENT_LENGTH`, trace kosong
- [x] Menguji leading zero. — `0011102441317` → Accepted, `q13`
- [x] Menguji dead state. — seluruh kasus gagal berakhir di `qE` tanpa self-loop tercatat; satu-satunya state akhir gagal selain `qE` adalah `q0`/`q12` karena input habis
- [x] Menguji karakter Unicode non-digit. — `24111024413𝟙7` → `NON_DIGIT_CHARACTER` di posisi 12; karakter astral dihitung satu
- [x] Memastikan trace sesuai urutan input. — posisi berurutan 1..n dan `from_state` tiap langkah sama dengan `to_state` langkah sebelumnya (dicek untuk 12 kasus)

**Bukti eksekusi (2026-12-07):**

| Uji | Eksekusi | Hasil |
|---|---|---|
| 12 kasus DFA (satu eksekusi, pin data trigger) | `40` pada WF-03 | 12 hasil sesuai tabel di atas; `traceOrderOk = true` |
| Pemanggilan sub-workflow end-to-end | `44` pada workflow uji `hfDvF04Swa3oj23n` (diarsipkan) | `Call DFA Engine` sukses, hasil sama dengan pemanggilan langsung |
| Runtime | `dfa_runtime_ms` = 0 pada seluruh kasus | `Date.now()` beresolusi 1 ms; nilai 0 berarti di bawah 1 ms, bukan nol absolut |

Catatan yang muncul saat integrasi: validator per node menolak node Execute Sub-workflow 1.4 walau konfigurasi benar; `validate_workflow` pada graf penuh menerimanya. Pemanggilan dengan ekspresi `={{ 'id' }}` gagal saat runtime (`No information about the workflow to execute found`); resource locator `{ __rl: true, mode: 'id', value }` berhasil. Detail di `docs/n8n/dfa-engine.md` §16.

**Deliverable:**
- DFA Engine pada n8n.
- Hasil validasi dan trace.
- Hasil pengujian DFA.

---

## 6. Phase 3 — Backend Workflow and Persistence

**Tujuan:** Menyiapkan API, session, autentikasi, dan penyimpanan.

### 3.1 Data Tables

- [x] Membuat `validation_history`. — sudah ada dari Phase 0; schema diperiksa
- [x] Membuat `anonymous_sessions`. — sudah ada dari Phase 0; schema diperiksa
- [x] Membuat `lecturer_accounts`. — sudah ada dari Phase 0; schema diperiksa
- [x] Membuat `workflow_monitoring`. — sudah ada dari Phase 0; schema diselaraskan
- [x] Menguji operasi CRUD.
- [x] Menentukan strategi cursor pagination.

**Bukti eksekusi (2026-12-07):**

| Uji | Detail | Hasil |
|---|---|---|
| Inventaris tabel | `search_data_tables` pada project `jNvicyVBzHqj3cyt` | 4 tabel ada: `validation_history` `9UxTjl614tppzE08`, `anonymous_sessions` `Mk2YfNEbVr9oluBq`, `lecturer_accounts` `jfRECaSiPM3k2GX3`, `workflow_monitoring` `DFpTfdhk2JW5utpg` |
| Schema final | Kolom diperiksa via `search_data_tables` | `validation_history` 10 kolom, `anonymous_sessions` 5, `lecturer_accounts` 6 |
| Penyelarasan `workflow_monitoring` | `rename_data_table_column` + `add_data_table_column` | `failure_details` → `error_message`; tambah `workflow_name` (string), `recorded_at` (date), `record_source` (string) |
| CRUD insert/read/update/delete | Workflow probe `YVBTiohAHqG3PEBB`, eksekusi `46` | `insert_id: 1`, `updated_runtime_ms: 7`, `verify_update: true`, `remaining_after_delete: 0`, `verify_delete: true` |
| Kebersihan data | `get_data_table_rows` pada `validation_history` setelah probe | 0 row; row uji terhapus, probe diarsipkan |
| Cursor pagination | Keputusan Phase 0 (disetujui 2026-12-05) | keyset `id > last_id`, `id ASC`, 10/halaman, query 11 row, `next_cursor` = ID row ke-10 |

Catatan: `docs/n8n/data-tables.md` §7 dan `docs/ERD.md` §4.4 diselaraskan dengan schema final `workflow_monitoring` (`status`, `error_message`, `recorded_at`, `record_source`) agar konsisten dengan `error-monitoring-workflow.md` dan `demo-seed-workflow.md`. ERD juga diselaraskan untuk field `timestamp`, `rate_limit_window_start`, dan `token_expires_at` yang sebelumnya berbeda dari schema tabel nyata.

Graphify: `graphify update .` → exit 0, `No code-graph topology changes detected` (perubahan hanya dokumen).

### 3.2 Student Session

- [x] Membuat endpoint `POST /api/session/init` pada WF-01 dan aksi session initialization pada WF-04.
- [x] Menghasilkan token acak.
- [x] Menyimpan hash token.
- [x] Mengatur masa berlaku 30 hari.
- [x] Memvalidasi session melalui guard WF-04.
- [x] Menangani session kedaluwarsa pada guard WF-04. — diuji melalui endpoint validation publik
- [x] Membatasi akses berdasarkan session ownership. — diuji pada detail, hapus satu, dan hapus terpilih

**Bukti uji (2026-12-07):** WF-01 `PoH2bODjVSsIycyy` dan WF-04 `Vv7k04GKQqTG7Cs2` dipublikasikan. HTTP `POST /api/session/init` → 200; token 64 karakter hex (256 bit), expiry 30 hari, `anonymous_sessions` menyimpan `token_hash` tanpa token mentah. HTTP validation dengan sesi yang dimundurkan expiry-nya → 401 `SESSION_EXPIRED`; tidak ada validation row dibuat. Untuk ownership, detail milik sesi sendiri → 200, detail milik sesi lain → 404; hapus milik sendiri → 200, hapus milik sesi lain → 404, batch campuran → 404 tanpa menghapus row milik sendiri. Semua row sintetis dibersihkan; tabel sesi kembali 0 row.

### 3.3 Lecturer Authentication

- [x] Menyiapkan akun awal dosen. — provisioning lewat `scripts/bootstrap-lecturer.mjs`; password hanya di `.secrets/` (gitignored), tidak masuk repo
- [x] Membuat password hash menggunakan scrypt.
- [x] Menyimpan salt dan menetapkan parameter hash teruji (`N=16384`, `r=8`, `p=1`, key 64 byte).
- [x] Membuat endpoint login WF-02 dan memanggil aksi login WF-04.
- [x] Membuat token session dosen.
- [x] Menyimpan hash token.
- [x] Mengatur masa berlaku satu jam.
- [x] Membatalkan session lama saat login baru.
- [x] Membuat endpoint logout WF-02 dan aksi logout WF-04.
- [x] Membuat endpoint ganti password WF-02 dan aksi WF-04.
- [x] Menguji auth sub-workflow dan endpoint login/logout/settings/password dengan akun sintetis; fixture dibersihkan.

**Bukti uji WF-04/WF-02 (2026-12-07):** crypto probe execution `47`; WF-04 bad password/login/single-session/password change/logout/expired token tests `56–80`; unknown username `78` dan wrong password `79` sama-sama menghasilkan `INVALID_CREDENTIALS` (scrypt 61 ms dan 66 ms). WF-02 `gtfrPHjp72iNKNxO`: login salah/benar → 401/200; settings → 200 tanpa data rahasia; password lemah → 400; ganti password benar → 200 dan token lama invalid; password lama ditolak, password baru diterima; logout → 200 dan token sesudah logout ditolak. Akun sintetis `phase3_test_lecturer` dibersihkan. WF-04/WF-02 menonaktifkan penyimpanan payload eksekusi.

**Bukti provisioning akun awal (2026-12-08):** `scripts/bootstrap-lecturer.mjs` membuat akun `dosen` (display name `Dosen DFA-NIM`, row id 1) dengan scrypt `N=16384, r=8, p=1`, key 64 byte, salt acak 16 byte. Skrip menolak username duplikat, memverifikasi hash/salt tersimpan, dan memeriksa login lewat `POST /api/lecturer/login` (hasil 200) lalu logout. Password acak hanya ditulis ke `.secrets/lecturer-initial.txt` (gitignored) dan dapat diganti lewat `PATCH /api/lecturer/settings/password` setelah login pertama. Baris monitoring/sesi hasil verifikasi dibersihkan; `lecturer_accounts` berisi 1 baris dan tabel lain 0. Tidak ada kredensial di repository, workflow JSON, atau source frontend.

**Status subfase:** 3.2 dan 3.3 selesai; akun dosen awal sudah diprovisioning dan diverifikasi login.

Graphify: `graphify update .` → exit 0, `No code-graph topology changes detected` (perubahan hanya dokumen).

### 3.4 Validation API

- [x] Membuat webhook validasi (`POST /api/validation`).
- [x] Mengintegrasikan DFA Engine WF-03.
- [x] Mengintegrasikan Student Session Guard WF-04.
- [x] Menyimpan hasil validasi pada `validation_history`.
- [x] Menambahkan dan memvalidasi `request_id`.
- [x] Menangani retry request secara best-effort; payload berbeda dengan ID sama → 409.
- [x] Menangani rate limit 30 validasi/menit per sesi.
- [x] Mengembalikan JSON response.
- [x] Mengatur HTTP status code.

**Bukti uji HTTP (2026-12-07):**

| Skenario | Hasil |
|---|---|
| NIM `1234567890123` | 200 Accepted, `q13`, tersimpan |
| Retry request ID dan payload sama | 200; row ID sama, tidak membuat duplikat |
| Request ID sama, payload NIM berbeda | 409 `REQUEST_CONFLICT` |
| NIM `123456789012` | 200 Rejected, `q12`, tersimpan |
| Leading zero `0011102441317` | 200 Accepted; input mentah dipertahankan |
| Karakter non-digit | 200 Rejected, `qE`, `NON_DIGIT_CHARACTER` |
| Session tanpa token / token invalid | 401 `SESSION_INVALID` |
| Session kedaluwarsa | 401 `SESSION_EXPIRED`; tidak ada row validasi |
| NIM hilang / request ID kosong | 400 `MISSING_FIELD` / `INVALID_REQUEST_ID` |
| Counter sesi pada batas 30 | 429 `RATE_LIMIT_EXCEEDED`, header `Retry-After: 59` |
| Pembersihan fixture | Semua row uji di `validation_history` dan `anonymous_sessions` dihapus; kedua tabel kembali 0 row |

WF-01 ID `PoH2bODjVSsIycyy` dipublikasikan. Payload eksekusi sukses, gagal, manual, dan progres tidak disimpan karena request/response memuat bearer token.

Graphify: `graphify update .` → exit 0, `No code-graph topology changes detected` (perubahan hanya dokumen).

### 3.5 History API

- [x] Membuat API riwayat mahasiswa (list, detail, hapus satu, hapus terpilih).
- [x] Membuat API riwayat dosen (list, detail, hapus satu, hapus semua).
- [x] Mencari NIM dan memfilter status/tanggal pada Student API.
- [x] Mencari/filter status/tanggal/session pada Lecturer API.
- [x] Membuat cursor pagination keyset `id ASC` pada Student API.
- [x] Membuat cursor pagination keyset `id ASC` pada Lecturer API.
- [x] Menghapus satu record milik mahasiswa dengan ownership check.
- [x] Menghapus banyak record milik mahasiswa setelah semua ownership tervalidasi.
- [x] Membuat penghapusan seluruh riwayat oleh dosen dengan konfirmasi eksplisit.
- [x] Memastikan otorisasi penghapusan pada Lecturer API.

**Bukti uji Student History (2026-12-07):** HTTP list empty → 200; limit 2 mengembalikan 2 row + cursor; halaman kedua mengembalikan 1 row; filter status, NIM, dan rentang tanggal bekerja. Detail sendiri → 200; detail sesi lain/tidak ditemukan → 404; ID malformed → 400. Delete sendiri → 200; delete sesi lain → 404; batch campuran → 404 tanpa penghapusan parsial. Semua fixture dibersihkan. WF-01 `PoH2bODjVSsIycyy` dipublikasikan; path single-record menggunakan `?id=` agar tidak terkena prefix webhook dinamis n8n.

Graphify: `graphify update .` → exit 0, `No code-graph topology changes detected` (perubahan hanya dokumen).

**Bukti uji Lecturer History (2026-12-08):** HTTP `GET /api/lecturer/history` tanpa token → 401 `LECTURER_TOKEN_INVALID`; limit 2 mengembalikan 2 row + `next_cursor` id native, halaman kedua 1 row; filter `status=Accepted`, `nim=0012345678901`, rentang `date_from`/`date_to`, dan `session_id=1` bekerja; detail `?id=` → 200; `?id=nope` → 400 `INVALID_FIELD`. `DELETE /api/lecturer/history?id=` → 200 `{deleted:true}`, pengulangan → 404 `RECORD_NOT_FOUND`; ID malformed → 400; tanpa konfirmasi → 400; `DELETE_ALL` → `{deleted_count:2}`, list kosong; dashboard sesudahnya 0/0/0. Fixtures dibersihkan. WF-02 `gtfrPHjp72iNKNxO` dipublikasikan.

Graphify: `graphify update .` → exit 0, `No code-graph topology changes detected` (perubahan hanya dokumen).

### 3.6 Dashboard API

- [x] Student dashboard menghitung total validasi.
- [x] Student dashboard menghitung Accepted dan Rejected.
- [x] Student dashboard menampilkan aktivitas terbaru.
- [x] Lecturer dashboard menghitung total, Accepted, Rejected, dan acceptance rate.
- [x] Lecturer dashboard menghitung aktivitas 30 hari.
- [x] Memeriksa hasil setelah penghapusan data pada Student dan Lecturer dashboard.

**Bukti uji dashboard (2026-12-07):** Student dashboard session kosong → 0/0/0; setelah 2 Accepted + 1 Rejected → total 3; penghapusan membuat statistik mengikuti 2 lalu 0. Lecturer dashboard session data kosong → 0/0/0, acceptance rate 0; setelah 2 Accepted + 1 Rejected → acceptance rate 66.67%, aktivitas WITA 30 hari berjumlah 3; setelah menghapus satu Accepted → total 2, Accepted 1, Rejected 1, rate 50%. Fixtures dibersihkan. WF-01 `PoH2bODjVSsIycyy` dan WF-02 `gtfrPHjp72iNKNxO` dipublikasikan.

Graphify: `graphify update .` → exit 0, `No code-graph topology changes detected` (perubahan hanya dokumen).

### 3.7 Monitoring API

- [x] Membuat pencatatan eksekusi workflow (record `ERROR` dari Error Trigger).
- [x] Membuat pencatatan kegagalan.
- [x] Menghubungkan Error Trigger.
- [x] Menyimpan ringkasan error.
- [x] Menyediakan endpoint monitoring.
- [x] Menguji pencatatan kegagalan.
- [x] Mencatat execution `SUCCESS` melalui `Log Successful Execution` di WF-01 dan WF-02.

**Bukti uji WF-05 (2026-12-08):** WF-05 `sX3HdZg6N2PIan7P` dipublikasikan dan dipasang sebagai Error Workflow pada WF-01/02/03/04/06 (`settings.errorWorkflow`). Uji payload lengkap → record `WF-01` dengan durasi 1250 ms; payload tanpa execution ID/timestamp selesai → `execution_id`, `finished_at`, `duration_ms` bernilai `null`; workflow tidak dikenal → `WF-UNKNOWN` + pesan default; payload dengan `password=...`, `token: ...`, dan `Bearer ...` tersimpan sebagai `[redacted]`. Kegagalan nyata lewat webhook sementara menghasilkan record `WF-06` tanpa menyimpan stack trace. `GET /api/lecturer/monitoring`: dosen → 200 dengan 6 workflow + riwayat kegagalan; mahasiswa/tanpa token → 401; tabel kosong → semua `last_execution_status` null dan `failures: []`. Fixture monitoring, sesi, dan akun sintetis dibersihkan; workflow probe diarsipkan.

**Bukti pencatatan SUCCESS (2026-12-08):** Setiap node webhook di WF-01 (5 entry) dan WF-02 (8 entry) menulis `$execution.customData.started_at`; setiap node `Respond` terhubung ke `Log Successful Execution` → `Insert Success Monitoring` (`onError: continueRegularOutput`, dieksekusi setelah respons terkirim). Uji: 4 request WF-01 (`session/init`, `validation`, `history`, `dashboard`) dan 6 request WF-02 (login, dashboard, settings, history, monitoring, logout) menghasilkan tepat 10 record `SUCCESS` dengan `execution_id` asli (519–539), `duration_ms` 235–794 ms, `record_source=real`. `GET /api/lecturer/monitoring` menampilkan `last_execution_status: SUCCESS` dan `last_duration_ms` untuk WF-01 dan WF-02. Fixture uji dihapus; empat tabel kembali 0 baris; workflow probe dan cleanup diarsipkan. Batasan: status monitoring mencerminkan keberhasilan eksekusi workflow, bukan status HTTP (respons 4xx pada request yang tetap selesai juga tercatat `SUCCESS`), dan baris monitoring tidak dibersihkan otomatis.

Graphify: `graphify update .` → exit 0, `No code-graph topology changes detected` (perubahan hanya dokumen).

### 3.8 Seed Data and Backup

- [x] Membuat workflow seed data.
- [x] Menambahkan penanda `demo_seed`.
- [x] Memastikan seed dapat dijalankan ulang.
- [x] Memastikan seed tidak menghapus data asli.
- [x] Menguji ekspor Data Tables dan workflow n8n (backup JSON via `scripts/backup.mjs`).
- [x] Mendokumentasikan prosedur backup.

**Bukti uji WF-06 (2026-12-08):** WF-06 `cOa6oRhwnoSm4Ofw` (manual trigger, tanpa endpoint publik) dijalankan dengan sesi demo nyata. Konfigurasi kosong dan session ID tidak ada menghentikan workflow dengan pesan jelas. Seed pertama menghasilkan 16 record `validation_history` (11 Accepted, 5 Rejected) dengan trace dari WF-03 (13 langkah berakhir `q13`) dan 7 record `workflow_monitoring` `demo_seed` (6 SUCCESS, 1 ERROR sintetis). Menjalankan ulang tetap 16 record seed dan `request_id` unik; satu record asli (`record_source=user`) tetap utuh. Dashboard mahasiswa/dosen menampilkan 17 record, acceptance rate 70.59%, dan aktivitas 30 hari; endpoint monitoring menampilkan data demo. Semua fixture (seed, record asli uji, sesi, akun) dihapus dan empat tabel kembali 0 baris. `Seed Configuration` dikembalikan ke session ID kosong. Prosedur backup/restore ada di `docs/n8n/data-tables.md` §15 dan `docs/Architecture.md` §14.

**Bukti backup (2026-12-08):** `scripts/backup.mjs` mengekspor empat Data Table (dengan pagination 100 baris) dan enam workflow `DFA-NIM | WF-*` ke `.backup/<timestamp>/` berisi JSON per tabel, JSON per workflow, dan `manifest.json` dengan sha256 setiap file. Uji pertama (`--out .backup/phase3-final`) menghasilkan 4 file tabel kosong dan 6 file workflow; uji kedua setelah provisioning menghasilkan `lecturer_accounts` 1 baris (hash + salt), tabel lain 0 baris, dan 6 file workflow, exit 0. Folder `.backup/` dan `.secrets/` sudah gitignored karena dapat memuat hash password dosen. Ekspor CSV manual melalui UI n8n tetap tersedia tetapi tidak lagi menjadi satu-satunya jalur backup.

Graphify: `graphify update .` → exit 0, `No code-graph topology changes detected` (perubahan hanya dokumen).

**Deliverable:**
- Workflow backend.
- API yang dapat digunakan frontend.
- Data Tables terintegrasi.
- Session dan autentikasi berjalan.

---

## 7. Phase 4 — Frontend Features

**Tujuan:** Mengembangkan antarmuka aplikasi berdasarkan PRD dan desain.

### 4.1 Shared Components

- [x] Membuat layout utama.
- [x] Membuat navigasi.
- [x] Membuat sidebar.
- [x] Membuat header.
- [x] Membuat komponen button.
- [x] Membuat komponen input.
- [x] Membuat komponen card.
- [x] Membuat komponen table.
- [x] Membuat komponen modal.
- [x] Membuat loading dan skeleton.
- [x] Membuat error state.
- [x] Membuat empty state.

### 4.2 Student Pages

- [x] Membuat Landing Page.
- [x] Membuat Student Dashboard.
- [x] Membuat Validator.
- [x] Membuat Manual Simulator.
- [x] Membuat Automatic Simulator.
- [x] Membuat DFA Visualization.
- [x] Membuat Student History.
- [x] Membuat Validation Detail.
- [x] Membuat DFA Guide.

### 4.3 Lecturer Pages

- [x] Membuat Lecturer Login.
- [x] Membuat Lecturer Dashboard.
- [x] Membuat Lecturer History.
- [x] Membuat Validation Detail.
- [x] Membuat Workflow Management.
- [x] Membuat Settings.
- [x] Membuat Change Password.

### 4.4 Frontend Integration

- [x] Menghubungkan frontend dengan session API.
- [x] Menghubungkan validator dengan n8n.
- [x] Menghubungkan simulator dengan trace.
- [x] Menghubungkan history dengan API.
- [x] Menghubungkan dashboard dengan API.
- [x] Menghubungkan login dosen dengan API.
- [x] Menghubungkan monitoring dengan API.
- [x] Menangani error jaringan.
- [x] Menangani session kedaluwarsa.
- [x] Menguji tampilan responsif.

**Bukti implementasi (2026-12-08):** Seluruh halaman dan komponen Fase 4 dibuat di `src/` sesuai struktur `docs/Architecture.md` §5.1 dan token `docs/DESIGN.md` + `docs/DesignSystem.md` (Neo-Brutalism: border hitam, radius 0, tanpa gradient/glassmorphism). Ringkasan per bagian:

- **4.1 Shared Components:** `components/layout/` (`side-nav-layout` dengan drawer mobile, header, sidebar, notice, logout; `public-layout`; `student-layout`; `lecturer-layout`), `components/ui/` (`button`, `input`, `select`, `card`, `badge`, `status-badge`, `table`, `modal` berbasis `<dialog>` native, `feedback` berisi `LoadingState`, `Skeleton`, `ErrorState`, `EmptyState`), serta `components/shared/` (`page-header`, `stat-card`, `not-found-page`).
- **4.2 Student Pages:** landing, dashboard (stat + aktivitas terbaru), validator (form tanpa `maxLength`, request_id unik, mode manual/otomatis), `Simulator` (manual Next/Finish, otomatis Play/Pause/Reset, reduced-motion lewat CSS), `StateRail` + `TraceTable` + `ResultPanel` + `ValidationSummary` + `DetailTrace`, riwayat dengan filter dan pagination cursor, detail record, dan panduan DFA dengan rail 15 state.
- **4.3 Lecturer Pages:** login, dashboard (stat, acceptance rate, grafik batang 30 hari CSS-only), riwayat dengan filter dan hapus, detail record, monitoring workflow (status manual/recorded, bukan live), pengaturan (info aplikasi, workflow, sesi, tautan ganti password), dan ganti password.
- **4.4 Frontend Integration:** `services/api.ts` mem-parse envelope `{success,data,error}` dan melempar `ApiError`; `session.service.ts` mengelola `/api/session/init` (`session_token`) di `localStorage` (`dfa_nim_student_session`, 30 hari) dengan auto-renew; `lecturer.service.ts` + `lecturer-auth-context` memakai `sessionStorage` (`dfa_nim_lecturer_session`, 1 jam, satu token aktif). Error jaringan, 401 (retry sekali untuk mahasiswa, redirect login untuk dosen), timeout, dan empty state ditangani di `use-api-resource`/`use-lecturer-resource`. Vite proxy mempertahankan prefix `/api` karena webhook n8n sudah diawali `api/`.

**Bukti verifikasi (2026-12-08):**

- `npm run build` → sukses (2342 modul, CSS 25,46 kB, JS 407,73 kB).
- `npm run lint` → tanpa error; sisa 6 warning: 3 fast-refresh pada file yang mengekspor konstanta bersama komponen (`button`, `lecturer-auth-context`, `student-session-context`) dan 3 `set-state-in-effect` pada titik sinkronisasi dengan sistem eksternal (`side-nav-layout` untuk `matchMedia`, `student-session-context` untuk sesi tersimpan, `use-api-resource` untuk status loading). Warning `set-state-in-effect` pada `simulator` sudah dihilangkan dengan menurunkan status bermain dari render.
- Smoke API lewat Vite proxy (semua 200): `/api/session/init`; `/api/validation` Accepted dan Rejected; dashboard/history/detail mahasiswa; hapus satuan dan massal mahasiswa; login, dashboard, history, detail, monitoring, settings, logout dosen; setelah logout endpoint dosen mengembalikan 401.
- Verifikasi visual desktop 1440px: landing, dashboard, validator (hasil Accepted, langkah manual, hasil Rejected dengan dead state), detail record, riwayat, panduan, login dosen, dashboard dosen, riwayat dosen, workflow, pengaturan, dan halaman logout.
- Verifikasi visual mobile 390px (viewport emulation): landing, dashboard berisi data, drawer navigasi, dan validator; `document.body.scrollWidth === 390` tanpa overflow horizontal.
- Record validasi uji dihapus setelah verifikasi: `validation_history` 0 baris, `lecturer_accounts` tetap 1 baris (`dosen`). `anonymous_sessions` (9 baris) dan `workflow_monitoring` (77 baris, `record_source=real`) dibiarkan sebagai jejak sesi dan eksekusi nyata selama pengujian, bukan fixture.
- Graphify: `graphify update .` berhasil memperbarui `graphify-out/` → 625 node, 1336 edge, 67 community (komunitas berubah, 9 label lama diganti nama berdasarkan hub). Peringatan yang muncul: 9 file tanpa ekstensi didukung dilewati dan 2 node fail-closed dipertahankan karena aturan ignore berubah; keduanya tidak menghalangi update. Verifikasi ulang menghasilkan `No code-graph topology changes detected` dengan exit code 0.

**Deliverable:**
- Aplikasi frontend terintegrasi dengan n8n.

---

## 8. Phase 5 — Testing and Quality Assurance

**Tujuan:** Memastikan seluruh fitur dan proses validasi berjalan sesuai spesifikasi.

### 5.1 Functional Testing

- [x] Menyusun test plan.
- [x] Menyusun 15–20 test cases. — 116 kasus pada `docs/testing/test-plan.md`
- [x] Menguji input valid.
- [x] Menguji input invalid.
- [x] Menguji mode manual.
- [x] Menguji mode otomatis.
- [x] Menguji reset.
- [x] Menguji Finish.
- [x] Menguji history.
- [x] Menguji dashboard.
- [x] Menguji penghapusan data.

### 5.2 Authentication Testing

- [x] Menguji login dosen.
- [x] Menguji password salah.
- [x] Menguji token kedaluwarsa. — gerbang kedaluwarsa frontend (AUTH-05, AUTH-12); penolakan backend 401 sudah dibuktikan Fase 3
- [x] Menguji logout.
- [x] Menguji invalidasi session lama.
- [x] Menguji kepemilikan session mahasiswa.
- [x] Menguji akses tanpa izin.

### 5.3 Integration Testing

- [x] Menguji komunikasi frontend dan webhook.
- [x] Menguji integrasi DFA Engine.
- [x] Menguji integrasi Data Tables.
- [x] Menguji request_id dan retry.
- [x] Menguji error handling.
- [x] Menguji rate limiting.
- [x] Menguji monitoring workflow.

### 5.4 End-to-End Testing

- [x] Mengatur Playwright. — `playwright.config.ts`, proyek `chromium`, `edge`, `performance`
- [x] Menguji alur mahasiswa.
- [x] Menguji alur validasi.
- [x] Menguji alur simulasi.
- [x] Menguji alur history.
- [x] Menguji alur dosen.
- [x] Menguji alur penghapusan data.
- [x] Menguji browser Chrome. — Chromium 159 (engine Chrome); Chrome branded tidak terpasang di mesin uji
- [x] Menguji browser Edge.

### 5.5 Performance Testing

- [x] Menguji input 1 karakter.
- [x] Menguji input 5 karakter.
- [x] Menguji input 13 karakter.
- [x] Menguji input 20 karakter.
- [x] Menguji input 50 karakter.
- [x] Mengulang setiap pengujian 10 kali.
- [x] Menghitung minimum.
- [x] Menghitung maksimum.
- [x] Menghitung rata-rata.
- [x] Mengukur DFA runtime.
- [x] Mengukur workflow duration.
- [x] Mengukur client response time.
- [x] Menguji lima pengguna bersamaan.
- [x] Mencatat efek antrean n8n Cloud.

### 5.6 Quality Review

- [x] Memeriksa konsistensi hasil DFA.
- [x] Memeriksa keamanan akses data.
- [x] Memeriksa error handling.
- [x] Memeriksa responsivitas.
- [x] Memperbaiki bug yang ditemukan. — 4 cacat skrip uji; tidak ada cacat produk
- [x] Menjalankan regression testing.

**Bukti pengujian (2026-12-09):**

- **Infrastruktur:** `playwright.config.ts` (proyek `chromium`, `edge` channel `msedge`, `performance`), `tests/support/` (API client, kredensial dosen dari `.secrets/` atau env, matriks DFA), `tests/api/` (dfa, auth, student-history, rate-limit, error-handling), `tests/e2e/` (student, lecturer, session), `tests/browser/edge.spec.ts`, `tests/perf/performance.spec.ts`. Script: `npm test`, `test:api`, `test:perf`, `test:report`. Artefak di `tests/.artifacts/` dan `test-results/` (gitignored karena trace memuat token sesi).
- **Hasil:** `npm test` → 68 passed (3,7 menit); suite tambahan error handling + siklus sesi → 11 passed (46,4 detik). Total 79 test, 79 Pass, 0 Fail, 0 Blocked. Rincian: 48 test API, 16 E2E Chromium, 4 smoke Edge, 11 test tambahan, 6 test performa.
- **Cakupan DFA:** DFA-01..18 (termasuk leading zero, 12/14 digit, huruf, spasi awal/tengah/akhir, Unicode full-width, input kosong, `qE` berhenti), integritas rantai trace `q0 → q13`, manual Next/Finish/Reset, otomatis Play/Pause, dan `request_id` retry/konflik 409.
- **Autentikasi:** sesi anonim 30 hari, reuse token, pemulihan 401 otomatis (AUTH-04), token lokal kedaluwarsa (AUTH-05/AUTH-12), isolasi lintas sesi 404, login salah 401 `INVALID_CREDENTIALS` dengan pesan identik, login baru menginvalidasi token lama, logout, password lama salah ditolak tanpa mengubah akun. Penolakan token kedaluwarsa di backend memakai bukti Fase 3 (`401 SESSION_EXPIRED`) agar tidak menambah baris sesi sintetis.
- **API dan integrasi:** 400 `MISSING_FIELD`/`INVALID_REQUEST_ID`/`INVALID_FIELD`, JSON malformed 400, 401 tanpa/invalid token, 404 record, 409 `REQUEST_CONFLICT`, 429 pada permintaan ke-31 (30 x 200 lalu 429 + `Retry-After`, 43 detik), dashboard/riwayat/pagination keyset/filter status/NIM/tanggal WITA, hapus satuan dan massal, monitoring 6 workflow, settings tanpa hash/token/salt.
- **Browser:** Chromium 159 (engine Chrome) untuk seluruh E2E; Microsoft Edge sistem untuk landing+sesi, validasi+simulator, login dosen, riwayat. Chrome branded tidak terpasang di mesin uji.
- **Performa:** 10 run x panjang 1/5/13/20/50. DFA runtime mean 0–0,2 ms (maks 1 ms); workflow mean 709–899 ms; client mean 1344–1609 ms. Lima pengguna bersamaan: 5/5 sukses, wall 4789 ms, client mean 4701 ms, workflow 2878–3038 ms; dua pengguna: wall 2345 ms. Pola menunjukkan antrean serial paket n8n Cloud. Data mentah: `docs/testing/evidence/performance-raw.json` dan `performance-concurrent-2.json`.
- **Laporan:** `docs/testing/test-report.md` (per-ID, bug skrip uji, keterbatasan, exit criteria) dan `docs/testing/performance-report.md` (tabel metrik + interpretasi antrean).
- **Kualitas:** `npm run lint` → 0 error, 6 warning lama (3 fast-refresh, 3 set-state-in-effect); `npm run build` → sukses (2342 modul, CSS 25,49 kB, JS 407,73 kB). Regression setelah perbaikan: 68 + 11 test lulus.
- **Kebersihan data:** `validation_history` 0 baris, `lecturer_accounts` 1 baris (`dosen`), `anonymous_sessions` 61 baris (jejak sesi uji nyata; tidak ada token mentah). Kredensial dosen tidak pernah ditulis ke output, dokumen, atau repo.
- **Graphify:** `graphify update .` exit code 0 → 698 node, 1487 edge, 70 community (12 komunitas diganti nama berdasarkan hub). Peringatan: 9 file tanpa ekstensi didukung dilewati dan 2 node fail-closed dipertahankan karena aturan ignore berubah; tidak menghalangi update. `graphify-out/` diperbarui.


**Deliverable:**
- Test Plan.
- Test Cases.
- Test Report.
- Performance Analysis.
- Bukti pengujian.

---

## 9. Phase 6 — Documentation and Academic Report

**Tujuan:** Menyelesaikan seluruh dokumentasi teknis dan laporan akademik.

### 6.1 Technical Documentation

- [ ] Memperbarui README.md.
- [ ] Menyelesaikan PRD.
- [ ] Menyelesaikan DESIGN.md.
- [ ] Menyelesaikan DesignSystem.md.
- [ ] Menyelesaikan architecture.md.
- [ ] Menyelesaikan task.md.
- [ ] Menyelesaikan ERD.md.
- [ ] Menyelesaikan dokumentasi workflow n8n.
- [ ] Menyelesaikan dokumentasi API.
- [ ] Menyelesaikan dokumentasi testing.

### 6.2 UML and Diagrams

- [ ] Use Case Diagram.
- [ ] Class Diagram.
- [ ] Activity Diagram.
- [ ] Sequence Diagram.
- [ ] State Machine Diagram.
- [ ] Component Diagram.
- [ ] Deployment Diagram.
- [ ] ERD.
- [ ] DFA State Diagram.

### 6.3 Academic Report

- [ ] Menyusun BAB I — Pendahuluan.
- [ ] Menyusun BAB II — Landasan Teori.
- [ ] Menyusun BAB III — Perancangan Sistem.
- [ ] Menyusun BAB IV — Implementasi dan Pengujian.
- [ ] Menyusun BAB V — Kesimpulan dan Saran.
- [ ] Menyusun daftar pustaka.
- [ ] Memasukkan diagram.
- [ ] Memasukkan screenshot aplikasi.
- [ ] Memasukkan hasil pengujian.
- [ ] Memasukkan analisis kompleksitas.
- [ ] Mengekspor laporan menjadi PDF.
- [ ] Memeriksa format akhir laporan.

**Deliverable:**
- Dokumentasi Markdown.
- Diagram sistem.
- Laporan akademik PDF.

---

## 10. Phase 7 — Presentation Readiness

**Tujuan:** Memastikan aplikasi siap digunakan dalam demonstrasi akademik.

### 7.1 Demo Preparation

- [ ] Memastikan frontend berjalan.
- [ ] Memastikan n8n Cloud aktif.
- [ ] Memastikan Data Tables tersedia.
- [ ] Menyiapkan data dummy.
- [ ] Menyiapkan contoh NIM valid.
- [ ] Menyiapkan contoh NIM invalid.
- [ ] Menyiapkan akun dosen.
- [ ] Menyiapkan skenario demonstrasi.
- [ ] Menyiapkan screenshot.
- [ ] Menyiapkan rekaman video cadangan.

### 7.2 Final Review

- [ ] Memastikan seluruh fitur utama berfungsi.
- [ ] Memastikan simulasi DFA benar.
- [ ] Memastikan riwayat tersimpan.
- [ ] Memastikan dashboard benar.
- [ ] Memastikan monitoring workflow tersedia.
- [ ] Memastikan pengujian selesai.
- [ ] Memastikan dokumentasi selesai.
- [ ] Memastikan laporan PDF selesai.

**Deliverable:**
- Aplikasi siap presentasi.
- Skenario demonstrasi.
- Materi pendukung presentasi.

---

## 11. Definition of Done

Sebuah task dianggap selesai apabila:

1. Implementasi sesuai requirement.
2. Tidak menyebabkan regresi pada fitur lain.
3. Pengujian yang relevan telah dijalankan.
4. Tidak terdapat error kritis yang belum diselesaikan.
5. Dokumentasi diperbarui jika diperlukan.
6. Hasil pekerjaan dapat diperiksa.

Sebuah phase dianggap selesai setelah seluruh task wajib di dalamnya selesai atau memiliki pengecualian yang telah disetujui.

---

## 12. Milestone

| Milestone | Kriteria |
|---|---|
| M0 — Technical Feasibility | Seluruh teknologi utama berhasil diverifikasi |
| M1 — Foundation Ready | Repository dan frontend dasar siap |
| M2 — DFA Ready | DFA Engine dan trace berfungsi |
| M3 — Backend Ready | API, autentikasi, dan persistence berfungsi |
| M4 — MVP Ready | Fitur frontend utama selesai |
| M5 — Tested | Pengujian dan evaluasi selesai |
| M6 — Documented | Dokumentasi dan laporan selesai |
| M7 — Presentation Ready | Seluruh kebutuhan demonstrasi siap |

---

## 13. Catatan Pengelolaan Task

- Task harus diperbarui sesuai progres aktual.
- Jangan menandai task sebagai DONE hanya karena kode telah dibuat.
- Technical spike wajib diselesaikan sebelum mengunci implementasi teknis.
- Jika hasil eksperimen mengharuskan perubahan arsitektur, perbarui `architecture.md` dan dokumen terkait.
- Perubahan requirement harus dicatat pada PRD.
- Prioritaskan fungsi DFA dan integrasi n8n sebelum fitur tambahan.

Dokumen ini menjadi daftar kerja utama pengembangan DFA-NIM dan diperbarui seiring kemajuan proyek.
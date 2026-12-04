# Project Task Breakdown
# DFA-NIM

| Informasi | Detail |
|---|---|
| Proyek | DFA-NIM |
| Versi | 1.0 |
| Status | Planning |
| Referensi | `docs/prd.md` |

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
| Data Tables | Fitur ada, 4 tabel dibuat, kolom kustom belum lengkap |

**Catatan/risiko:**

- Scaffold Vite+TS di root repo adalah bagian awal Phase 1.2; Tailwind, React Router, Context, dan Vite proxy belum dipasang (menunggu Phase 1.2).
- npm registry masih `http://registry.npmjs.org/` (warning TLS dari npm). Install berhasil, tapi sebaiknya diganti `https://`.
- Kolom kustom Data Tables belum lengkap; verifikasi penuh ditunda ke 0.4.


### 0.2 Vite Proxy Verification

- [x] Membuat endpoint uji pada n8n Cloud. — workflow `SPIKE-proxy` (`xfA3YDNT8ptyyRgI`), Published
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
- `spike-proxy.html` dihapus setelah verifikasi; workflow n8n `SPIKE-proxy` dipertahankan untuk 0.5.
- MCP instance-level aktif; `SPIKE-proxy` sudah `availableInMCP`, sehingga workflow dapat dikelola lewat MCP.


### 0.3 n8n Crypto Verification

- [ ] Menguji ketersediaan modul crypto pada Code node.
- [ ] Menguji pembuatan random salt.
- [ ] Menguji fungsi scrypt.
- [ ] Menguji verifikasi password.
- [ ] Memastikan parameter hash dan salt dapat disimpan dan dibaca kembali.

### 0.4 Data Tables Verification

- [ ] Membuat tabel percobaan.
- [ ] Menguji operasi insert.
- [ ] Menguji operasi read.
- [ ] Menguji filtering.
- [ ] Menguji update.
- [ ] Menguji delete.
- [ ] Memeriksa native row ID.
- [ ] Menguji mekanisme cursor pagination.
- [ ] Memeriksa perilaku ketika data berubah selama proses pembacaan.

### 0.5 Workflow Reliability Verification

- [ ] Menguji pemanggilan sub-workflow.
- [ ] Menguji Respond to Webhook.
- [ ] Menguji HTTP status code.
- [ ] Menguji Error Trigger.
- [ ] Memastikan kegagalan workflow dapat dicatat ke monitoring.
- [ ] Menguji retry request menggunakan request_id yang sama.
- [ ] Menguji dua request identik yang dikirim hampir bersamaan.

### 0.6 Technical Spike Review

- [ ] Mencatat hasil setiap eksperimen.
- [ ] Mencatat keterbatasan yang ditemukan.
- [ ] Menentukan penyesuaian arsitektur jika diperlukan.
- [ ] Menyetujui fondasi teknis sebelum melanjutkan.

**Deliverable:**
- Hasil verifikasi teknis.
- Daftar risiko dan batasan aktual.
- Keputusan teknis final untuk implementasi.

---

## 4. Phase 1 — Project Foundation

**Tujuan:** Menyiapkan fondasi repository dan dokumentasi.

### 1.1 Repository

- [ ] Membuat repository proyek.
- [ ] Menyiapkan struktur folder.
- [ ] Membuat `.gitignore`.
- [ ] Membuat `README.md` awal.
- [ ] Menginisialisasi Git.
- [ ] Membuat initial commit.

### 1.2 Frontend Foundation

- [ ] Membuat proyek React menggunakan Vite.
- [ ] Mengaktifkan TypeScript.
- [ ] Mengonfigurasi Tailwind CSS.
- [ ] Memasang React Router.
- [ ] Menyiapkan Context API.
- [ ] Menyiapkan struktur feature-based.
- [ ] Mengonfigurasi Vite proxy.
- [ ] Menguji frontend dan proxy.

### 1.3 Design Foundation

- [ ] Menentukan design tokens.
- [ ] Menentukan warna utama.
- [ ] Menentukan tipografi.
- [ ] Menentukan border dan shadow.
- [ ] Menentukan komponen dasar.
- [ ] Memeriksa responsivitas awal.

**Deliverable:**
- Repository awal.
- Frontend dapat dijalankan.
- Fondasi styling dan routing tersedia.

---

## 5. Phase 2 — DFA Engine

**Tujuan:** Membangun implementasi DFA sebagai mesin validasi utama.

### 2.1 Formal Model

- [ ] Menetapkan definisi formal DFA.
- [ ] Menetapkan himpunan state.
- [ ] Menetapkan alfabet input implementasi.
- [ ] Menetapkan initial state.
- [ ] Menetapkan accepting state.
- [ ] Menetapkan dead state.
- [ ] Menetapkan fungsi transisi.
- [ ] Memeriksa konsistensi formal dan implementasi.

### 2.2 DFA Workflow

- [ ] Membuat workflow DFA Engine.
- [ ] Menerima input mentah.
- [ ] Memproses karakter secara berurutan.
- [ ] Memproses digit ASCII.
- [ ] Menangani karakter non-digit.
- [ ] Menangani karakter tambahan.
- [ ] Menghasilkan state akhir.
- [ ] Menghasilkan status Accepted atau Rejected.
- [ ] Menghasilkan rejection reason.
- [ ] Menghasilkan transition trace.
- [ ] Mengukur DFA runtime.

### 2.3 DFA Testing

- [ ] Menguji input valid 13 digit.
- [ ] Menguji input kurang dari 13 digit.
- [ ] Menguji input lebih dari 13 digit.
- [ ] Menguji input dengan huruf.
- [ ] Menguji input dengan simbol.
- [ ] Menguji input dengan spasi.
- [ ] Menguji input kosong.
- [ ] Menguji leading zero.
- [ ] Menguji dead state.
- [ ] Menguji karakter Unicode non-digit.
- [ ] Memastikan trace sesuai urutan input.

**Deliverable:**
- DFA Engine pada n8n.
- Hasil validasi dan trace.
- Hasil pengujian DFA.

---

## 6. Phase 3 — Backend Workflow and Persistence

**Tujuan:** Menyiapkan API, session, autentikasi, dan penyimpanan.

### 3.1 Data Tables

- [ ] Membuat `validation_history`.
- [ ] Membuat `anonymous_sessions`.
- [ ] Membuat `lecturer_accounts`.
- [ ] Membuat `workflow_monitoring`.
- [ ] Menguji operasi CRUD.
- [ ] Menentukan strategi cursor pagination.

### 3.2 Student Session

- [ ] Membuat workflow session initialization.
- [ ] Menghasilkan token acak.
- [ ] Menyimpan hash token.
- [ ] Mengatur masa berlaku 30 hari.
- [ ] Memvalidasi session pada setiap request.
- [ ] Menangani session kedaluwarsa.
- [ ] Membatasi akses berdasarkan session ownership.

### 3.3 Lecturer Authentication

- [ ] Menyiapkan akun awal dosen.
- [ ] Membuat password hash menggunakan scrypt.
- [ ] Menyimpan salt dan parameter hash.
- [ ] Membuat workflow login.
- [ ] Membuat token session dosen.
- [ ] Menyimpan hash token.
- [ ] Mengatur masa berlaku satu jam.
- [ ] Membatalkan session lama saat login baru.
- [ ] Membuat workflow logout.
- [ ] Membuat workflow ganti password.
- [ ] Menguji autentikasi dan otorisasi.

### 3.4 Validation API

- [ ] Membuat webhook validasi.
- [ ] Mengintegrasikan DFA Engine.
- [ ] Mengintegrasikan Student Session Guard.
- [ ] Menyimpan hasil validasi.
- [ ] Menambahkan request_id.
- [ ] Menangani retry request.
- [ ] Menangani rate limit.
- [ ] Mengembalikan JSON response.
- [ ] Mengatur HTTP status code.

### 3.5 History API

- [ ] Membuat API riwayat mahasiswa.
- [ ] Membuat API riwayat dosen.
- [ ] Membuat pencarian NIM.
- [ ] Membuat filter status.
- [ ] Membuat filter tanggal.
- [ ] Membuat filter session untuk dosen.
- [ ] Membuat cursor pagination.
- [ ] Membuat penghapusan satu record.
- [ ] Membuat penghapusan banyak record.
- [ ] Membuat penghapusan seluruh record oleh dosen.
- [ ] Memastikan otorisasi penghapusan.

### 3.6 Dashboard API

- [ ] Menghitung total validasi.
- [ ] Menghitung Accepted.
- [ ] Menghitung Rejected.
- [ ] Menghitung acceptance rate.
- [ ] Menghitung aktivitas terbaru.
- [ ] Menghitung aktivitas 30 hari.
- [ ] Memeriksa hasil setelah penghapusan data.

### 3.7 Monitoring API

- [ ] Membuat pencatatan eksekusi workflow.
- [ ] Membuat pencatatan kegagalan.
- [ ] Menghubungkan Error Trigger.
- [ ] Menyimpan ringkasan error.
- [ ] Menyediakan endpoint monitoring.
- [ ] Menguji pencatatan kegagalan.

### 3.8 Seed Data and Backup

- [ ] Membuat workflow seed data.
- [ ] Menambahkan penanda `demo_seed`.
- [ ] Memastikan seed dapat dijalankan ulang.
- [ ] Memastikan seed tidak menghapus data asli.
- [ ] Menguji ekspor Data Tables.
- [ ] Mendokumentasikan prosedur backup.

**Deliverable:**
- Workflow backend.
- API yang dapat digunakan frontend.
- Data Tables terintegrasi.
- Session dan autentikasi berjalan.

---

## 7. Phase 4 — Frontend Features

**Tujuan:** Mengembangkan antarmuka aplikasi berdasarkan PRD dan desain.

### 4.1 Shared Components

- [ ] Membuat layout utama.
- [ ] Membuat navigasi.
- [ ] Membuat sidebar.
- [ ] Membuat header.
- [ ] Membuat komponen button.
- [ ] Membuat komponen input.
- [ ] Membuat komponen card.
- [ ] Membuat komponen table.
- [ ] Membuat komponen modal.
- [ ] Membuat loading dan skeleton.
- [ ] Membuat error state.
- [ ] Membuat empty state.

### 4.2 Student Pages

- [ ] Membuat Landing Page.
- [ ] Membuat Student Dashboard.
- [ ] Membuat Validator.
- [ ] Membuat Manual Simulator.
- [ ] Membuat Automatic Simulator.
- [ ] Membuat DFA Visualization.
- [ ] Membuat Student History.
- [ ] Membuat Validation Detail.
- [ ] Membuat DFA Guide.

### 4.3 Lecturer Pages

- [ ] Membuat Lecturer Login.
- [ ] Membuat Lecturer Dashboard.
- [ ] Membuat Lecturer History.
- [ ] Membuat Validation Detail.
- [ ] Membuat Workflow Management.
- [ ] Membuat Settings.
- [ ] Membuat Change Password.

### 4.4 Frontend Integration

- [ ] Menghubungkan frontend dengan session API.
- [ ] Menghubungkan validator dengan n8n.
- [ ] Menghubungkan simulator dengan trace.
- [ ] Menghubungkan history dengan API.
- [ ] Menghubungkan dashboard dengan API.
- [ ] Menghubungkan login dosen dengan API.
- [ ] Menghubungkan monitoring dengan API.
- [ ] Menangani error jaringan.
- [ ] Menangani session kedaluwarsa.
- [ ] Menguji tampilan responsif.

**Deliverable:**
- Aplikasi frontend terintegrasi dengan n8n.

---

## 8. Phase 5 — Testing and Quality Assurance

**Tujuan:** Memastikan seluruh fitur dan proses validasi berjalan sesuai spesifikasi.

### 5.1 Functional Testing

- [ ] Menyusun test plan.
- [ ] Menyusun 15–20 test cases.
- [ ] Menguji input valid.
- [ ] Menguji input invalid.
- [ ] Menguji mode manual.
- [ ] Menguji mode otomatis.
- [ ] Menguji reset.
- [ ] Menguji Finish.
- [ ] Menguji history.
- [ ] Menguji dashboard.
- [ ] Menguji penghapusan data.

### 5.2 Authentication Testing

- [ ] Menguji login dosen.
- [ ] Menguji password salah.
- [ ] Menguji token kedaluwarsa.
- [ ] Menguji logout.
- [ ] Menguji invalidasi session lama.
- [ ] Menguji kepemilikan session mahasiswa.
- [ ] Menguji akses tanpa izin.

### 5.3 Integration Testing

- [ ] Menguji komunikasi frontend dan webhook.
- [ ] Menguji integrasi DFA Engine.
- [ ] Menguji integrasi Data Tables.
- [ ] Menguji request_id dan retry.
- [ ] Menguji error handling.
- [ ] Menguji rate limiting.
- [ ] Menguji monitoring workflow.

### 5.4 End-to-End Testing

- [ ] Mengatur Playwright.
- [ ] Menguji alur mahasiswa.
- [ ] Menguji alur validasi.
- [ ] Menguji alur simulasi.
- [ ] Menguji alur history.
- [ ] Menguji alur dosen.
- [ ] Menguji alur penghapusan data.
- [ ] Menguji browser Chrome.
- [ ] Menguji browser Edge.

### 5.5 Performance Testing

- [ ] Menguji input 1 karakter.
- [ ] Menguji input 5 karakter.
- [ ] Menguji input 13 karakter.
- [ ] Menguji input 20 karakter.
- [ ] Menguji input 50 karakter.
- [ ] Mengulang setiap pengujian 10 kali.
- [ ] Menghitung minimum.
- [ ] Menghitung maksimum.
- [ ] Menghitung rata-rata.
- [ ] Mengukur DFA runtime.
- [ ] Mengukur workflow duration.
- [ ] Mengukur client response time.
- [ ] Menguji lima pengguna bersamaan.
- [ ] Mencatat efek antrean n8n Cloud.

### 5.6 Quality Review

- [ ] Memeriksa konsistensi hasil DFA.
- [ ] Memeriksa keamanan akses data.
- [ ] Memeriksa error handling.
- [ ] Memeriksa responsivitas.
- [ ] Memperbaiki bug yang ditemukan.
- [ ] Menjalankan regression testing.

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
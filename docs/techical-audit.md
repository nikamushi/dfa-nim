# Technical Consistency Audit — DFA-NIM

## 1. Audit Overview

Audit ini memeriksa konsistensi antar dokumen perancangan DFA-NIM.

Dokumen yang diperiksa:

- PRD
- DESIGN
- DesignSystem
- Architecture
- ERD
- Use Case Diagram
- Class Diagram
- Activity Diagram
- Sequence Diagram
- State Machine Diagram
- Component Diagram
- Deployment Diagram

Tujuan audit:

1. Menemukan konflik antarspesifikasi.
2. Mengidentifikasi risiko implementasi.
3. Menentukan keputusan teknis yang perlu dikunci.
4. Mencegah kompleksitas yang tidak diperlukan.
5. Menyiapkan spesifikasi yang dapat langsung digunakan untuk implementasi.

## 2. Executive Summary

Hasil audit menunjukkan rancangan utama sudah konsisten, tetapi terdapat beberapa area yang perlu diperjelas.

| Area | Status | Priority |
|---|---|---|
| Aturan DFA | Perlu penyelarasan formal | Critical |
| Trace dan simulasi | Perlu penyelarasan alur | High |
| Idempotency | Risiko concurrency | High |
| Authentication | Perlu verifikasi teknis | High |
| Data Tables | Perlu technical spike | High |
| Pagination | Belum dipastikan | Medium |
| Workflow monitoring | Perlu penyelarasan pencatatan | Medium |
| UML notation | Perlu validasi sintaks | Medium |
| Vite proxy | Perlu pengujian aktual | High |
| Dokumentasi API | Belum dibuat | Pending |

## 3. Findings and Recommendations

### AUD-01 — Formal DFA Alphabet

**Severity:** Critical

**Finding:**

Definisi formal DFA menggunakan alfabet:

\[
\Sigma = \{0,1,\ldots,9\}
\]

Namun implementasi menerima string yang dapat mengandung huruf, spasi, atau karakter lain.

Karakter tersebut diarahkan ke dead state `qE`.

Secara formal, fungsi transisi DFA hanya didefinisikan untuk karakter yang termasuk alfabetnya.

**Recommendation:**

Pisahkan alfabet formal dan alfabet implementasi.

Alfabet formal:

\[
\Sigma = \{0,1,\ldots,9\}
\]

Alfabet implementasi:

\[
\Gamma = \text{himpunan karakter input yang dapat diterima}
\]

Kemudian definisikan:

\[
\delta(q_i,d)=q_{i+1}
\]

Untuk karakter non-digit:

\[
\delta(q_i,c)=q_E
\]

Untuk karakter tambahan setelah posisi ke-13:

\[
\delta(q_{13},c)=q_E
\]

Dead state:

\[
\delta(q_E,c)=q_E
\]

dengan \(d\) adalah ASCII digit dan \(c\) adalah karakter input yang tidak memenuhi aturan.

Bahasa yang diterima tetap:

\[
L=\{w\in\Sigma^* \mid |w|=13\}
\]

**Decision:** Gunakan pemisahan alfabet formal dan alfabet implementasi tersebut di seluruh dokumentasi.

### AUD-02 — DFA Trace dan Simulasi Frontend

**Severity:** High

**Finding:**

Backend menghasilkan trace lengkap, sedangkan frontend mengatur simulasi manual dan otomatis.

Namun beberapa diagram belum secara eksplisit membedakan:

- Waktu keputusan formal DFA.
- Waktu penyelesaian animasi.
- Waktu hasil ditampilkan kepada pengguna.

**Recommendation:**

Tetapkan alur berikut:

1. Backend menerima input.
2. DFA Engine memproses input.
3. DFA Engine menghasilkan status akhir dan trace.
4. Backend menyimpan hasil.
5. Backend mengirim hasil dan trace ke frontend.
6. Frontend menampilkan trace sesuai mode yang dipilih.
7. Status akhir ditampilkan ketika visualisasi selesai atau pengguna menekan Finish sesuai kondisi simulasi.

Keputusan formal DFA tidak boleh berubah karena interaksi UI.

Untuk input yang masuk `qE`, trace berhenti pada transisi menuju `qE`.

Untuk input yang berakhir di `q13`, DFA telah menerima input meskipun animasi belum selesai.

**Decision:** Backend merupakan satu-satunya sumber kebenaran. Frontend hanya mengontrol visualisasi.

### AUD-03 — Idempotency dan Request ID

**Severity:** High

**Finding:**

Architecture dan Sequence Diagram menggunakan `request_id` untuk mencegah duplikasi akibat retry.

Namun Data Tables tidak boleh diasumsikan memiliki unique constraint atau transaksi atomik.

Dua request bersamaan dapat membaca bahwa `request_id` belum tersedia, kemudian keduanya menyimpan record.

**Recommendation:**

Gunakan aturan:

- Setiap tindakan baru menghasilkan `request_id` baru.
- Retry tindakan yang sama menggunakan `request_id` sebelumnya.
- Backend memeriksa record berdasarkan `request_id`.
- Jika ditemukan, kembalikan hasil sebelumnya.
- Jika belum ditemukan, proses dan simpan hasil.

Tambahkan batasan dokumentasi:

Mekanisme ini merupakan best-effort idempotency dan belum menjamin exactly-once processing ketika terjadi request bersamaan.

Uji concurrency pada technical spike.

**Decision:** Pertahankan `request_id`, tetapi jangan mengklaim jaminan bebas duplikasi secara absolut.

### AUD-04 — Session Ownership

**Severity:** High

**Finding:**

Riwayat mahasiswa dihubungkan dengan sesi anonim.

Risiko muncul apabila frontend dapat mengirim ID record milik sesi lain.

**Recommendation:**

Setiap operasi membaca dan menghapus riwayat mahasiswa harus melakukan pemeriksaan berikut:

1. Verifikasi token sesi.
2. Temukan sesi berdasarkan hash token.
3. Pastikan sesi belum kedaluwarsa.
4. Ambil ID internal sesi.
5. Periksa kepemilikan record menggunakan ID internal tersebut.
6. Jalankan operasi hanya jika kepemilikan sesuai.

Jangan mempercayai `session_id` yang dikirim oleh browser.

**Decision:** `session_id` pada `validation_history` hanya ditentukan oleh backend berdasarkan sesi yang telah diverifikasi.

### AUD-05 — Lecturer Password Hashing

**Severity:** High

**Finding:**

Rancangan menggunakan scrypt melalui Node.js Crypto.

Namun ketersediaan API `crypto.scrypt` di Code node n8n Cloud perlu dibuktikan.

Jika tidak tersedia, implementasi autentikasi dosen dapat terhambat.

**Recommendation:**

Sebelum implementasi autentikasi:

1. Buat workflow pengujian terpisah.
2. Uji pembuatan salt.
3. Uji pembuatan password hash menggunakan scrypt.
4. Uji verifikasi password.
5. Pastikan hasil verifikasi benar dan salah dapat dibedakan.
6. Pastikan tidak ada password mentah yang disimpan.

Jangan mengganti scrypt dengan SHA-256 biasa untuk password.

**Decision:** Scrypt tetap menjadi pilihan desain sampai technical spike membuktikan kompatibilitasnya.

### AUD-06 — Anonymous Token Storage

**Severity:** Medium

**Finding:**

Token mahasiswa disimpan di `localStorage`, sedangkan token dosen disimpan di `sessionStorage`.

Keduanya dapat diakses oleh JavaScript yang berjalan pada origin aplikasi.

**Recommendation:**

- Token harus memiliki entropi tinggi.
- Token mentah hanya disimpan di browser.
- Backend hanya menyimpan hash token.
- Hindari rendering HTML tidak tepercaya.
- Jangan memasukkan token ke log.
- Jangan memasukkan token ke URL.
- Gunakan HTTPS untuk komunikasi dengan n8n Cloud.

Dokumentasikan bahwa penyimpanan browser memiliki risiko jika aplikasi terkena XSS.

**Decision:** Pertahankan mekanisme token yang sudah dirancang untuk demonstrator akademik.

### AUD-07 — Rate Limiting

**Severity:** Medium

**Finding:**

Rate limiting menggunakan counter pada Data Tables.

Operasi read-increment-write tidak dijamin atomik.

Permintaan bersamaan dapat menghasilkan perhitungan yang tidak akurat.

**Recommendation:**

Pertahankan batas awal 30 permintaan per sesi per menit dengan status best-effort.

Jangan menambahkan Redis atau database tambahan hanya untuk rate limiting pada ruang lingkup proyek ini.

Uji:

- 30 request dalam satu menit.
- Request ke-31.
- Reset counter setelah window berakhir.
- Beberapa request bersamaan.

**Decision:** Rate limiting merupakan perlindungan dasar, bukan keamanan production-grade.

### AUD-08 — Pagination

**Severity:** Medium

**Finding:**

Architecture dan ERD merencanakan pagination sebanyak 10 record per halaman.

Namun kemampuan filtering, sorting, dan cursor Data Tables harus diuji.

**Recommendation:**

Gunakan native row `id` sebagai urutan stabil dan keyset cursor. Jangan memakai timestamp sebagai cursor tunggal karena beberapa row dapat memiliki timestamp yang sama.

Cursor tidak menggantikan pemeriksaan kepemilikan; backend menggabungkan filter kepemilikan dan `id > last_id` pada setiap halaman.

Uji kondisi:

- Record baru ditambahkan.
- Record dihapus.
- Beberapa record memiliki timestamp sama.
- Pengguna berpindah halaman.

**Decision (disetujui Phase 0, 2026-12-05):** Ukuran halaman 10 record. Gunakan keyset pagination dengan native row `id`: `id > last_id`, urut `id ASC`, dan gabungkan filter kepemilikan dengan cursor memakai AND. API meneruskan `last_id` sebagai string opaque; frontend tidak menafsirkannya. `createdAt` bukan cursor karena timestamp dapat sama. Spike menguji penghapusan row di antara halaman dan tidak menemukan skip/duplikasi untuk row yang tersisa; snapshot konsisten tidak dijamin dan insert paralel belum diuji. Lihat `docs/n8n/data-tables.md` §10.

### AUD-09 — Workflow Monitoring

**Severity:** Medium

**Finding:**

Monitoring menggunakan pencatatan aktivitas workflow dan Error Trigger.

Belum ada kepastian bahwa semua kegagalan dapat dicatat dengan informasi execution ID, waktu mulai, waktu selesai, dan durasi yang lengkap.

**Recommendation:**

Pisahkan dua jenis pencatatan:

1. Log eksekusi berhasil.
2. Log kegagalan dari Error Trigger.

Simpan hanya informasi yang benar-benar tersedia.

Jika Error Trigger tidak menyediakan data tertentu, field tersebut boleh kosong.

Status aktif/nonaktif workflow tetap dikelola secara manual.

**Decision:** Monitoring merupakan monitoring berbasis catatan eksekusi, bukan observability real-time.

### AUD-10 — Vite Proxy

**Severity:** High

**Finding:**

Frontend menggunakan Vite proxy untuk meneruskan request ke n8n Cloud.

Konfigurasi konseptual belum membuktikan:

- Path rewrite sesuai webhook.
- Authorization header diteruskan.
- Request JSON diterima.
- Response status dan body diteruskan dengan benar.

**Recommendation:**

Buat satu webhook sederhana dan uji:

1. GET request.
2. POST JSON request.
3. Authorization header.
4. HTTP 401.
5. HTTP 429.
6. HTTP 500.

Periksa apakah browser menerima status dan response body sesuai dengan yang dikirim n8n.

**Decision:** Vite proxy tetap digunakan jika seluruh pengujian berhasil.

### AUD-11 — Sequence Diagram dan Workflow Separation

**Severity:** Medium

**Finding:**

Sequence Diagram menggambarkan Student API, Lecturer API, History API, dan Monitoring API.

Pembagian ini sudah konsisten dengan Architecture, tetapi operasi riwayat digunakan oleh lebih dari satu aktor.

**Recommendation:**

Pertahankan History API sebagai entry workflow terpisah.

Di dalamnya, gunakan pemeriksaan autentikasi sesuai jenis endpoint:

- Student history menggunakan Session Guard.
- Lecturer history menggunakan Lecturer Guard.

Jangan membuat satu guard generik yang mengabaikan perbedaan jenis identitas.

**Decision:** Pertahankan pemisahan Session Guard dan Lecturer Guard.

### AUD-12 — UML Diagram Notation

**Severity:** Medium

**Finding:**

Use Case Diagram saat ini menggunakan Mermaid flowchart.

Diagram tersebut dapat menggambarkan aktor dan fungsi, tetapi bukan notasi UML Use Case standar secara penuh.

**Recommendation:**

Gunakan diagram sebagai representasi konseptual selama dokumentasi Markdown.

Untuk laporan akhir, gambar ulang di Draw.io dengan:

- Actor stick figure.
- System boundary.
- Use case ellipse.
- Association.
- Include atau extend hanya jika relasinya benar-benar sesuai.

Periksa juga sintaks Mermaid untuk seluruh diagram sebelum digunakan dalam laporan.

**Decision:** Mermaid menjadi dokumentasi awal; Draw.io menjadi diagram presentasi akhir.

## 4. Cross-Document Consistency Rules

Aturan berikut wajib dipertahankan di seluruh dokumen:

| Topic | Canonical Decision |
|---|---|
| NIM length | Tepat 13 karakter |
| NIM alphabet | ASCII digit 0–9 |
| Leading zero | Diperbolehkan |
| Prefix validation | Tidak dilakukan |
| DFA initial state | q0 |
| DFA accepting state | q13 |
| DFA dead state | qE |
| Invalid character | Menuju qE |
| Extra character | Menuju qE |
| DFA execution | Backend n8n |
| Trace visualization | Frontend |
| Student authentication | Anonymous session |
| Lecturer authentication | Token-based |
| Student token storage | localStorage |
| Lecturer token storage | sessionStorage |
| Session expiry | 30 hari |
| Lecturer token expiry | 1 jam |
| Active lecturer session | Satu sesi aktif per akun |
| Persistence | n8n Data Tables |
| History pagination | 10 record |
| Rate limit | 30 request/session/minute |
| Timestamp | UTC |
| Display timezone | Asia/Makassar |
| Deployment | Local frontend + n8n Cloud |

## 5. Technical Spike Priority

Urutan pengujian yang direkomendasikan:

| Priority | Spike | Reason |
|---:|---|---|
| 1 | Vite proxy | Menentukan apakah komunikasi frontend-backend dapat berjalan |
| 2 | Data Tables CRUD | Menentukan kelayakan persistence |
| 3 | DFA Engine | Membuktikan algoritma utama |
| 4 | Scrypt | Menentukan kelayakan autentikasi dosen |
| 5 | Session token | Membuktikan mekanisme autentikasi |
| 6 | Sub-workflow | Membuktikan pembagian workflow |
| 7 | Error Trigger | Membuktikan monitoring kegagalan |
| 8 | Pagination | Membuktikan query riwayat |
| 9 | Idempotency | Mengukur risiko duplikasi |
| 10 | Rate limiting | Membuktikan pembatasan request |

## 6. Audit Exit Criteria

Audit dianggap selesai ketika:

- [ ] Definisi alfabet DFA diselaraskan.
- [ ] Perbedaan keputusan DFA dan visualisasi dijelaskan.
- [ ] Batasan idempotency didokumentasikan.
- [ ] Session ownership ditetapkan.
- [x] Kompatibilitas scrypt diuji. — n8n Cloud execution `47`; `scryptSync`, `randomBytes`, `createHash`, `timingSafeEqual` berhasil; detail di `docs/TASK.md` §3.3.
- [ ] Keterbatasan rate limiting dicatat.
- [ ] Strategi pagination diuji.
- [ ] Monitoring workflow diverifikasi.
- [ ] Vite proxy diuji.
- [ ] Semua diagram berhasil dirender.
- [ ] Dokumen PRD, Architecture, ERD, dan UML konsisten.

## 7. Final Audit Decision

Arsitektur DFA-NIM dapat dilanjutkan ke tahap spesifikasi API dan workflow dengan catatan bahwa technical spike wajib dilakukan sebelum implementasi penuh.

Tidak diperlukan penambahan:

- Express backend.
- PostgreSQL atau MySQL.
- Redis.
- Redux atau Zustand.
- Authentication provider eksternal.
- Deployment infrastructure tambahan.

Prinsip utama proyek tetap mempertahankan sistem yang sederhana, dapat diuji, dan cukup kuat untuk membuktikan penerapan DFA dalam workflow automation.

---

**Audit status:** Baseline desain dan technical verification Phase 0 selesai (2026-12-05); Phase 1 belum dimulai.
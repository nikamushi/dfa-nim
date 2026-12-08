# n8n Workflow Overview — DFA-NIM

## 1. Overview

DFA-NIM menggunakan n8n Cloud sebagai backend utama.

Backend menangani:

- HTTP webhook.
- Autentikasi dan otorisasi.
- Pemrosesan DFA.
- Penyimpanan riwayat.
- Pengambilan statistik.
- Monitoring workflow.
- Penanganan kegagalan.

Frontend React tidak menjalankan logika DFA. Frontend hanya mengirim input dan menampilkan hasil dari backend.

## 2. Workflow Architecture

```mermaid
flowchart TD
    FE[React Frontend]
    VP[Vite Proxy]
    SA[Student API Workflow]
    LA[Lecturer API Workflow]

    AUTH[Authentication Logic]
    DFA[DFA Engine]
    DATA[Data Tables]
    MON[Monitoring Logic]
    ERR[Error Trigger Workflow]

    FE --> VP
    VP --> SA
    VP --> LA

    SA --> AUTH
    SA --> DFA
    SA --> DATA

    LA --> AUTH
    LA --> DATA

    SA --> MON
    LA --> MON

    ERR --> DATA
```

Diagram menunjukkan hubungan logis. Implementasi dapat menggunakan sub-workflow n8n atau node dalam workflow utama sesuai kebutuhan.

## 3. Workflow Inventory

| Key | Workflow | Responsibility |
|---|---|---|
| WF-01 | Student API | Endpoint mahasiswa |
| WF-02 | Lecturer API | Endpoint dosen |
| WF-03 | DFA Engine | Memproses input menggunakan DFA |
| WF-04 | Shared Authentication | Verifikasi sesi dan token |
| WF-05 | Error Monitoring | Mencatat kegagalan workflow |
| WF-06 | Demo Seed | Menyiapkan data demonstrasi |

Workflow Monitoring juga menerima pencatatan eksekusi berhasil dari WF-01 dan WF-02.

Tidak perlu membuat workflow terpisah untuk setiap operasi CRUD.

## 4. WF-01 — Student API

### Responsibility

Menangani seluruh request mahasiswa.

### Supported Operations

| Operation | Method | Endpoint |
|---|---|---|
| Initialize Session | POST | `/api/session/init` |
| Dashboard | GET | `/api/student/dashboard` |
| Validate NIM | POST | `/api/validation` |
| History | GET | `/api/student/history` |
| History Detail | GET | `/api/student/history?id={record_id}` |
| Delete One | DELETE | `/api/student/history?id={record_id}` |
| Delete Selected | DELETE | `/api/student/history` |

### Processing Flow

```mermaid
flowchart TD
    A[Receive Webhook Request]
    B[Identify Operation]
    C{Session Required?}
    D[Initialize Anonymous Session]
    E[Verify Student Token]
    F{Token Valid?}
    G[Return Authentication Error]
    H[Execute Requested Operation]
    I[Record Execution Result]
    J[Return API Response]

    A --> B
    B --> C
    C -->|No| D
    C -->|Yes| E
    E --> F
    F -->|No| G
    F -->|Yes| H
    D --> I
    H --> I
    I --> J
```

### Rules

- Semua operasi mahasiswa selain inisialisasi sesi memerlukan token.
- Backend menentukan session ID berdasarkan token terverifikasi.
- Backend tidak mempercayai session ID dari browser.
- Operasi riwayat selalu dibatasi berdasarkan session ID.
- Validasi NIM memanggil WF-03.
- Setiap validasi berhasil diproses disimpan sebagai record baru.
- Hasil Rejected tetap disimpan sebagai hasil validasi.

### Current implementation status (2026-12-07)

WF-01 (`PoH2bODjVSsIycyy`) telah dipublikasikan dengan session-init, validation, history list/detail/delete, dan student dashboard. Validasi memanggil WF-04 untuk session guard/rate limit dan WF-03 untuk DFA; history memakai route statis `?id=` untuk detail/hapus satu dan memverifikasi ownership. Lecturer API, lecturer dashboard, monitoring, dan demo seed masih menunggu.

## 5. WF-02 — Lecturer API

### Responsibility

Menangani autentikasi dan operasi administratif dosen.

### Supported Operations

| Operation | Method | Endpoint |
|---|---|---|
| Login | POST | `/api/lecturer/login` |
| Logout | POST | `/api/lecturer/logout` |
| Dashboard | GET | `/api/lecturer/dashboard` |
| History | GET | `/api/lecturer/history` |
| History Detail | GET | `/api/lecturer/history?id={record_id}` |
| Delete One | DELETE | `/api/lecturer/history?id={record_id}` |
| Delete All | DELETE | `/api/lecturer/history` |
| Monitoring | GET | `/api/lecturer/monitoring` |
| Settings | GET | `/api/lecturer/settings` |
| Change Password | PATCH | `/api/lecturer/settings/password` |

### Processing Rules

- Login tidak memerlukan token.
- Operasi administratif lain memerlukan token dosen.
- Token diperiksa terhadap hash token aktif.
- Token kedaluwarsa ditolak.
- Dosen dapat melihat seluruh riwayat.
- Dosen dapat menghapus satu atau seluruh riwayat.
- Dashboard menghitung statistik dari data yang tersimpan.
- Perubahan password menginvalidasi sesi aktif.

### Current implementation status (2026-12-08)

WF-02 (`gtfrPHjp72iNKNxO`) telah dipublikasikan dengan login, logout, settings/profile, ganti password, dashboard, history list/detail/delete, dan monitoring. Login, password, history, delete, dan monitoring sudah diuji dengan akun sintetis yang dibersihkan sesudahnya. Akun dosen awal `dosen` diprovisioning dengan `scripts/bootstrap-lecturer.mjs` (scrypt, password di `.secrets/`, login 200) pada 2026-12-08.

## 6. WF-03 — DFA Engine

### Responsibility

Menjalankan proses validasi NIM menggunakan DFA.

### Input

```json
{
  "nim": "2411102441317"
}
```

### Output

```json
{
  "status": "Accepted",
  "final_state": "q13",
  "characters_read": 13,
  "rejection_reason": null,
  "trace": []
}
```

### Rules

- Hanya ASCII digit `0–9` yang dapat melanjutkan transisi normal.
- Panjang input harus tepat 13 karakter.
- Input tidak boleh di-trim atau dinormalisasi.
- Karakter non-digit membawa DFA ke qE.
- Karakter ke-14 membawa DFA ke qE.
- qE merupakan dead state.
- WF-03 menjadi satu-satunya sumber kebenaran hasil DFA.

Detail algoritma terdapat dalam `dfa-engine.md`.

## 7. WF-04 — Shared Authentication

### Responsibility

Menyediakan logika autentikasi yang digunakan oleh Student API dan Lecturer API.

### Student Authentication

1. Menerima Bearer token.
2. Menghitung hash token.
3. Mencari hash pada `anonymous_sessions`.
4. Memeriksa masa berlaku.
5. Mengembalikan session ID internal jika valid.

### Lecturer Authentication

1. Menerima Bearer token.
2. Menghitung hash token.
3. Membandingkan dengan hash token aktif pada akun dosen.
4. Memeriksa masa berlaku.
5. Mengizinkan operasi jika valid.

### Security Rules

- Jangan mengembalikan hash token kepada frontend.
- Jangan mencatat token mentah ke log.
- Jangan menerima session ID browser sebagai bukti kepemilikan.
- Jangan menyimpan password plaintext.
- Jangan menggunakan SHA-256 sebagai password hashing.

Kompatibilitas scrypt terbukti pada n8n Cloud (2026-12-07): `scryptSync`, `randomBytes`, `createHash`, dan `timingSafeEqual` berhasil. WF-04 (`Vv7k04GKQqTG7Cs2`) telah dipublikasikan sebagai sub-workflow; batas scrypt `N=16384, r=8, p=1`, key 64 byte, salt 16 byte. Execution payload sukses, gagal, manual, dan progres node tidak disimpan untuk mencegah password/token tersimpan di history. Endpoint WF-01/WF-02 sudah selesai; akun dosen awal diprovisioning lewat `scripts/bootstrap-lecturer.mjs` pada 2026-12-08.

## 8. WF-05 — Error Monitoring

### Responsibility

Mencatat status eksekusi workflow dan kegagalannya.

### Successful Execution

Student API dan Lecturer API mencatat:

- Workflow key.
- Execution ID jika tersedia.
- Status.
- Waktu mulai.
- Waktu selesai.
- Durasi.
- Ringkasan hasil.

### Failed Execution

Error Trigger workflow menangani kegagalan yang ditangkap oleh mekanisme error workflow n8n.

Data yang dicatat:

- Workflow key.
- Execution ID jika tersedia.
- Waktu kegagalan.
- Status.
- Ringkasan error.

### Monitoring Limitations

- Monitoring bergantung pada keberhasilan pencatatan.
- Kegagalan sebelum pencatatan dapat menghasilkan data tidak lengkap.
- Error Trigger perlu diuji pada n8n Cloud.
- Status active/inactive dikelola manual.
- Tidak menggunakan n8n API untuk memeriksa status workflow secara real-time.
- Data monitoring tidak menjamin seluruh kegagalan tercatat.

### Current implementation status (2026-12-08)

WF-05 (`sX3HdZg6N2PIan7P`) telah dipublikasikan dan dipasang sebagai Error Workflow pada WF-01/02/03/04/06. Error Trigger menormalisasi payload, meredaksi password/token/Bearer, dan menulis record `ERROR` ke `workflow_monitoring`. Pencatatan `SUCCESS` dilakukan di WF-01 dan WF-02: setiap webhook menandai `started_at` di execution custom data dan setiap node `Respond` berlanjut ke `Log Successful Execution` → `Insert Success Monitoring` (setelah respons terkirim). `GET /api/lecturer/monitoring` di WF-02 mengelompokkan record per workflow dan mengembalikan riwayat kegagalan terbaru.

## 9. WF-06 — Demo Seed

### Responsibility

Menyiapkan data demonstrasi untuk presentasi dan pengujian.

### Seed Data

- Contoh validasi Accepted.
- Contoh validasi Rejected.
- Contoh aktivitas workflow.

### Rules

1. Seed hanya mengisi `validation_history` dan `workflow_monitoring`.
2. Setiap record seed memiliki `record_source = demo_seed`.
3. Workflow dapat dijalankan ulang.
4. Sebelum memasukkan seed baru, workflow menghapus data seed sebelumnya.
5. Workflow tidak menghapus record pengguna asli.
6. Workflow tidak membuat akun dosen.
7. Workflow tidak membuat sesi anonim.

### Idempotency

Menjalankan WF-06 berulang kali tidak boleh menambah salinan seed yang sama.

Penghapusan seed hanya boleh menggunakan penanda `record_source`.

### Current implementation status (2026-12-08)

WF-06 (`cOa6oRhwnoSm4Ofw`) tersedia dengan Manual Trigger dan tanpa endpoint publik. Workflow memvalidasi sesi demo, menghapus hanya baris `demo_seed`, memanggil WF-03 untuk setiap NIM sintetis, lalu menulis 16 record validasi dan 7 record monitoring demo. Uji seed ganda, data asli yang dipertahankan, dan pembersihan tabel sudah lulus. WF-06 dijalankan manual dari n8n; bukan workflow aktif produksi.

## 10. Data Tables Integration

Empat tabel utama:

| Table | Used By |
|---|---|
| `validation_history` | Student API, Lecturer API, Demo Seed |
| `anonymous_sessions` | Student API, Shared Authentication |
| `lecturer_accounts` | Lecturer API, Shared Authentication |
| `workflow_monitoring` | Student API, Lecturer API, Error Monitoring, Demo Seed |

Semua operasi Data Tables harus memeriksa hasil operasi sebelum mengembalikan response sukses.

Jangan menganggap operasi penyimpanan berhasil hanya karena node sebelumnya selesai.

## 11. Error Handling Strategy

| Condition | Backend Action |
|---|---|
| Invalid request | Return HTTP 400 |
| Invalid token | Return HTTP 401 |
| Forbidden operation | Return HTTP 403 |
| Record missing | Return HTTP 404 |
| Rate limit exceeded | Return HTTP 429 |
| Data Tables failure | Return HTTP 500 |
| n8n unavailable | Frontend handles HTTP 503 or network failure |

Ketentuan:

- Gunakan format error dari `docs/api/error-codes.md`.
- Jangan mengirim stack trace kepada frontend.
- Jangan menyimpan validasi yang belum selesai sebagai hasil Accepted atau Rejected.
- Input tetap dipertahankan frontend ketika request gagal.
- Retry menggunakan request ID yang sama.

## 12. Execution Logging

Setiap request utama dapat mencatat:

```json
{
  "workflow_key": "student_api",
  "execution_id": "execution-id",
  "status": "success",
  "started_at": "2026-11-30T06:30:00.000Z",
  "finished_at": "2026-11-30T06:30:00.120Z",
  "duration_ms": 120
}
```

Data ini digunakan untuk halaman Workflow Monitoring.

Jangan menyimpan:

- Password.
- Token mentah.
- Authorization header.
- Credential.
- Informasi sensitif yang tidak diperlukan.

## 13. Workflow Development Order

Urutan implementasi:

1. WF-03 DFA Engine.
2. WF-04 Shared Authentication.
3. WF-01 Student API.
4. WF-02 Lecturer API.
5. WF-05 Error Monitoring.
6. WF-06 Demo Seed.

DFA Engine dibuat lebih awal karena menjadi inti demonstrasi akademik.

Shared Authentication diuji sebelum endpoint yang memerlukannya dikembangkan.

## 14. Technical Verification Checklist

- [ ] Webhook dapat menerima request dari Vite proxy.
- [ ] HTTP method diteruskan dengan benar.
- [ ] JSON body diterima dengan benar.
- [ ] Authorization header diteruskan dengan benar.
- [ ] HTTP status dan response body diteruskan dengan benar.
- [ ] Sub-workflow dapat dipanggil.
- [ ] DFA Engine menghasilkan trace yang benar.
- [ ] Data Tables dapat melakukan operasi yang dibutuhkan.
- [ ] Error Trigger dapat mencatat kegagalan.
- [ ] Demo Seed aman dijalankan ulang.
- [ ] Tidak ada credential dalam workflow export.
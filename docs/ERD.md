# Entity Relationship Diagram — DFA-NIM

## 1. Overview

Dokumen ini menjelaskan struktur data dan hubungan antarentitas pada DFA-NIM.

Penyimpanan menggunakan n8n Data Tables. Oleh karena itu, ERD ini menggambarkan **hubungan data secara logis**, bukan skema database relasional dengan foreign key dan constraint SQL.

Setiap Data Table memiliki native row ID yang digunakan sebagai identitas record.

## 2. Data Tables

Sistem menggunakan empat Data Tables:

| No. | Table Name | Description |
|---:|---|---|
| 1 | `anonymous_sessions` | Menyimpan sesi anonim mahasiswa |
| 2 | `validation_history` | Menyimpan hasil validasi NIM |
| 3 | `lecturer_accounts` | Menyimpan akun dan sesi dosen |
| 4 | `workflow_monitoring` | Menyimpan informasi monitoring workflow |

## 3. ERD Diagram

```mermaid
erDiagram
    ANONYMOUS_SESSIONS ||--o{ VALIDATION_HISTORY : owns

    ANONYMOUS_SESSIONS {
        string id PK
        string token_hash
        datetime created_at
        datetime expires_at
        int rate_limit_count
        datetime rate_limit_window_start
    }

    VALIDATION_HISTORY {
        string id PK
        string session_id FK
        string nim
        string status
        datetime timestamp
        string rejection_reason
        string trace_json
        float dfa_runtime_ms
        float workflow_duration_ms
        string request_id
        string record_source
    }

    LECTURER_ACCOUNTS {
        string id PK
        string username
        string password_hash
        string password_salt
        string active_token_hash
        datetime token_expires_at
        string display_name
    }

    WORKFLOW_MONITORING {
        string id PK
        string workflow_key
        string workflow_name
        string execution_id
        string status
        datetime started_at
        datetime finished_at
        float duration_ms
        string error_message
        datetime recorded_at
        string record_source
    }
```

**Catatan diagram:**

- `id` merupakan native row ID dari n8n Data Tables.
- `session_id` pada `validation_history` merujuk secara logis ke native row ID pada `anonymous_sessions`.
- Relasi tidak berarti n8n Data Tables menerapkan foreign key secara otomatis.
- `lecturer_accounts` dan `workflow_monitoring` berdiri sendiri dalam model data.
- Sistem menggunakan satu akun dosen awal dan satu token dosen aktif.

## 4. Entity Definitions

### 4.1 Anonymous Sessions

**Table:** `anonymous_sessions`

Menyimpan informasi sesi anonim yang digunakan mahasiswa untuk mengakses aplikasi tanpa login.

| Attribute | Type | Description |
|---|---|---|
| `id` | Native row ID | Identitas internal sesi |
| `token_hash` | String | Hash token sesi |
| `created_at` | Datetime | Waktu pembuatan sesi |
| `expires_at` | Datetime | Waktu kedaluwarsa sesi |
| `rate_limit_count` | Integer | Counter permintaan dalam window aktif |
| `rate_limit_window_start` | Datetime | Awal window rate limit |

Ketentuan:

- Token mentah dibuat oleh backend.
- Browser menyimpan token mentah di `localStorage`.
- Backend menyimpan hash token.
- Masa berlaku sesi adalah 30 hari.
- Setiap operasi mahasiswa harus memverifikasi token.
- Riwayat validasi tetap disimpan setelah sesi kedaluwarsa.

`rate_limit_count` dan `rate_limit_window_start` merupakan rancangan awal. Jika implementasi membutuhkan lebih dari satu window atau mekanisme counter yang berbeda, struktur dapat disesuaikan setelah technical spike.

### 4.2 Validation History

**Table:** `validation_history`

Menyimpan seluruh percobaan validasi NIM.

| Attribute | Type | Description |
|---|---|---|
| `id` | Native row ID | Identitas record validasi |
| `session_id` | String | ID internal sesi anonim |
| `nim` | String | NIM yang divalidasi |
| `status` | String | Accepted atau Rejected |
| `timestamp` | Datetime | Waktu validasi dalam UTC |
| `rejection_reason` | String | Alasan penolakan jika Rejected |
| `trace_json` | String | Trace DFA dalam format JSON string |
| `dfa_runtime_ms` | Number | Waktu eksekusi DFA |
| `workflow_duration_ms` | Number | Durasi keseluruhan workflow |
| `request_id` | String | Identitas unik logis untuk satu tindakan validasi |
| `record_source` | String | Sumber record, misalnya `user` atau `demo_seed` |

Ketentuan:

- Setiap tindakan validasi baru menghasilkan record baru.
- NIM duplikat tetap diperbolehkan.
- `request_id` digunakan untuk menangani retry.
- `session_id` menghubungkan record dengan sesi anonim.
- Record tidak menyimpan token sesi mentah.
- Trace disimpan sebagai JSON string, bukan diasumsikan sebagai tipe JSON native.
- Riwayat disimpan sampai dihapus oleh pengguna yang memiliki izin.

Contoh struktur `trace_json`:

```json
[
  {
    "position": 1,
    "character": "2",
    "from_state": "q0",
    "to_state": "q1"
  },
  {
    "position": 2,
    "character": "4",
    "from_state": "q1",
    "to_state": "q2"
  }
]
```

Contoh di atas hanya menunjukkan bentuk data. Trace aktual harus mengikuti output DFA Engine.

### 4.3 Lecturer Accounts

**Table:** `lecturer_accounts`

Menyimpan akun dosen dan informasi sesi autentikasi aktif.

| Attribute | Type | Description |
|---|---|---|
| `id` | Native row ID | Identitas akun |
| `username` | String | Username dosen |
| `password_hash` | String | Hash password |
| `password_salt` | String | Salt password |
| `active_token_hash` | String | Hash token sesi aktif |
| `token_expires_at` | Datetime | Waktu kedaluwarsa token |
| `display_name` | String | Nama tampilan dosen |

Ketentuan:

- Akun awal dibuat melalui proses setup.
- Tidak tersedia registrasi dosen.
- Password tidak boleh disimpan dalam bentuk plaintext.
- Hash password menggunakan scrypt dengan salt acak.
- Kompatibilitas scrypt di n8n Cloud harus diuji.
- Token mentah hanya disimpan di `sessionStorage` browser.
- Backend hanya menyimpan hash token.
- Login baru menggantikan token aktif sebelumnya.
- Logout menghapus token aktif dari record akun.

Rancangan ini menggunakan satu record akun dosen dengan satu sesi aktif.

### 4.4 Workflow Monitoring

**Table:** `workflow_monitoring`

Menyimpan aktivitas eksekusi workflow untuk kebutuhan monitoring.

| Attribute | Type | Description |
|---|---|---|
| `id` | Native row ID | Identitas record monitoring |
| `workflow_key` | String | Identitas logis workflow |
| `workflow_name` | String | Nama tampilan workflow |
| `execution_id` | String | ID eksekusi jika tersedia |
| `status` | String | Status eksekusi: `SUCCESS` atau `ERROR` |
| `started_at` | Datetime | Waktu mulai |
| `finished_at` | Datetime | Waktu selesai |
| `duration_ms` | Number | Durasi eksekusi |
| `error_message` | String | Ringkasan kesalahan jika gagal, aman untuk ditampilkan |
| `recorded_at` | Datetime | Waktu pencatatan record |
| `record_source` | String | `real` atau `demo_seed` |

Ketentuan:

- Workflow mencatat aktivitas eksekusi.
- Error Trigger digunakan untuk mencatat kegagalan.
- Detail error yang disimpan harus berupa ringkasan yang aman.
- Status aktif/nonaktif workflow dikelola secara manual.
- Monitoring tidak bergantung pada n8n API.
- `workflow_key` merupakan identitas logis, bukan foreign key.

## 5. Relationships

### 5.1 Anonymous Sessions to Validation History

Relasi:

**One-to-Many (1:N)**

Satu sesi anonim dapat memiliki banyak record validasi.

Satu record validasi mahasiswa hanya dimiliki oleh satu sesi anonim.

Contoh:

```text
anonymous_sessions
    id: session-001
        |
        | 1:N
        |
validation_history
    id: record-001
    session_id: session-001

    id: record-002
    session_id: session-001

    id: record-003
    session_id: session-001
```

Pemeriksaan kepemilikan harus dilakukan oleh backend.

Mahasiswa hanya dapat melihat atau menghapus record yang `session_id`-nya cocok dengan sesi yang telah diverifikasi.

### 5.2 Lecturer Accounts

`lecturer_accounts` tidak memiliki relasi langsung dengan `validation_history`.

Dosen memperoleh akses administratif melalui autentikasi dan otorisasi, bukan dengan menjadi pemilik record validasi.

### 5.3 Workflow Monitoring

`workflow_monitoring` tidak memiliki relasi langsung dengan tabel validasi atau sesi.

`workflow_key` digunakan untuk mengelompokkan catatan berdasarkan workflow.

## 6. Data Integrity Rules

| Rule ID | Rule | Description |
|---|---|---|
| DI-01 | Unique Native ID | Setiap record memiliki native row ID |
| DI-02 | Session Ownership | Record mahasiswa terhubung dengan sesi internal |
| DI-03 | Valid Status | Status hanya Accepted atau Rejected |
| DI-04 | Raw NIM | NIM disimpan sesuai input asli |
| DI-05 | Request Identity | Retry menggunakan `request_id` yang sama |
| DI-06 | No Raw Token | Token mentah tidak disimpan di Data Tables |
| DI-07 | No Plain Password | Password tidak disimpan sebagai plaintext |
| DI-08 | UTC Timestamp | Timestamp disimpan dalam UTC |
| DI-09 | Trace Consistency | Trace berasal dari DFA Engine |
| DI-10 | Seed Isolation | Data demo dapat dibedakan melalui `record_source` |

Aturan integritas harus ditegakkan oleh workflow karena Data Tables tidak boleh diasumsikan memiliki constraint relasional seperti database SQL.

## 7. Data Lifecycle

### 7.1 Anonymous Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Created
    Created --> Active
    Active --> Expired: 30 days elapsed
    Expired --> NewSession: User opens application
    NewSession --> Active
```

Sesi baru tidak mengambil alih kepemilikan riwayat sesi sebelumnya.

### 7.2 Validation History Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Submitted
    Submitted --> Processed
    Processed --> Stored
    Stored --> Deleted: Authorized deletion
    Deleted --> [*]
```

Jika workflow gagal sebelum validasi selesai, permintaan tersebut tidak boleh disimpan sebagai hasil validasi yang berhasil diproses.

### 7.3 Lecturer Session Lifecycle

```mermaid
stateDiagram-v2
    [*] --> LoggedOut
    LoggedOut --> Active: Successful login
    Active --> LoggedOut: Logout
    Active --> Expired: One hour elapsed
    Expired --> LoggedOut
    Active --> Active: New login replaces previous token
```

Token yang lama tidak boleh tetap dapat digunakan setelah login baru menggantikan token aktif.

## 8. Seed Data Rules

Seed data digunakan untuk kebutuhan demonstrasi dan pengujian.

Seed hanya ditambahkan ke:

- `validation_history`
- `workflow_monitoring`

Ketentuan:

1. Seed record memiliki `record_source = demo_seed`.
2. Workflow seed dapat dijalankan ulang.
3. Saat dijalankan ulang, workflow hanya menghapus atau mengganti data seed sebelumnya.
4. Data validasi pengguna tidak boleh ikut terhapus.
5. Seed tidak membuat akun dosen.
6. Seed tidak membuat sesi anonim.

## 9. Pagination and Query Considerations

Riwayat menggunakan pagination sebanyak 10 record per halaman.

Technical spike membuktikan operasi filter/sort/cursor dan menunjukkan penghapusan row yang sudah dibaca tidak melewatkan row tersisa. Data Tables tidak menyediakan snapshot konsisten lintas halaman; perilaku insert paralel saat membaca belum diuji. `createdAt` tidak cukup sebagai cursor karena nilainya dapat sama.

**Strategi yang disetujui (Phase 0, 2026-12-05):** keyset pagination berdasarkan native row ID: `id > last_id`, urut `id ASC`, 10 record per halaman. Backend menerapkan filter kepemilikan pada setiap halaman dan mengirim cursor sebagai string opaque; frontend tidak mengurai cursor.

## 10. Data Retention

| Data | Retention |
|---|---|
| Validation history | Sampai dihapus oleh pengguna berwenang |
| Anonymous sessions | Tidak ditentukan untuk auto-delete |
| Lecturer account | Selama aplikasi digunakan |
| Workflow monitoring | Sampai dihapus melalui pengelolaan data |

Kedaluwarsa sesi tidak otomatis menghapus riwayat validasi.

Backup dilakukan secara manual melalui ekspor Data Tables.

## 11. ERD Validation Checklist

- [ ] Empat Data Tables telah dibuat.
- [ ] Setiap tabel menggunakan native row ID.
- [ ] `validation_history.session_id` merujuk ke ID internal sesi.
- [ ] Tidak ada token mentah di Data Tables.
- [ ] Tidak ada password plaintext.
- [ ] Trace DFA tersimpan sebagai JSON string.
- [ ] `request_id` digunakan untuk retry.
- [ ] Seed data dapat dipisahkan dari data pengguna.
- [ ] Operasi penghapusan memeriksa otorisasi.
- [ ] Pagination diuji pada Data Tables aktual.

---

**Status dokumen:** Logical ERD baseline.

ERD ini menjadi dasar pembuatan Data Tables di n8n. Tipe field dan kemampuan query final perlu disesuaikan dengan fitur Data Tables yang tersedia pada akun n8n Cloud.
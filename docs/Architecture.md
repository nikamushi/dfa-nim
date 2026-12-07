# Architecture — DFA-NIM

## 1. Overview

DFA-NIM menggunakan arsitektur web client dengan workflow automation sebagai backend.

Aplikasi terdiri dari tiga bagian utama:

1. **Frontend:** React, TypeScript, Vite, dan Tailwind CSS.
2. **Backend:** n8n Cloud untuk API, validasi DFA, autentikasi, dan pengelolaan data.
3. **Persistence:** n8n Data Tables untuk menyimpan riwayat validasi, sesi pengguna, akun dosen, dan monitoring workflow.

Frontend dijalankan secara lokal melalui Vite development server, sedangkan backend menggunakan n8n Cloud.

Tidak ada backend Express atau server aplikasi tambahan.

## 2. Architectural Goals

Arsitektur dirancang untuk:

- Memisahkan antarmuka pengguna dari proses validasi DFA.
- Menjadikan n8n sebagai satu-satunya tempat eksekusi DFA.
- Menyimpan seluruh riwayat validasi secara terpusat.
- Memisahkan akses mahasiswa dan dosen.
- Memudahkan pengujian setiap workflow.
- Mempertahankan kesederhanaan implementasi untuk kebutuhan demonstrasi akademik.

## 3. High-Level Architecture

```mermaid
flowchart TD
    U[User]
    B[Browser]
    FE[React + TypeScript]
    VP[Vite Development Proxy]
    N8N[n8n Cloud]
    API[API Entry Workflows]
    SUB[Shared Sub-workflows]
    DFA[DFA Engine]
    GUARD[Session and Lecturer Guards]
    DATA[n8n Data Tables]
    ERR[Error Trigger Workflow]

    U --> B
    B --> FE
    FE --> VP
    VP --> API

    API --> SUB
    SUB --> DFA
    SUB --> GUARD
    SUB --> DATA

    API --> DATA
    N8N -. execution errors .-> ERR
    ERR --> DATA
```

### 3.1 Request Flow

1. Pengguna berinteraksi dengan aplikasi melalui browser.
2. React mengirim permintaan ke endpoint lokal `/api/...`.
3. Vite meneruskan permintaan ke webhook n8n Cloud.
4. Workflow API memeriksa jenis permintaan dan autentikasi.
5. Workflow memanggil sub-workflow yang sesuai.
6. DFA Engine menjalankan proses validasi jika diperlukan.
7. Hasil validasi dan trace disimpan ke Data Tables.
8. n8n mengirim respons JSON kepada frontend.
9. Frontend menampilkan hasil dan visualisasi perjalanan DFA.

Frontend tidak menjalankan algoritma DFA secara terpisah. Frontend hanya mengirim input dan merender hasil serta trace yang diterima dari backend.

## 4. Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React | User interface |
| Language | TypeScript | Type safety |
| Build tool | Vite | Development server dan proxy |
| Styling | Tailwind CSS | Styling |
| UI components | shadcn/ui | Komponen terpilih |
| Routing | React Router | Navigasi halaman |
| State | useState + Context API | State aplikasi |
| HTTP | Native Fetch API | Komunikasi API |
| Backend | n8n Cloud | API dan workflow automation |
| Database | n8n Data Tables | Persistence |
| Testing | Playwright | End-to-end testing |
| Diagram | Mermaid dan Draw.io | Dokumentasi arsitektur |

## 5. Frontend Architecture

### 5.1 Struktur Frontend

Struktur frontend menggunakan pendekatan feature-based dengan shared components.

```text
src/
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   └── providers.tsx
│
├── features/
│   ├── landing/
│   ├── dashboard/
│   ├── validator/
│   ├── history/
│   ├── lecturer-auth/
│   ├── validation-detail/
│   ├── workflow-monitoring/
│   └── settings/
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── dfa/
│   └── shared/
│
├── contexts/
│   ├── student-session-context.tsx
│   └── lecturer-auth-context.tsx
│
├── services/
│   ├── api.ts
│   ├── validation.service.ts
│   ├── history.service.ts
│   ├── session.service.ts
│   └── lecturer.service.ts
│
├── hooks/
├── lib/
├── types/
└── styles/
```

Struktur ini merupakan panduan awal. Folder atau file tambahan hanya dibuat ketika memang dibutuhkan.

### 5.2 Frontend Responsibilities

Frontend bertanggung jawab untuk:

- Menampilkan halaman dan komponen aplikasi.
- Mengelola navigasi.
- Mengirim permintaan ke API.
- Mengelola sesi anonim dan token dosen pada browser.
- Menampilkan loading, error, dan empty states.
- Menampilkan hasil validasi.
- Mengubah trace backend menjadi visualisasi DFA.
- Mengelola input dan interaksi simulasi manual maupun otomatis.

Frontend tidak bertanggung jawab untuk:

- Menentukan apakah NIM diterima oleh DFA.
- Menentukan transisi DFA secara mandiri.
- Menyimpan data permanen.
- Memverifikasi token secara otoritatif.
- Menghitung statistik berdasarkan data lokal sebagai pengganti data backend.

### 5.3 State Management

State management menggunakan React `useState` dan Context API.

Context digunakan untuk state lintas halaman seperti:

- Anonymous session.
- Lecturer authentication.
- Informasi pengguna yang sedang aktif.

State lokal komponen digunakan untuk:

- Input NIM.
- Mode simulasi.
- Posisi animasi.
- Filter dan pencarian.
- Status loading.

Tidak menggunakan Redux, Zustand, atau library state management tambahan.

## 6. Vite Proxy Architecture

Browser tidak berkomunikasi langsung dengan domain webhook n8n.

Komunikasi dilakukan melalui Vite development proxy:

```mermaid
sequenceDiagram
    participant B as Browser
    participant V as Vite Dev Server
    participant N as n8n Cloud

    B->>V: POST /api/validation
    V->>N: Forward request to webhook
    N-->>V: JSON response
    V-->>B: JSON response
```

Contoh konfigurasi konseptual:

```typescript
// vite.config.ts

export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: process.env.N8N_WEBHOOK_BASE_URL,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
```

URL webhook disimpan dalam konfigurasi environment yang hanya digunakan oleh Vite development server.

Frontend hanya menggunakan path relatif seperti `/api/validation`.

**Catatan:** konfigurasi proxy perlu diuji terhadap URL webhook aktual. Pastikan path hasil rewrite, method, content type, dan header `Authorization` diteruskan dengan benar.

Proxy ini merupakan fasilitas development, bukan backend proxy untuk deployment production.

## 7. Backend Architecture

### 7.1 Workflow Organization

Workflow dibagi berdasarkan kelompok tanggung jawab.

#### API Entry Workflows

| Workflow | Responsibility |
|---|---|
| Student API | Permintaan dari mahasiswa |
| Lecturer API | Login, logout, dan operasi dosen |
| History API | Riwayat dan pengelolaan data validasi |
| Monitoring API | Informasi monitoring workflow |

#### Shared Sub-workflows

| Sub-workflow | Responsibility |
|---|---|
| DFA Engine | Menjalankan DFA dan menghasilkan trace |
| Session Guard | Memverifikasi sesi anonim |
| Lecturer Guard | Memverifikasi token dosen |
| History Operations | Operasi penyimpanan dan pengelolaan riwayat |
| Monitoring | Mencatat aktivitas workflow |

API Entry Workflow bertindak sebagai pintu masuk permintaan. Sub-workflow menangani proses yang dapat digunakan kembali.

Pembagian ini bertujuan menghindari satu workflow besar yang sulit dipelihara.

### 7.2 DFA Engine

DFA Engine merupakan komponen utama sistem.

Tanggung jawabnya:

1. Menerima string NIM mentah.
2. Memulai dari state awal `q0`.
3. Membaca karakter satu per satu.
4. Menghitung transisi.
5. Memindahkan karakter non-digit ke dead state `qE`.
6. Memindahkan karakter ke-14 ke `qE`.
7. Menghasilkan trace perjalanan DFA.
8. Menentukan status akhir.

Aturan penerimaan:

- Tepat 13 karakter.
- Semua karakter harus berupa ASCII digit `0–9`.
- Leading zero diperbolehkan.
- Tidak melakukan trimming atau normalisasi.
- Prefix dua digit tidak digunakan untuk menentukan validitas.

Definisi bahasa:

\[
L = \{w \in \{0,1,\ldots,9\}^{*} \mid |w|=13\}
\]

DFA Engine menjadi satu-satunya sumber kebenaran untuk hasil validasi.

**Pemisahan tanggung jawab simulasi:**

- Backend menghasilkan trace transisi DFA.
- Frontend mengatur cara trace ditampilkan.
- Mode manual mengontrol langkah visualisasi.
- Mode otomatis memutar trace secara berurutan.
- Tombol Finish mengontrol penyelesaian tampilan hasil, bukan mengubah keputusan formal DFA.

Untuk input yang lebih dari 13 digit, karakter ke-14 menyebabkan transisi ke `qE`. Untuk input yang kurang dari 13 digit, hasil akhir adalah Rejected karena input berakhir sebelum mencapai state penerimaan.

### 7.3 Authentication and Session

Sistem memiliki dua jenis sesi.

#### Anonymous Student Session

- Dibuat otomatis ketika aplikasi pertama kali dibuka.
- Token dibuat oleh backend.
- Browser menyimpan token di `localStorage`.
- Backend hanya menyimpan hash token.
- Masa berlaku 30 hari.
- Setiap operasi data mahasiswa memerlukan token yang valid.
- Riwayat dihubungkan dengan ID internal sesi, bukan token mentah.
- Sesi yang kedaluwarsa tidak menghapus riwayat yang sudah tersimpan.

Jika sesi kedaluwarsa, aplikasi menampilkan pemberitahuan dan membuat sesi baru.

Riwayat sesi lama tetap tersedia bagi dosen, tetapi tidak otomatis dapat diakses oleh sesi anonim baru.

#### Lecturer Session

- Dosen harus login.
- Tidak ada halaman registrasi dosen.
- Akun awal dibuat melalui proses setup.
- Password disimpan dalam bentuk hash dengan salt.
- Token sesi dibuat secara acak.
- Browser menyimpan token di `sessionStorage`.
- Backend menyimpan hash token dan waktu kedaluwarsa.
- Masa berlaku token satu jam.
- Hanya satu sesi dosen aktif pada satu waktu.
- Login baru menggantikan token aktif sebelumnya.
- Logout menghapus token aktif di backend.

Hash password menggunakan scrypt dengan salt acak. Ketersediaan dan kompatibilitas scrypt pada Code node n8n Cloud harus dibuktikan melalui technical spike sebelum implementasi autentikasi.

Token sesi yang memiliki entropi tinggi dapat disimpan sebagai SHA-256 hash di backend.

### 7.4 Authorization

Setiap operasi backend harus memeriksa otorisasi.

| Operation | Student | Lecturer |
|---|---:|---:|
| Membuat validasi | Ya | Tidak |
| Melihat riwayat sendiri | Ya | Ya |
| Melihat seluruh riwayat | Tidak | Ya |
| Menghapus riwayat sendiri | Ya | Ya |
| Menghapus riwayat pengguna lain | Tidak | Ya |
| Menghapus seluruh riwayat | Tidak | Ya |
| Melihat statistik keseluruhan | Tidak | Ya |
| Mengakses monitoring workflow | Tidak | Ya |

Pemeriksaan kepemilikan data mahasiswa harus menggunakan sesi yang sudah diverifikasi oleh backend.

Backend tidak boleh hanya mengandalkan ID record yang dikirim oleh browser.

## 8. API Design

### 8.1 General Rules

API menggunakan JSON.

Respons memiliki format konsisten:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

Respons error:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Permintaan tidak dapat diproses."
  }
}
```

### 8.2 HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Permintaan berhasil diproses |
| 400 | Input atau parameter tidak valid |
| 401 | Sesi atau token tidak valid/kedaluwarsa |
| 403 | Tidak memiliki izin |
| 404 | Resource tidak ditemukan |
| 429 | Batas permintaan tercapai |
| 500 | Kesalahan internal workflow |
| 503 | Backend tidak tersedia |

Hasil validasi NIM yang Rejected tetap merupakan permintaan yang berhasil diproses. Karena itu, respons API menggunakan HTTP 200 dengan status validasi `Rejected` di dalam data.

### 8.3 Conceptual API Endpoints

Endpoint berikut merupakan rancangan konseptual. Path final harus disesuaikan dengan webhook n8n yang dibuat.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/session/init` | Membuat sesi anonim |
| POST | `/api/validation` | Memvalidasi NIM |
| GET | `/api/student/history` | Melihat riwayat sendiri |
| DELETE | `/api/student/history?id={record_id}` | Menghapus riwayat sendiri |
| POST | `/api/lecturer/login` | Login dosen |
| POST | `/api/lecturer/logout` | Logout dosen |
| GET | `/api/lecturer/dashboard` | Statistik dosen |
| GET | `/api/lecturer/history` | Melihat seluruh riwayat |
| GET | `/api/lecturer/history?id={record_id}` | Detail validasi |
| DELETE | `/api/lecturer/history?id={record_id}` | Menghapus satu record |
| DELETE | `/api/lecturer/history` | Menghapus seluruh riwayat |
| GET | `/api/lecturer/monitoring` | Monitoring workflow |
| GET | `/api/lecturer/settings` | Informasi pengaturan |

Endpoint ini tidak mengharuskan seluruh operasi berada dalam satu webhook. Pengelompokan mengikuti API Entry Workflows.

### 8.4 Idempotency

Setiap tindakan validasi baru menghasilkan `request_id` baru.

Jika browser mengulangi permintaan yang sama karena kegagalan jaringan:

- Gunakan `request_id` yang sama.
- Backend memeriksa apakah permintaan tersebut sudah diproses.
- Jika sudah, backend mengembalikan hasil sebelumnya.
- Jika belum, backend memproses dan menyimpan hasil.

Data Tables tidak boleh diasumsikan memiliki unique constraint untuk `request_id`. Pencegahan duplikasi harus diuji melalui implementasi dan technical spike.

## 9. Data Architecture

Sistem menggunakan empat Data Tables.

| Table | Purpose |
|---|---|
| `validation_history` | Riwayat validasi |
| `anonymous_sessions` | Sesi anonim mahasiswa |
| `lecturer_accounts` | Akun dan sesi dosen |
| `workflow_monitoring` | Log monitoring workflow |

### 9.1 Validation History

Menyimpan:

- NIM.
- Status Accepted atau Rejected.
- Waktu validasi.
- ID sesi internal.
- Alasan penolakan.
- Trace DFA dalam bentuk JSON string.
- DFA runtime.
- Workflow duration.
- Request ID.
- Record source.

Setiap tindakan validasi baru disimpan sebagai record baru, termasuk ketika NIM sama dengan validasi sebelumnya.

### 9.2 Anonymous Sessions

Menyimpan:

- Token hash.
- Waktu pembuatan.
- Waktu kedaluwarsa.
- Informasi rate limiting.

Token mentah tidak disimpan di Data Tables.

### 9.3 Lecturer Accounts

Menyimpan:

- Username.
- Password hash.
- Password salt.
- Active token hash.
- Active token expiry.
- Informasi profil dosen.

### 9.4 Workflow Monitoring

Menyimpan:

- Workflow key.
- Execution ID jika tersedia.
- Status eksekusi.
- Waktu mulai.
- Waktu selesai.
- Durasi.
- Ringkasan kesalahan jika gagal.

Monitoring memanfaatkan pencatatan dari workflow dan Error Trigger. Informasi eksekusi yang tersedia harus diverifikasi di n8n Cloud.

## 10. Rate Limiting

Batas awal adalah 30 permintaan validasi per sesi per menit.

Rate limiting dilakukan oleh backend, bukan hanya frontend.

Implementasi awal menggunakan Data Tables dengan mekanisme pembacaan dan pembaruan counter.

**Keterbatasan:** operasi read-increment-write tidak dijamin atomik. Permintaan bersamaan dapat menyebabkan perhitungan counter tidak akurat.

Karena itu, rate limiting hanya merupakan perlindungan dasar untuk demonstrasi, bukan mekanisme keamanan production-grade.

## 11. Error Handling

### 11.1 Frontend

Frontend menangani:

- Kegagalan koneksi.
- Timeout.
- Respons JSON tidak sesuai.
- Sesi kedaluwarsa.
- Kesalahan input.
- Respons server gagal.

Pesan error harus mudah dipahami dan tidak menampilkan stack trace atau detail internal workflow.

Input pengguna dipertahankan ketika validasi gagal karena masalah koneksi.

### 11.2 Backend

Backend menangani:

- Validasi parameter.
- Pemeriksaan sesi.
- Pemeriksaan otorisasi.
- Kesalahan Data Tables.
- Kegagalan sub-workflow.
- Kegagalan proses validasi.

Validasi yang gagal karena backend tidak tersedia tidak boleh dicatat sebagai hasil DFA Accepted atau Rejected.

### 11.3 Error Trigger

Error Trigger workflow digunakan untuk mencatat kegagalan workflow.

Catatan monitoring harus dibedakan dari riwayat validasi. Kegagalan workflow bukan berarti sebuah NIM telah selesai divalidasi.

## 12. Workflow Monitoring

Monitoring menyediakan informasi:

- Nama workflow.
- Status yang dikelola secara manual.
- Eksekusi terakhir yang tercatat.
- Durasi eksekusi.
- Riwayat kegagalan.

Status aktif/nonaktif tidak diambil secara real-time dari n8n API karena keterbatasan akses API pada paket yang digunakan.

Dashboard monitoring menampilkan data terakhir yang berhasil dicatat oleh workflow.

## 13. Performance Architecture

Pengukuran performa dibagi menjadi tiga metrik:

1. **DFA Runtime:** waktu eksekusi algoritma DFA di backend.
2. **Workflow Duration:** durasi keseluruhan workflow n8n.
3. **Client Response Time:** waktu dari permintaan browser sampai respons diterima.

Pengujian menggunakan panjang input 1, 5, 13, 20, dan 50 karakter.

Setiap skenario diukur sebanyak 10 kali.

Pengujian beban menggunakan lima pengguna simulasi. Kemungkinan antrean eksekusi pada n8n Cloud harus dicatat dalam hasil pengujian.

Kompleksitas teoretis DFA:

- Time complexity: \(O(n)\).
- State memory: \(O(1)\).
- Trace storage: \(O(n)\).

Pada aturan NIM yang panjang validnya tetap 13 karakter, implementasi praktis hanya perlu membaca sampai akhir input atau sampai menemukan dead state. Input lebih dari 13 karakter dapat ditolak ketika karakter ke-14 dibaca.

## 14. Backup and Data Management

Backup dilakukan secara manual dengan mengekspor:

- Workflow n8n dalam format JSON.
- Data Tables dalam format CSV.
- Source code frontend.
- Dokumentasi proyek.

Backup dilakukan secara berkala dan sebelum perubahan besar.

Riwayat validasi disimpan sampai dihapus oleh pengguna yang berwenang.

Sesi yang kedaluwarsa tidak otomatis menghapus riwayat validasi.

Data Tables memiliki keterbatasan kapasitas dan konsistensi pembacaan ketika data berubah. Implementasi ini ditujukan untuk demonstrasi berskala kecil, bukan penyimpanan jangka panjang dengan volume besar.

## 15. Security Considerations

Prinsip keamanan:

- Tidak menyimpan token mentah di backend.
- Tidak menyimpan password mentah.
- Tidak menempatkan credential backend di frontend.
- Memverifikasi sesi pada setiap operasi yang membutuhkan autentikasi.
- Memverifikasi kepemilikan record sebelum mahasiswa menghapus atau membaca data.
- Menggunakan HTTPS untuk komunikasi dengan n8n Cloud.
- Membatasi jumlah permintaan validasi.
- Tidak menampilkan detail exception internal kepada pengguna.

Vite proxy tidak dianggap sebagai lapisan autentikasi. Semua pemeriksaan otorisasi tetap dilakukan oleh n8n.

Aplikasi ini merupakan demonstrator akademik dan tidak ditujukan sebagai sistem autentikasi atau pengelolaan data produksi.

## 16. Deployment Architecture

```mermaid
flowchart LR
    subgraph Local["Local Development Environment"]
        B[Browser]
        V[Vite Dev Server]
        R[React Application]
        B --> R
        R --> V
    end

    subgraph Cloud["Cloud Environment"]
        N[n8n Cloud]
        W[Webhook Workflows]
        D[n8n Data Tables]
        N --> W
        W --> D
    end

    V -->|HTTPS| N
```

Komponen:

- Browser menjalankan aplikasi.
- Vite menyediakan frontend dan proxy.
- n8n Cloud menjalankan backend.
- Data Tables menyimpan data.

Tidak ada deployment publik frontend dalam ruang lingkup implementasi awal.

## 17. Technical Spike

Sebelum implementasi penuh, lakukan technical spike untuk menguji risiko teknis berikut:

| ID | Verification | Expected Result |
|---|---|---|
| TS-01 | Vite proxy ke n8n webhook | Request dan response berhasil |
| TS-02 | Forward Authorization header | Header diterima workflow |
| TS-03 | Data Tables CRUD | Insert, read, update, delete berhasil |
| TS-04 | Data Tables filtering | Filter sesuai kebutuhan |
| TS-05 | Cursor pagination | Urutan dan halaman konsisten |
| TS-06 | Scrypt di Code node | Hash dan verifikasi berjalan |
| TS-07 | Random token generation | Token memiliki entropi yang memadai |
| TS-08 | Error Trigger | Kegagalan dapat dicatat |
| TS-09 | Sub-workflow execution | Input dan output diteruskan dengan benar |
| TS-10 | Request retry | `request_id` mencegah record duplikat |

Hasil technical spike menjadi dasar finalisasi detail implementasi.

## 18. Architecture Decisions

| Decision | Chosen Approach | Reason |
|---|---|---|
| Frontend | React + TypeScript + Vite | Komponen dan interaksi terstruktur |
| Backend | n8n Cloud | Sesuai kebutuhan workflow automation |
| Database | n8n Data Tables | Satu ekosistem backend |
| Communication | Vite proxy | Menghindari ketergantungan pada direct browser CORS |
| HTTP client | Fetch API | Tidak membutuhkan dependency tambahan |
| State management | useState + Context | Cukup untuk ruang lingkup aplikasi |
| DFA execution | Backend only | Satu sumber kebenaran |
| Authentication | Token-based | Memisahkan akses mahasiswa dan dosen |
| Password hashing | scrypt | Password tidak disimpan dalam bentuk plaintext |
| Monitoring | Workflow logging + Error Trigger | Tidak bergantung pada n8n API |
| Deployment | Local frontend + n8n Cloud | Sesuai ruang lingkup demonstrasi |

## 19. Known Limitations

1. Frontend bergantung pada koneksi internet untuk mengakses n8n Cloud.
2. Aplikasi tidak memiliki backend lokal sebagai fallback.
3. Vite proxy hanya digunakan pada development server.
4. Data Tables bukan pengganti database relasional untuk sistem berskala besar.
5. Rate limiting memiliki keterbatasan concurrency.
6. Monitoring tidak sepenuhnya real-time.
7. Pagination bergantung pada kemampuan pengurutan dan filtering Data Tables yang harus diuji.
8. Keamanan sistem dibatasi untuk kebutuhan demonstrasi akademik.

## 20. Architecture Completion Criteria

Arsitektur dianggap siap diimplementasikan ketika:

- [ ] Struktur frontend disepakati.
- [ ] Pembagian workflow n8n ditentukan.
- [ ] Skema Data Tables ditetapkan.
- [ ] Mekanisme sesi anonim ditetapkan.
- [ ] Mekanisme autentikasi dosen ditetapkan.
- [ ] Komunikasi Vite proxy berhasil diuji.
- [ ] DFA Engine berhasil diuji di n8n.
- [ ] Technical spike selesai.
- [ ] Diagram arsitektur dan ERD konsisten dengan implementasi.

---

**Status dokumen:** Architecture baseline.

Dokumen ini menjadi acuan implementasi. Detail endpoint, field Data Tables, dan mekanisme pagination dapat diperinci dalam dokumentasi API dan workflow setelah technical spike.
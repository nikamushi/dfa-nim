# Authentication Specification — DFA-NIM

## 1. Overview

DFA-NIM menggunakan dua mekanisme autentikasi:

1. Anonymous Session untuk mahasiswa.
2. Lecturer Token Authentication untuk dosen.

Mahasiswa tidak perlu memasukkan username atau password.

Dosen harus login sebelum mengakses fitur administratif.

## 2. Authentication Architecture

```mermaid
flowchart TD
    A[Browser] --> B{User Type}
    B -->|Mahasiswa| C[Anonymous Session]
    B -->|Dosen| D[Lecturer Login]

    C --> E[Student Token]
    D --> F[Lecturer Token]

    E --> G[Authorization Header]
    F --> G

    G --> H[n8n Backend]
    H --> I{Token Verification}
    I -->|Valid| J[Allow Request]
    I -->|Invalid or Expired| K[Reject Request]
```

## 3. Anonymous Student Authentication

### 3.1 Session Creation

Sesi anonim dibuat ketika aplikasi pertama kali dibuka dan belum memiliki token sesi yang valid.

Alur:

1. Browser memeriksa apakah token tersedia di `localStorage`.
2. Jika tidak tersedia, browser meminta sesi baru.
3. Backend membuat token acak dengan entropi tinggi.
4. Backend menghitung hash token.
5. Backend menyimpan hash dan masa berlaku di `anonymous_sessions`.
6. Backend mengirim token mentah ke browser.
7. Browser menyimpan token di `localStorage`.

Token mentah tidak boleh disimpan di Data Tables.

### 3.2 Token Storage

| Location | Stored Value |
|---|---|
| Browser `localStorage` | Token mentah |
| Backend Data Tables | Hash token |

Nama key browser yang disarankan:

```text
dfa_nim_student_token
```

Nama key tersebut merupakan konvensi frontend dan dapat disesuaikan saat implementasi.

### 3.3 Session Expiration

Masa berlaku:

```text
30 days
```

Backend memeriksa expiry setiap kali menerima request yang memerlukan autentikasi mahasiswa.

Jika sesi kedaluwarsa:

1. Backend mengembalikan HTTP 401.
2. Frontend menghapus token lama.
3. Frontend menampilkan pemberitahuan sesi kedaluwarsa.
4. Frontend meminta sesi baru.
5. Browser menyimpan token baru.

Riwayat sesi lama tidak otomatis dipindahkan ke sesi baru.

### 3.4 Session Ownership

Setiap record validasi mahasiswa menyimpan `session_id` internal.

Backend menentukan `session_id` berdasarkan token yang telah diverifikasi.

Frontend tidak boleh menentukan atau mengirimkan kepemilikan record sebagai dasar otorisasi.

Alur verifikasi:

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as n8n API
    participant SG as Session Guard
    participant DB as Data Tables

    B->>API: Request + Bearer token
    API->>SG: Verify token
    SG->>SG: Hash token
    SG->>DB: Find matching token hash
    DB-->>SG: Session record
    SG->>SG: Check expiry
    SG-->>API: Valid session + internal session ID
    API->>DB: Query records by internal session ID
    DB-->>API: Owned records
    API-->>B: Response
```

### 3.5 Session Security

- Token dibuat menggunakan sumber random yang aman secara kriptografis.
- Token memiliki entropi tinggi, direkomendasikan minimal 256 bit. WF-04 menggunakan `crypto.randomBytes(32)` (256 bit) untuk token mahasiswa dan dosen.
- Token tidak dimasukkan ke URL.
- Token tidak ditulis ke log.
- Token tidak ditampilkan dalam halaman.
- Backend hanya menyimpan hash token.

## 4. Lecturer Authentication

### 4.1 Initial Account Setup

Akun dosen dibuat melalui proses setup satu kali.

Tidak tersedia halaman registrasi.

Proses setup:

1. Administrator menyiapkan username.
2. Password dibuat di lingkungan yang aman.
3. Backend atau proses setup menghasilkan salt acak.
4. Password diproses menggunakan scrypt.
5. Hash dan salt dimasukkan ke `lecturer_accounts`.
6. Password mentah tidak disimpan.

Proses setup tidak boleh memasukkan password ke workflow JSON, frontend source code, atau repository publik.

Implementasi: `scripts/bootstrap-lecturer.mjs` (Node, tanpa dependency tambahan).

```bash
N8N_MCP_TOKEN=... node scripts/bootstrap-lecturer.mjs --username dosen --generate
```

Skrip menghitung scrypt/salt, menolak username duplikat, memverifikasi hash tersimpan, dan menguji login. Password acak hanya ditulis ke `.secrets/lecturer-initial.txt` (gitignored). Opsi `--password` memakai password yang diberikan tanpa mencetaknya. Detail bukti ada di `docs/TASK.md` §3.3.

### 4.2 Password Hashing

Algoritma yang digunakan:

```text
scrypt
```

Ketentuan:

- Menggunakan salt acak per akun.
- Salt disimpan bersama hash.
- Password tidak disimpan dalam plaintext.
- Verifikasi menggunakan parameter scrypt yang sama.
- Parameter tetap pada implementasi: `N=16384`, `r=8`, `p=1`, key length 64 byte, salt acak 16 byte.
- Hash dan salt disimpan sebagai hex; token/password mentah tidak disimpan.

**Bukti kompatibilitas (2026-12-07):** `crypto.scryptSync`, `randomBytes`, `createHash`, dan `timingSafeEqual` berhasil diuji pada n8n Cloud Code node, termasuk verifikasi benar/salah. WF-04 memakai parameter yang sama untuk login dan ganti password. Username tidak ditemukan dan password salah menghasilkan error identik; jalur username tidak ditemukan juga menjalankan scrypt dengan data dummy untuk mengurangi perbedaan waktu yang mencolok. Ini bukan jaminan constant-time pada n8n Cloud/jaringan. Detail eksekusi dicatat di `docs/TASK.md` §3.3.

### 4.3 Lecturer Login Flow

```mermaid
sequenceDiagram
    actor L as Dosen
    participant UI as Frontend
    participant API as Lecturer API
    participant DB as Data Tables

    L->>UI: Enter username and password
    UI->>API: POST login
    API->>DB: Find lecturer account
    DB-->>API: Account record
    API->>API: Verify password hash

    alt Invalid credentials
        API-->>UI: HTTP 401
        UI-->>L: Login failed
    else Valid credentials
        API->>API: Generate random token
        API->>API: Hash token
        API->>DB: Replace active token hash and expiry
        DB-->>API: Update successful
        API-->>UI: Return raw token
        UI->>UI: Save token in sessionStorage
        UI-->>L: Show lecturer dashboard
    end
```

### 4.4 Lecturer Token Storage

| Location | Stored Value |
|---|---|
| Browser `sessionStorage` | Token mentah |
| `lecturer_accounts` | Hash token aktif |
| `lecturer_accounts` | Token expiry |

Nama key browser yang disarankan:

```text
dfa_nim_lecturer_token
```

Token dosen tidak boleh disimpan di `localStorage`.

### 4.5 Token Expiration

Masa berlaku:

```text
1 hour
```

Backend memeriksa:

- Token cocok dengan hash token aktif.
- Token belum kedaluwarsa.
- Akun masih tersedia.

Jika token tidak valid atau kedaluwarsa:

- Backend mengembalikan HTTP 401.
- Frontend menghapus token lokal.
- Frontend mengarahkan dosen ke halaman login.

### 4.6 Single Active Session

Satu akun dosen hanya memiliki satu token aktif.

Ketika login baru berhasil:

1. Backend membuat token baru.
2. Backend mengganti hash token aktif.
3. Token sebelumnya tidak lagi cocok.
4. Request menggunakan token lama ditolak.

Mekanisme ini tidak menggunakan tabel sesi dosen terpisah.

### 4.7 Lecturer Logout

Logout dilakukan dengan:

1. Browser mengirim token aktif.
2. Backend memverifikasi token.
3. Backend menghapus hash token aktif dan expiry.
4. Frontend menghapus token dari `sessionStorage`.
5. Pengguna kembali ke halaman login.

Jika backend gagal memproses logout, frontend tidak boleh mengklaim bahwa sesi server sudah diakhiri. Tampilkan pesan kegagalan dan izinkan pengguna mencoba kembali.

## 5. Password Change

Perubahan password memerlukan:

- Token dosen valid.
- Password lama.
- Password baru.

Backend melakukan:

1. Verifikasi token.
2. Verifikasi password lama.
3. Membuat salt baru.
4. Menghasilkan hash password baru.
5. Memperbarui akun.
6. Menghapus token aktif.
7. Meminta dosen login kembali.

## 6. Authorization Matrix

| Operation | Student Token | Lecturer Token |
|---|---:|---:|
| Validate NIM | Yes | No |
| View own history | Yes | Yes |
| Delete own history | Yes | Yes |
| View all history | No | Yes |
| Delete any history | No | Yes |
| Delete all history | No | Yes |
| View lecturer dashboard | No | Yes |
| View workflow monitoring | No | Yes |
| Change lecturer password | No | Yes |

## 7. Security Limitations

Sistem ini merupakan demonstrator akademik.

Keterbatasan:

- Token browser dapat dicuri jika aplikasi mengalami XSS.
- Rate limiting bukan perlindungan production-grade.
- Data Tables bukan sistem penyimpanan autentikasi khusus.
- Belum ada mekanisme pemulihan password.
- Belum ada multi-account lecturer management.

## 8. Authentication Completion Criteria

- [ ] Sesi anonim dapat dibuat.
- [ ] Token mahasiswa disimpan di localStorage.
- [ ] Backend hanya menyimpan hash token mahasiswa.
- [ ] Expiry sesi diperiksa backend.
- [ ] Kepemilikan riwayat diverifikasi backend.
- [x] Akun dosen dapat dibuat melalui setup.
- [x] Password hashing berhasil diuji.
- [ ] Token dosen disimpan di sessionStorage.
- [ ] Satu token dosen aktif pada satu waktu.
- [ ] Logout menginvalidasi token backend.
- [ ] Perubahan password menginvalidasi sesi aktif.
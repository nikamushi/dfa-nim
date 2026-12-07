# Sequence Diagram — DFA-NIM

## 1. Overview

Sequence Diagram menggambarkan urutan komunikasi antara aktor, frontend, proxy, workflow n8n, DFA Engine, dan Data Tables.

Diagram utama menjelaskan proses validasi NIM.

## 2. Student Validation Sequence

```mermaid
sequenceDiagram
    autonumber
    actor S as Mahasiswa
    participant UI as React Frontend
    participant VP as Vite Proxy
    participant API as Student API Workflow
    participant SG as Session Guard
    participant DFA as DFA Engine
    participant DB as n8n Data Tables

    S->>UI: Membuka halaman Validator
    UI->>UI: Memeriksa token sesi lokal

    alt Sesi belum tersedia
        UI->>VP: POST /api/session/init
        VP->>API: Forward request
        API->>DB: Membuat sesi dan menyimpan token hash
        DB-->>API: Session record
        API-->>VP: Token sesi baru
        VP-->>UI: JSON response
        UI->>UI: Menyimpan token di localStorage
    end

    S->>UI: Memasukkan NIM dan memilih mode
    S->>UI: Memulai validasi
    UI->>UI: Membuat request_id
    UI->>VP: POST /api/validation
    VP->>API: Forward request + session token

    API->>SG: Verifikasi sesi
    SG->>DB: Mencari token hash dan expiry
    DB-->>SG: Session data
    SG-->>API: Hasil verifikasi

    alt Sesi tidak valid
        API-->>VP: HTTP 401
        VP-->>UI: Session error
        UI-->>S: Menampilkan pemberitahuan
    else Sesi valid
        API->>DB: Memeriksa rate limit
        DB-->>API: Counter

        alt Rate limit tercapai
            API-->>VP: HTTP 429
            VP-->>UI: Rate limit response
            UI-->>S: Menampilkan pesan batas permintaan
        else Permintaan diizinkan
            API->>DFA: validate(NIM)
            DFA->>DFA: Membaca karakter dan menjalankan transisi
            DFA->>DFA: Menghasilkan status dan trace
            DFA-->>API: ValidationResult
            API->>DB: Memeriksa request_id
            DB-->>API: Status request

            alt Request sudah diproses
                API-->>VP: Hasil sebelumnya
            else Request baru
                API->>DB: Menyimpan validation record
                DB-->>API: Record tersimpan
                API-->>VP: HTTP 200 + ValidationResult
            end

            VP-->>UI: JSON response
            UI->>UI: Merender trace
            UI-->>S: Menampilkan simulasi dan hasil
        end
    end
```

## 3. Lecturer Login Sequence

```mermaid
sequenceDiagram
    autonumber
    actor L as Dosen
    participant UI as React Frontend
    participant VP as Vite Proxy
    participant API as Lecturer API Workflow
    participant DB as n8n Data Tables

    L->>UI: Membuka halaman login
    L->>UI: Mengisi username dan password
    UI->>VP: POST /api/lecturer/login
    VP->>API: Forward credentials
    API->>DB: Mencari akun dosen
    DB-->>API: Account record

    API->>API: Memverifikasi password hash

    alt Kredensial salah
        API-->>VP: HTTP 401
        VP-->>UI: Login gagal
        UI-->>L: Menampilkan pesan error
    else Kredensial benar
        API->>API: Membuat token acak
        API->>DB: Mengganti active token hash dan expiry
        DB-->>API: Update berhasil
        API-->>VP: Token baru
        VP-->>UI: JSON response
        UI->>UI: Menyimpan token di sessionStorage
        UI-->>L: Dashboard dosen
    end
```

## 4. Student History Sequence

```mermaid
sequenceDiagram
    autonumber
    actor S as Mahasiswa
    participant UI as React Frontend
    participant VP as Vite Proxy
    participant API as History API Workflow
    participant SG as Session Guard
    participant DB as n8n Data Tables

    S->>UI: Membuka halaman History
    UI->>VP: GET /api/student/history
    VP->>API: Forward request + session token
    API->>SG: Verifikasi sesi
    SG->>DB: Memeriksa token hash dan expiry
    DB-->>SG: Session data
    SG-->>API: Session valid

    API->>DB: Mengambil record milik session_id
    DB-->>API: Validation records
    API-->>VP: JSON response
    VP-->>UI: History data
    UI-->>S: Menampilkan daftar riwayat
```

## 5. Lecturer History Detail Sequence

```mermaid
sequenceDiagram
    autonumber
    actor L as Dosen
    participant UI as React Frontend
    participant VP as Vite Proxy
    participant API as History API Workflow
    participant LG as Lecturer Guard
    participant DB as n8n Data Tables

    L->>UI: Memilih detail validasi
    UI->>VP: GET /api/lecturer/history?id={record_id}
    VP->>API: Forward request + lecturer token
    API->>LG: Verifikasi token
    LG->>DB: Memeriksa active token hash dan expiry
    DB-->>LG: Account data
    LG-->>API: Token valid

    API->>DB: Mengambil record berdasarkan ID
    DB-->>API: Validation record
    API-->>VP: Detail dan trace
    VP-->>UI: JSON response
    UI-->>L: Menampilkan detail validasi
```

## 6. Logout Sequence

```mermaid
sequenceDiagram
    autonumber
    actor L as Dosen
    participant UI as React Frontend
    participant VP as Vite Proxy
    participant API as Lecturer API Workflow
    participant DB as n8n Data Tables

    L->>UI: Menekan Logout
    UI->>VP: POST /api/lecturer/logout
    VP->>API: Forward request + token
    API->>DB: Memverifikasi dan menghapus active token hash
    DB-->>API: Update berhasil
    API-->>VP: Logout response
    VP-->>UI: JSON response
    UI->>UI: Menghapus token dari sessionStorage
    UI-->>L: Kembali ke halaman login
```

## 7. Notes

- Semua komunikasi frontend-backend melewati Vite proxy selama development.
- Token dikirim melalui header autentikasi.
- Token mentah tidak disimpan di Data Tables.
- Validasi NIM hanya dilakukan oleh DFA Engine di backend.
- Detail request dan response final akan ditetapkan dalam dokumentasi API.
- Pemeriksaan `request_id` harus dirancang agar retry tidak menghasilkan record duplikat. Data Tables tidak boleh diasumsikan menyediakan unique constraint atau transaksi atomik.

## 8. Completion Criteria

- [ ] Sequence validasi ditampilkan.
- [ ] Sequence login dosen ditampilkan.
- [ ] Sequence pengambilan riwayat ditampilkan.
- [ ] Sequence detail dosen ditampilkan.
- [ ] Sequence logout ditampilkan.
- [ ] Urutan komunikasi konsisten dengan Architecture.
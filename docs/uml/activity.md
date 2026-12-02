# Activity Diagram — DFA-NIM

## 1. Overview

Activity Diagram menggambarkan alur aktivitas utama dalam sistem.

Diagram ini berfokus pada proses validasi NIM dari input mahasiswa sampai hasil diterima atau ditolak oleh DFA.

## 2. Main Validation Activity

```mermaid
flowchart TD
    A([Start]) --> B[Mahasiswa membuka halaman Validator]
    B --> C{Sesi anonim tersedia dan valid?}

    C -->|Tidak| D[Frontend meminta sesi baru]
    D --> E[Backend membuat sesi anonim]
    E --> F[Browser menyimpan token sesi]
    C -->|Ya| G[Mahasiswa memasukkan NIM]
    F --> G

    G --> H[Mahasiswa memilih mode simulasi]
    H --> I[Frontend mengirim input dan request_id]
    I --> J[Backend memverifikasi sesi]
    J --> K{Sesi valid?}

    K -->|Tidak| L[Backend mengirim error autentikasi]
    L --> M[Frontend menampilkan pemberitahuan sesi]
    M --> Z([End])

    K -->|Ya| N[Backend memeriksa rate limit]
    N --> O{Batas permintaan tercapai?}

    O -->|Ya| P[Backend mengirim HTTP 429]
    P --> Q[Frontend menampilkan pesan rate limit]
    Q --> Z

    O -->|Tidak| R[DFA Engine memulai dari q0]
    R --> S[Membaca karakter berikutnya]
    S --> T{Karakter ASCII digit?}

    T -->|Tidak| U[Transisi ke qE]
    T -->|Ya| V{Masih dalam 13 posisi?}

    V -->|Ya| W[Transisi ke state berikutnya]
    V -->|Tidak| U

    W --> X{Masih ada karakter?}
    X -->|Ya| S
    X -->|Tidak| Y{Final state q13?}

    U --> AA[Hasil Rejected]
    Y -->|Ya| AB[Hasil Accepted]
    Y -->|Tidak| AA

    AA --> AC[Backend menyimpan hasil dan trace]
    AB --> AC
    AC --> AD[Backend mengirim hasil ke frontend]
    AD --> AE[Frontend menampilkan simulasi]
    AE --> AF{Mode simulasi}

    AF -->|Manual| AG[Mahasiswa menekan Next]
    AF -->|Otomatis| AH[Frontend memutar trace]
    AG --> AI[Menampilkan langkah berikutnya]
    AH --> AI

    AI --> AJ[Menampilkan hasil akhir]
    AJ --> Z
```

## 3. Validation Decision Rules

| Condition | DFA Result |
|---|---|
| Tepat 13 ASCII digit | Accepted |
| Kurang dari 13 digit | Rejected |
| Lebih dari 13 digit | Rejected |
| Mengandung huruf | Rejected |
| Mengandung spasi | Rejected |
| Input kosong | Rejected |
| Diawali angka 0 dan panjang 13 | Accepted |

Input tidak boleh di-trim atau dinormalisasi sebelum diperiksa.

## 4. Simulation Activity

### Manual Mode

1. Frontend menerima trace dari backend.
2. Frontend menampilkan state awal.
3. Pengguna menekan tombol Next.
4. Frontend menampilkan satu langkah transisi.
5. Proses berulang sampai trace selesai.
6. Pengguna menekan Finish jika input berakhir sebelum state penerimaan atau ketika simulasi mencapai akhir.
7. Hasil akhir ditampilkan.

Tombol Next dinonaktifkan setelah simulasi mencapai `qE` atau seluruh trace telah ditampilkan.

### Automatic Mode

1. Frontend menerima trace dari backend.
2. Frontend menampilkan state awal.
3. Frontend memutar trace secara berurutan.
4. Setiap langkah menampilkan karakter dan transisinya.
5. Setelah trace selesai, hasil akhir ditampilkan.

Mode otomatis tidak menjalankan DFA kedua di frontend. Frontend hanya memutar trace yang sudah dihasilkan backend.

## 5. Lecturer Login Activity

```mermaid
flowchart TD
    A([Start]) --> B[Dosen membuka halaman login]
    B --> C[Memasukkan username dan password]
    C --> D[Frontend mengirim kredensial]
    D --> E[Backend mencari akun]
    E --> F{Akun ditemukan?}

    F -->|Tidak| G[Login ditolak]
    F -->|Ya| H[Backend memverifikasi password]
    H --> I{Password benar?}

    I -->|Tidak| G
    I -->|Ya| J[Backend membuat token baru]
    J --> K[Backend menyimpan hash token dan expiry]
    K --> L[Token aktif sebelumnya diganti]
    L --> M[Frontend menyimpan token di sessionStorage]
    M --> N[Dashboard dosen ditampilkan]
    G --> O[Frontend menampilkan pesan error]
    N --> P([End])
    O --> P
```

## 6. Delete History Activity

```mermaid
flowchart TD
    A([Start]) --> B[Pengguna memilih record]
    B --> C{Aktor}
    C -->|Mahasiswa| D[Backend memverifikasi sesi]
    C -->|Dosen| E[Backend memverifikasi token dosen]
    D --> F{Record milik sesi aktif?}
    E --> G{Token dosen valid?}
    F -->|Tidak| H[Akses ditolak]
    G -->|Tidak| H
    F -->|Ya| I[Pengguna mengonfirmasi penghapusan]
    G -->|Ya| I
    I --> J{Konfirmasi diberikan?}
    J -->|Tidak| K[Batalkan penghapusan]
    J -->|Ya| L[Backend menghapus record]
    L --> M[Frontend memperbarui daftar]
    H --> N([End])
    K --> N
    M --> N
```

## 7. Important Notes

- Validasi dilakukan di backend.
- Frontend tidak boleh menentukan hasil Accepted atau Rejected secara mandiri.
- Input yang gagal karena masalah jaringan tidak dianggap sebagai hasil validasi.
- Retry untuk tindakan yang sama menggunakan `request_id` yang sama.
- Hasil DFA dan trace harus konsisten.
- Visualisasi manual dan otomatis hanya mengatur cara trace ditampilkan.

## 8. Completion Criteria

- [ ] Alur validasi ditampilkan.
- [ ] Kondisi sesi anonim ditampilkan.
- [ ] Pemeriksaan rate limit ditampilkan.
- [ ] Cabang Accepted dan Rejected ditampilkan.
- [ ] Mode manual dan otomatis dijelaskan.
- [ ] Login dosen dan penghapusan riwayat memiliki diagram.
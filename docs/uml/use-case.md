# Use Case Diagram — DFA-NIM

## 1. Overview

Use Case Diagram menggambarkan interaksi antara aktor dan fungsi yang tersedia pada DFA-NIM.

Sistem memiliki dua aktor utama:

- **Mahasiswa:** menggunakan aplikasi tanpa login.
- **Dosen:** melakukan login untuk mengakses fungsi administratif.

## 2. Actors

| Actor | Description |
|---|---|
| Mahasiswa | Pengguna yang melakukan validasi NIM dan mengelola riwayat miliknya |
| Dosen | Pengguna yang memiliki akses administratif terhadap riwayat, statistik, dan monitoring |

## 3. Use Case Diagram

```mermaid
flowchart LR
    Student[Mahasiswa]
    Lecturer[Dosen]

    subgraph System["DFA-NIM"]
        UC1([Membuka aplikasi])
        UC2([Melihat dashboard])
        UC3([Melakukan validasi NIM])
        UC4([Memilih mode simulasi])
        UC5([Melihat trace DFA])
        UC6([Melihat riwayat sendiri])
        UC7([Menghapus riwayat sendiri])
        UC8([Melihat panduan DFA])

        UC9([Login dosen])
        UC10([Logout dosen])
        UC11([Melihat dashboard dosen])
        UC12([Melihat seluruh riwayat])
        UC13([Melihat detail validasi])
        UC14([Menghapus satu riwayat])
        UC15([Menghapus seluruh riwayat])
        UC16([Melihat monitoring workflow])
        UC17([Mengelola pengaturan akun])
    end

    Student --> UC1
    Student --> UC2
    Student --> UC3
    Student --> UC4
    Student --> UC5
    Student --> UC6
    Student --> UC7
    Student --> UC8

    Lecturer --> UC9
    Lecturer --> UC10
    Lecturer --> UC11
    Lecturer --> UC12
    Lecturer --> UC13
    Lecturer --> UC14
    Lecturer --> UC15
    Lecturer --> UC16
    Lecturer --> UC17

    UC3 -.->|include| UC5
    UC9 -.->|prerequisite| UC11
    UC9 -.->|prerequisite| UC12
    UC9 -.->|prerequisite| UC13
    UC9 -.->|prerequisite| UC14
    UC9 -.->|prerequisite| UC15
    UC9 -.->|prerequisite| UC16
    UC9 -.->|prerequisite| UC17
```

## 4. Use Case Descriptions

### 4.1 Student Use Cases

| ID | Use Case | Description |
|---|---|---|
| UC-01 | Membuka aplikasi | Mahasiswa membuka aplikasi dan memperoleh sesi anonim jika belum tersedia |
| UC-02 | Melihat dashboard | Mahasiswa melihat ringkasan aktivitas validasi |
| UC-03 | Melakukan validasi NIM | Mahasiswa memasukkan NIM untuk diperiksa oleh DFA |
| UC-04 | Memilih mode simulasi | Mahasiswa memilih mode manual atau otomatis sebelum simulasi |
| UC-05 | Melihat trace DFA | Mahasiswa melihat state, karakter, posisi, dan transisi |
| UC-06 | Melihat riwayat sendiri | Mahasiswa melihat riwayat yang dimiliki sesi aktif |
| UC-07 | Menghapus riwayat sendiri | Mahasiswa menghapus satu atau beberapa record miliknya |
| UC-08 | Melihat panduan DFA | Mahasiswa mempelajari konsep DFA dan aturan validasi NIM |

### 4.2 Lecturer Use Cases

| ID | Use Case | Description |
|---|---|---|
| UC-09 | Login dosen | Dosen melakukan autentikasi |
| UC-10 | Logout dosen | Dosen mengakhiri sesi aktif |
| UC-11 | Melihat dashboard dosen | Dosen melihat statistik keseluruhan |
| UC-12 | Melihat seluruh riwayat | Dosen mencari dan memfilter riwayat validasi |
| UC-13 | Melihat detail validasi | Dosen melihat informasi dan trace sebuah validasi |
| UC-14 | Menghapus satu riwayat | Dosen menghapus satu record validasi |
| UC-15 | Menghapus seluruh riwayat | Dosen menghapus seluruh record setelah konfirmasi |
| UC-16 | Melihat monitoring workflow | Dosen melihat catatan eksekusi workflow |
| UC-17 | Mengelola pengaturan akun | Dosen melihat profil dan mengubah password |

## 5. Important Business Rules

1. Mahasiswa tidak perlu login.
2. Sesi anonim dibuat oleh backend.
3. Mahasiswa hanya dapat mengakses riwayat milik sesi yang telah diverifikasi.
4. Dosen harus memiliki token autentikasi yang valid.
5. Semua operasi administratif memerlukan otorisasi dosen.
6. Hasil validasi Rejected tetap merupakan proses validasi yang berhasil diselesaikan.
7. Penghapusan seluruh riwayat memerlukan konfirmasi eksplisit.

## 6. Completion Criteria

- [ ] Aktor mahasiswa dan dosen ditampilkan.
- [ ] Fungsi mahasiswa ditampilkan.
- [ ] Fungsi dosen ditampilkan.
- [ ] Akses administratif mensyaratkan autentikasi.
- [ ] Batas kepemilikan riwayat mahasiswa dijelaskan.
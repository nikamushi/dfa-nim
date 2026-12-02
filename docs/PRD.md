# Product Requirements Document (PRD)
# DFA-NIM

**Judul Akademik:**

Implementasi Deterministic Finite Automata (DFA) pada Sistem Validasi Nomor Induk Mahasiswa Berbasis Workflow Automation Menggunakan n8n

| Informasi | Detail |
|---|---|
| Nama Produk | DFA-NIM |
| Jenis Produk | Web Application & Academic Demonstrator |
| Versi Dokumen | 1.0 |
| Status | Draft |
| Kategori | Teori Graf dan Automata |
| Frontend | React, TypeScript, Vite |
| Backend | n8n Cloud |
| Penyimpanan | n8n Data Tables |

---

## 1. Pendahuluan

### 1.1 Latar Belakang

Deterministic Finite Automata (DFA) merupakan salah satu model komputasi dalam teori automata yang digunakan untuk mengenali pola atau bahasa formal berdasarkan serangkaian state dan fungsi transisi.

Salah satu penerapan DFA adalah validasi format data yang memiliki aturan karakter dan panjang tertentu. Nomor Induk Mahasiswa (NIM) dapat digunakan sebagai contoh kasus karena memiliki format yang dapat diperiksa berdasarkan jumlah karakter dan jenis karakter yang diperbolehkan.

DFA-NIM dikembangkan sebagai aplikasi web yang mengimplementasikan DFA untuk memvalidasi format NIM sepanjang 13 digit. Aplikasi ini juga menyediakan simulasi interaktif agar pengguna dapat memahami proses perpindahan state ketika sebuah input diproses.

Untuk mengintegrasikan konsep automata dengan workflow automation, sistem menggunakan n8n Cloud sebagai mesin pemrosesan utama. Frontend bertugas menyediakan antarmuka dan menampilkan hasil pemrosesan, sedangkan proses validasi DFA dijalankan di dalam workflow n8n.

### 1.2 Tujuan Produk

Tujuan pengembangan DFA-NIM adalah:

1. Mengimplementasikan Deterministic Finite Automata untuk validasi format NIM.
2. Menyediakan simulasi DFA secara manual dan otomatis.
3. Memvisualisasikan proses perpindahan state.
4. Mengintegrasikan pemrosesan DFA dengan workflow automation menggunakan n8n.
5. Menyediakan penyimpanan dan pengelolaan riwayat validasi.
6. Menyediakan dashboard untuk menampilkan statistik validasi.
7. Mengukur dan menganalisis performa implementasi DFA.
8. Menjadi media demonstrasi penerapan teori automata dalam aplikasi web.

### 1.3 Ruang Lingkup

DFA-NIM merupakan aplikasi demonstrasi akademik yang menggabungkan implementasi algoritma DFA, visualisasi interaktif, dan workflow automation.

Sistem tidak melakukan pemeriksaan keberadaan NIM pada database akademik. Validasi hanya berfokus pada kesesuaian format input.

Data yang digunakan untuk demonstrasi merupakan data sintetis atau dummy.

---

## 2. Target Pengguna

### 2.1 Mahasiswa

Mahasiswa merupakan pengguna utama fitur validasi.

Kebutuhan mahasiswa:

- Membuka aplikasi tanpa melakukan login.
- Memasukkan NIM untuk divalidasi.
- Memilih mode simulasi DFA.
- Melihat proses perpindahan state.
- Melihat hasil Accepted atau Rejected.
- Melihat riwayat validasi milik session sendiri.
- Mencari dan memfilter riwayat.
- Menghapus satu atau beberapa riwayat milik sendiri.
- Membuka kembali trace validasi sebelumnya.

### 2.2 Dosen atau Evaluator

Dosen atau evaluator memiliki akses terhadap seluruh data dan fitur pengelolaan.

Kebutuhan dosen:

- Login menggunakan akun dosen.
- Melihat statistik seluruh validasi.
- Melihat seluruh riwayat validasi.
- Mencari dan memfilter data.
- Membuka detail validasi dan trace DFA.
- Menghapus satu atau seluruh riwayat.
- Melihat informasi monitoring workflow.
- Mengelola profil dan password.

---

## 3. Aturan Bisnis Validasi NIM

### 3.1 Format NIM

Aturan format NIM yang digunakan:

| Aturan | Ketentuan |
|---|---|
| Panjang | Tepat 13 karakter |
| Karakter | Digit ASCII 0–9 |
| Leading zero | Diperbolehkan |
| Spasi | Tidak diperbolehkan |
| Huruf | Tidak diperbolehkan |
| Simbol | Tidak diperbolehkan |
| Karakter tambahan | Tidak diperbolehkan |
| Normalisasi | Tidak dilakukan |
| Pemeriksaan identitas | Tidak dilakukan |

Dua digit pertama tidak memiliki aturan khusus yang harus diperiksa. Keduanya hanya dapat ditampilkan sebagai informasi tambahan.

### 3.2 Contoh Input

| Input | Hasil | Keterangan |
|---|---|---|
| `2411102441317` | Accepted | 13 digit |
| `2511102441110` | Accepted | 13 digit |
| `2611102441111` | Accepted | 13 digit |
| `0011102441317` | Accepted | Leading zero |
| `241110244131` | Rejected | Kurang dari 13 digit |
| `24111024413177` | Rejected | Lebih dari 13 digit |
| `24111024A1317` | Rejected | Mengandung huruf |
| Input kosong | Rejected | Tidak ada karakter |

### 3.3 Aturan Pemrosesan

- Input diterima apa adanya tanpa trim atau normalisasi.
- Setiap karakter diproses secara berurutan.
- Karakter non-digit menyebabkan perpindahan ke dead state.
- Karakter ke-14 menyebabkan perpindahan ke dead state.
- Input yang berakhir pada state `q13` dinyatakan Accepted.
- Input yang berakhir sebelum `q13` dinyatakan Rejected ketika simulasi diselesaikan.

---

## 4. Functional Requirements

### FR-01: Landing Page

Sistem menyediakan halaman awal yang berisi:

- Nama dan penjelasan singkat DFA-NIM.
- Tujuan aplikasi.
- Informasi singkat tentang DFA.
- Tombol menuju validator.
- Tombol menuju login dosen.

### FR-02: Anonymous Session

Sistem membuat session anonim untuk mahasiswa tanpa memerlukan akun.

Ketentuan:

- Session dibuat ketika pengguna pertama kali mengakses aplikasi.
- Token session disimpan pada browser.
- Masa berlaku session adalah 30 hari.
- Session kedaluwarsa akan diberitahukan kepada pengguna.
- Sistem membuat session baru setelah session lama kedaluwarsa.
- Riwayat session lama tetap tersimpan di backend.

### FR-03: NIM Validator

Sistem menyediakan input NIM dan menjalankan validasi berdasarkan aturan DFA.

Ketentuan:

- Input tidak dibatasi menggunakan normalisasi frontend.
- Validasi dilakukan oleh n8n.
- Setiap tindakan validasi baru disimpan sebagai record baru.
- Hasil validasi mencakup status dan alasan penolakan jika ada.

### FR-04: DFA Simulator

Sistem menyediakan dua mode simulasi:

**Manual Mode**
- Pengguna menjalankan transisi menggunakan tombol Next.
- Sistem menampilkan state saat ini.
- Sistem menampilkan karakter yang sedang dibaca.
- Sistem menampilkan hasil transisi.
- Pengguna dapat menyelesaikan simulasi menggunakan Finish.

**Automatic Mode**
- Transisi berjalan secara otomatis.
- Sistem menampilkan perubahan state secara berurutan.
- Simulasi berhenti ketika mencapai dead state.
- Hasil akhir ditampilkan setelah simulasi selesai.

Kedua mode menggunakan hasil trace yang dihasilkan oleh backend. Frontend tidak menjalankan algoritma DFA kedua kalinya.

### FR-05: DFA Visualization

Sistem menampilkan:

- State awal.
- State aktif.
- Karakter yang sedang diproses.
- Transisi antar-state.
- State penerimaan.
- Dead state.
- Riwayat perpindahan state.
- Ringkasan hasil simulasi.

### FR-06: Student Dashboard

Dashboard mahasiswa menampilkan:

- Total validasi.
- Jumlah Accepted.
- Jumlah Rejected.
- Aktivitas terbaru.

Seluruh statistik dibatasi pada session mahasiswa yang sedang aktif.

### FR-07: Student History

Mahasiswa dapat:

- Melihat riwayat validasi sendiri.
- Mencari berdasarkan NIM.
- Memfilter berdasarkan status.
- Memfilter berdasarkan rentang tanggal.
- Membuka detail trace.
- Menghapus satu atau beberapa record milik sendiri.

### FR-08: Lecturer Authentication

Sistem menyediakan login dosen.

Ketentuan:

- Tidak tersedia registrasi dosen publik.
- Akun awal dibuat melalui proses setup.
- Password disimpan dalam bentuk hash menggunakan scrypt dan salt acak.
- Token autentikasi memiliki masa berlaku satu jam.
- Hanya satu session dosen yang aktif pada satu waktu.
- Login baru membatalkan session sebelumnya.
- Dosen dapat melakukan logout.

### FR-09: Lecturer Dashboard

Dashboard dosen menampilkan:

- Total validasi.
- Total Accepted.
- Total Rejected.
- Persentase penerimaan.
- Grafik aktivitas 30 hari terakhir.

Statistik dihitung berdasarkan data validasi yang masih tersimpan.

### FR-10: Lecturer History

Dosen dapat:

- Melihat seluruh riwayat validasi.
- Mencari berdasarkan NIM.
- Memfilter berdasarkan status.
- Memfilter berdasarkan tanggal.
- Memfilter berdasarkan session mahasiswa.
- Membuka detail validasi.
- Menghapus satu record.
- Menghapus seluruh record dengan konfirmasi.

### FR-11: Validation Detail

Detail validasi menampilkan:

- NIM yang dimasukkan.
- Status validasi.
- Waktu validasi.
- Alasan penolakan.
- State akhir.
- Jumlah karakter yang diproses.
- Transition trace.
- DFA runtime.
- Workflow duration.

### FR-12: DFA Guide

Halaman panduan menyediakan:

- Pengertian DFA.
- Definisi formal DFA.
- Komponen 5-tuple.
- Himpunan state.
- Alfabet.
- Fungsi transisi.
- Initial state.
- Accepting state.
- Dead state.
- Diagram state.
- Contoh validasi.

### FR-13: Workflow Management

Dosen dapat melihat informasi monitoring workflow berupa:

- Nama workflow.
- Status pencatatan terakhir.
- Waktu eksekusi terakhir.
- Durasi eksekusi.
- Riwayat kegagalan.
- Ringkasan error.

Status aktif atau tidak aktif dikelola secara manual dan bukan hasil pemeriksaan real-time melalui n8n API.

### FR-14: Settings

Dosen dapat:

- Melihat profil.
- Mengubah informasi profil yang diizinkan.
- Mengubah password.
- Melihat informasi aplikasi.

Aturan format NIM bersifat tetap dan tidak dapat diubah melalui Settings.

---

## 5. Non-Functional Requirements

### NFR-01: Performance

- Proses DFA harus efisien.
- Runtime DFA dan workflow harus dapat diukur.
- Pengujian performa dilakukan menggunakan beberapa panjang input.
- Pengukuran dilakukan secara berulang.

### NFR-02: Security

- Password tidak disimpan dalam bentuk plaintext.
- Token autentikasi tidak disimpan dalam bentuk plaintext di backend.
- Session mahasiswa dan dosen diverifikasi di backend.
- Pengguna tidak dapat mengakses riwayat milik session lain.
- Dosen memiliki hak akses pengelolaan seluruh data.
- Secret backend tidak ditanam pada frontend.

### NFR-03: Usability

- Antarmuka menggunakan Bahasa Indonesia.
- Istilah teknis DFA dapat menggunakan Bahasa Inggris.
- Antarmuka responsif.
- Informasi Accepted dan Rejected harus mudah dibedakan.
- Proses simulasi harus mudah dipahami.

### NFR-04: Reliability

- Kegagalan workflow harus memberikan pesan yang dapat dipahami.
- Input pengguna dipertahankan ketika terjadi kegagalan.
- Pengguna dapat mencoba kembali.
- Retry untuk tindakan yang sama menggunakan request ID yang sama.

### NFR-05: Maintainability

- Struktur frontend menggunakan pendekatan feature-based.
- Workflow n8n dipisahkan berdasarkan tanggung jawab.
- Komponen yang digunakan bersama dikelola secara terpusat.
- Dokumentasi teknis menggunakan Markdown.

### NFR-06: Compatibility

- Browser target Google Chrome dan Microsoft Edge.
- Mendukung desktop, tablet, dan smartphone.
- Frontend berjalan melalui Vite development server.
- Backend menggunakan n8n Cloud.

---

## 6. Technical Constraints

1. Frontend menggunakan React, TypeScript, Vite, dan Tailwind CSS.
2. Backend menggunakan n8n Cloud.
3. Penyimpanan menggunakan n8n Data Tables.
4. Tidak menggunakan backend Express atau server backend tambahan.
5. Frontend menggunakan Fetch API.
6. State management menggunakan React useState dan Context API.
7. Routing menggunakan React Router.
8. UI menggunakan shadcn/ui secara selektif.
9. Komunikasi browser ke n8n menggunakan Vite development proxy.
10. Data demonstrasi menggunakan data sintetis.
11. Tidak ada public deployment pada ruang lingkup proyek ini.

---

## 7. Data dan Retensi

Sistem menggunakan empat tabel utama:

1. `validation_history`
2. `anonymous_sessions`
3. `lecturer_accounts`
4. `workflow_monitoring`

Ketentuan:

- Riwayat validasi disimpan sampai dihapus.
- Session mahasiswa kedaluwarsa setelah 30 hari.
- Kedaluwarsa session tidak menghapus riwayat.
- Penghapusan riwayat dilakukan secara permanen.
- Data dashboard dihitung dari record yang masih tersedia.
- Seed data hanya menghapus dan mengganti data yang memiliki penanda khusus `demo_seed`.

---

## 8. Testing Requirements

Pengujian mencakup:

### Functional Testing
Memastikan seluruh fitur bekerja sesuai kebutuhan.

### DFA Testing
Memastikan fungsi transisi, accepting state, dan dead state berjalan sesuai definisi formal.

### Integration Testing
Memastikan komunikasi frontend, webhook n8n, dan Data Tables berjalan dengan benar.

### End-to-End Testing
Menggunakan Playwright untuk menguji alur mahasiswa dan dosen.

### Performance Testing
Pengujian dilakukan pada panjang input 1, 5, 13, 20, dan 50 karakter.

Setiap pengukuran performa diulang 10 kali dan mencatat nilai minimum, maksimum, serta rata-rata.

Simulasi beban menggunakan lima pengguna bersamaan.

---

## 9. Acceptance Criteria

Produk dianggap memenuhi kebutuhan apabila:

1. DFA dapat memvalidasi NIM sesuai format 13 digit.
2. Input valid menghasilkan Accepted.
3. Input invalid menghasilkan Rejected.
4. Dead state bekerja sesuai definisi.
5. Simulasi manual dan otomatis berjalan.
6. Trace dapat divisualisasikan.
7. Mahasiswa dapat menggunakan aplikasi tanpa login.
8. Riwayat mahasiswa dibatasi berdasarkan session.
9. Dosen dapat login dan mengelola data.
10. Dashboard menampilkan statistik yang benar.
11. n8n menjadi mesin utama pemrosesan DFA.
12. Data tersimpan di n8n Data Tables.
13. Pengujian fungsional dan integrasi berhasil.
14. Pengujian performa dan analisis kompleksitas tersedia.
15. Dokumentasi teknis dan laporan akademik selesai.

---

## 10. Out of Scope

Fitur berikut tidak termasuk ruang lingkup MVP:

- Integrasi database akademik.
- Pemeriksaan identitas mahasiswa.
- Sistem registrasi mahasiswa.
- QR Code.
- Pengiriman email.
- Notifikasi.
- Pengelolaan denda.
- Public deployment.
- Integrasi SIAKAD.
- Advanced analytics.

---

## 11. Risiko dan Mitigasi

| Risiko | Mitigasi |
|---|---|
| Koneksi internet terganggu | Menyediakan screenshot dan rekaman demo |
| Batas penggunaan n8n Cloud | Mengoptimalkan workflow dan menghindari pemanggilan berulang |
| Kegagalan webhook | Pesan error dan mekanisme retry |
| Keterbatasan Data Tables | Membatasi penggunaan untuk kebutuhan demonstrasi |
| Perbedaan konfigurasi Cloud | Melakukan technical spike sebelum implementasi |
| Request duplikat | Menggunakan request_id untuk idempotency |
| Keterbatasan concurrency | Menguji antrean dan waktu respons pada lima pengguna |

---

## 12. Future Improvements

Pengembangan lanjutan yang dapat dipertimbangkan:

- Integrasi database akademik.
- Export laporan PDF.
- QR Code.
- Pengelolaan akun mahasiswa.
- Analisis performa lanjutan.
- Monitoring workflow yang lebih real-time.
- Deployment publik.

---

## 13. Penutup

DFA-NIM dirancang sebagai aplikasi demonstrasi akademik yang memperlihatkan implementasi Deterministic Finite Automata secara praktis melalui validasi format NIM.

Penggunaan n8n Cloud memungkinkan proses DFA dijalankan melalui workflow automation, sedangkan React menyediakan antarmuka interaktif untuk simulasi, visualisasi, dan pengelolaan hasil validasi.

Dokumen ini menjadi acuan kebutuhan produk selama proses desain, implementasi, pengujian, dan evaluasi DFA-NIM.
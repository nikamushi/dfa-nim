# Product Design Document
# DFA-NIM

| Informasi | Detail |
|---|---|
| Produk | DFA-NIM |
| Dokumen | Product Design |
| Versi | 1.0 |
| Status | Draft |
| Referensi | `docs/prd.md`, `docs/DesignSystem.md` |
| Design Direction | Neo-Brutalism |
| Platform | Responsive Web Application |

---

## 1. Design Overview

### 1.1 Tujuan Desain

Desain DFA-NIM bertujuan menghasilkan aplikasi demonstrasi akademik yang menggabungkan fungsionalitas sistem validasi NIM dengan visualisasi proses Deterministic Finite Automata.

Antarmuka harus mampu menjelaskan proses DFA tanpa membuat pengguna harus memahami seluruh konsep teori automata terlebih dahulu.

Desain mengutamakan:

- Kejelasan informasi.
- Kemudahan penggunaan.
- Visualisasi state yang mudah dipahami.
- Konsistensi ant halaman.
- Tampilan neo-brutalism.
- Responsivitas.
- Kesesuaian dengan konteks akademik.

### 1.2 Design Principles

#### A. Clarity First

Informasi penting seperti input NIM, state aktif, hasil transisi, dan status validasi harus terlihat jelas.

#### B. Explain the Process

Sistem tidak hanya menampilkan Accepted atau Rejected, tetapi juga menjelaskan perjalanan input melalui state DFA.

#### C. Functional Simplicity

Setiap halaman hanya menampilkan informasi dan kontrol yang relevan dengan tugas pengguna.

#### D. Consistent Interaction

Tombol, input, tabel, dialog, dan navigasi menggunakan pola interaksi yang konsisten.

#### E. Academic Transparency

Informasi teknis seperti initial state, accepting state, dead state, dan transition trace harus dapat diperiksa.

---

## 2. Visual Direction

### 2.1 Design Style

DFA-NIM menggunakan gaya Neo-Brutalism dengan karakteristik:

- Warna kontras tinggi.
- Border hitam tebal.
- Hard offset shadow.
- Sudut komponen cenderung persegi.
- Layout geometris.
- Tipografi tegas.
- Elemen visual sederhana.
- Tidak menggunakan gradient.
- Tidak menggunakan efek glassmorphism.
- Tidak menyediakan light/dark mode switch.

### 2.2 Visual Identity

Identitas visual menggunakan kombinasi warna paper, biru elektrik, magenta, hijau neon, dan cyan.

Warna dipakai untuk membangun identitas dan membantu membedakan elemen antarmuka, bukan menggantikan label atau informasi tekstual.

---

## 3. Information Architecture

### 3.1 Public Area

Halaman yang dapat diakses tanpa login:

- Landing Page.
- Student Dashboard.
- Validator.
- Student History.
- DFA Guide.
- Lecturer Login.

### 3.2 Student Area

Navigasi mahasiswa:

1. Dashboard
2. Validator
3. History
4. DFA Guide

Mahasiswa menggunakan anonymous session dan tidak memiliki halaman login.

### 3.3 Lecturer Area

Navigasi dosen:

1. Dashboard
2. History
3. Workflow Management
4. Settings

Detail validasi dibuka dari halaman History.

### 3.4 Navigation Structure

```mermaid
flowchart TD
    A["Landing Page"] --> B["Student Dashboard"]
    A --> C["Lecturer Login"]

    B --> D["Validator"]
    B --> E["Student History"]
    B --> F["DFA Guide"]

    E --> G["Student Validation Detail"]

    C --> H["Lecturer Dashboard"]

    H --> I["Lecturer History"]
    H --> J["Workflow Management"]
    H --> K["Settings"]

    I --> L["Lecturer Validation Detail"]
```

---

## 4. Page Design

### 4.1 Landing Page

**Tujuan:** Memperkenalkan DFA-NIM dan mengarahkan pengguna ke fitur utama.

Elemen:

- Logo atau wordmark DFA-NIM.
- Headline produk.
- Deskripsi singkat.
- Penjelasan fungsi validasi.
- Ringkasan konsep DFA.
- Tombol `Mulai Validasi`.
- Tombol `Login Dosen`.
- Informasi akademik singkat.

Layout:

- Navigation header.
- Hero section.
- Introductory feature section.
- DFA explanation preview.
- Footer.

### 4.2 Student Dashboard

**Tujuan:** Menampilkan ringkasan aktivitas mahasiswa.

Informasi:

- Total validasi.
- Total Accepted.
- Total Rejected.
- Aktivitas terbaru.

Komponen:

- Page heading.
- Summary cards.
- Recent activity list.
- Quick action menuju Validator.

Empty state:

Jika belum ada validasi, sistem menampilkan informasi bahwa belum terdapat aktivitas dan menyediakan tombol menuju Validator.

### 4.3 Validator Page

**Tujuan:** Menyediakan input NIM dan menjalankan validasi.

Elemen:

- Judul halaman.
- Deskripsi aturan NIM.
- Input NIM.
- Character count.
- Tombol mulai validasi.
- Pemilihan mode simulasi.
- Area hasil validasi.

Mode:

- Manual.
- Automatic.

Validasi tetap dijalankan di backend n8n. Frontend hanya mengirim input mentah dan menampilkan hasil.

### 4.4 DFA Simulator

**Tujuan:** Memperlihatkan proses pembacaan karakter dan perpindahan state.

Informasi utama:

- Input asli.
- Posisi karakter.
- Karakter yang sedang dibaca.
- State saat ini.
- State berikutnya.
- Hasil transisi.
- Riwayat state.

Mode Manual:

- Tombol Next.
- Tombol Finish.
- Tombol Reset.
- Indikator posisi pembacaan.

Mode Automatic:

- Tombol Play.
- Tombol Pause.
- Tombol Reset.
- Indikator proses.

Aturan visualisasi:

- State aktif diberikan highlight.
- State yang telah dilewati dibedakan dari state yang belum dilewati.
- Accepting state memiliki penanda visual khusus.
- Dead state memiliki penanda visual khusus.
- Karakter yang sedang diproses diberikan highlight.
- Transisi mengikuti urutan trace dari backend.

State machine DFA tetap menjadi sumber kebenaran. Animasi frontend tidak boleh mengubah hasil validasi.

### 4.5 Validation Result

Hasil validasi ditampilkan setelah proses selesai atau ketika input sudah mencapai dead state.

Informasi:

- Status Accepted atau Rejected.
- Alasan penolakan.
- State akhir.
- Jumlah karakter yang dibaca.
- Ringkasan perjalanan DFA.

Status visual:

- Accepted: hijau.
- Rejected: magenta atau merah yang tetap terbaca.
- Informasi tambahan: biru atau cyan.

Warna selalu disertai label tekstual.

### 4.6 Student History

**Tujuan:** Menampilkan riwayat validasi milik mahasiswa.

Elemen:

- Judul halaman.
- Search NIM.
- Filter status.
- Filter rentang tanggal.
- Daftar atau tabel riwayat.
- Pagination.
- Aksi detail.
- Aksi hapus.

Kolom:

- NIM.
- Status.
- Waktu.
- Aksi.

Mahasiswa hanya dapat mengakses record yang terkait dengan session miliknya.

### 4.7 Student Validation Detail

Informasi:

- NIM.
- Status.
- Timestamp.
- Alasan penolakan.
- Final state.
- Character count.
- Transition trace.
- Visualisasi DFA.

### 4.8 DFA Guide

**Tujuan:** Menyediakan materi pembelajaran mengenai DFA yang digunakan oleh aplikasi.

Bagian:

1. Pengertian DFA.
2. Definisi formal 5-tuple.
3. Himpunan state.
4. Alfabet.
5. Fungsi transisi.
6. Initial state.
7. Accepting state.
8. Dead state.
9. Diagram state DFA-NIM.
10. Contoh input valid dan invalid.

### 4.9 Lecturer Login

Elemen:

- Username.
- Password.
- Tombol login.
- Pesan kesalahan.
- Informasi singkat akses dosen.

Tidak tersedia registrasi publik.

### 4.10 Lecturer Dashboard

Informasi:

- Total validasi.
- Total Accepted.
- Total Rejected.
- Acceptance rate.
- Grafik aktivitas 30 hari.
- Aktivitas terbaru.

Statistik dihitung berdasarkan record yang tersimpan.

### 4.11 Lecturer History

Fitur:

- Pencarian NIM.
- Filter status.
- Filter tanggal.
- Filter session mahasiswa.
- Pagination.
- Detail validasi.
- Hapus record.
- Hapus seluruh riwayat.

Penghapusan seluruh data harus meminta konfirmasi.

### 4.12 Lecturer Validation Detail

Informasi:

- NIM.
- Status.
- Timestamp.
- Rejection reason.
- Final state.
- Character count.
- Transition trace.
- DFA runtime.
- Workflow duration.
- Visualisasi perjalanan DFA.

### 4.13 Workflow Management

**Tujuan:** Menampilkan informasi operasional workflow n8n.

Informasi:

- Nama workflow.
- Status pengelolaan.
- Eksekusi terakhir yang tercatat.
- Durasi.
- Riwayat kegagalan.
- Ringkasan error.

Status aktif atau tidak aktif merupakan status yang dikelola secara manual.

### 4.14 Settings

Bagian:

- Profile.
- Change Password.
- Application Information.

Aturan validasi NIM tidak dapat diubah dari halaman ini.

---

## 5. Interaction Design

### 5.1 Input NIM

- Input menerima karakter yang dimasukkan pengguna.
- Tidak melakukan trim otomatis.
- Tidak menghapus karakter non-digit secara diam-diam.
- Tidak memaksakan panjang maksimal pada frontend.
- Character count hanya menjadi informasi.
- Validasi akhir dilakukan di n8n.

### 5.2 Manual Simulation

Urutan:

1. Pengguna memasukkan NIM.
2. Pengguna memilih mode Manual.
3. Pengguna memulai validasi.
4. Backend menghasilkan trace.
5. Frontend menampilkan initial state.
6. Pengguna menekan Next.
7. Frontend menampilkan transisi berikutnya.
8. Proses berlanjut sampai trace selesai atau dead state tercapai.
9. Pengguna menekan Finish jika proses belum berakhir.
10. Hasil akhir ditampilkan.

Tombol Next tidak aktif ketika trace sudah selesai atau dead state tercapai.

### 5.3 Automatic Simulation

Urutan:

1. Pengguna memasukkan NIM.
2. Pengguna memilih Automatic.
3. Pengguna memulai validasi.
4. Backend menghasilkan trace.
5. Frontend menjalankan animasi sesuai urutan trace.
6. Animasi berhenti ketika seluruh trace selesai atau dead state tercapai.
7. Hasil akhir ditampilkan.

### 5.4 Reset

Reset mengembalikan visualisasi ke initial state menggunakan input yang sama.

Reset tidak mengirim permintaan validasi baru dan tidak membuat record tambahan.

### 5.5 Delete Confirmation

Setiap penghapusan harus memberikan konfirmasi.

Penghapusan permanen tidak menyediakan fitur undo.

### 5.6 Error Handling

Jenis pesan:

- Invalid input.
- Session expired.
- Unauthorized.
- Rate limit.
- Network error.
- Backend unavailable.
- Generic server error.

Pesan kepada pengguna tidak menampilkan stack trace atau detail internal workflow.

---

## 6. State and Data Presentation

### 6.1 Validation Status

| Status | Makna |
|---|---|
| Accepted | Input berakhir di q13 |
| Rejected | Input tidak memenuhi aturan |
| Processing | Proses sedang berjalan |
| Error | Terjadi kegagalan sistem |

Error sistem bukan status hasil DFA dan tidak boleh disimpan sebagai Accepted atau Rejected.

### 6.2 Loading State

Gunakan:

- Loading indicator untuk proses singkat.
- Skeleton untuk pemuatan konten.
- Disabled state pada tombol ketika request sedang berjalan.

### 6.3 Empty State

Setiap halaman yang bergantung pada data harus memiliki empty state.

### 6.4 Error State

Error state memiliki pesan yang jelas dan aksi yang sesuai, misalnya mencoba kembali atau kembali ke halaman sebelumnya.

---

## 7. Responsive Design

### Desktop

- Sidebar untuk navigasi.
- Konten utama menggunakan ruang horizontal yang tersedia.
- Dashboard menggunakan grid cards.
- Tabel menampilkan kolom secara lengkap.

### Tablet

- Sidebar dapat diperkecil atau menjadi drawer.
- Grid cards menyesuaikan lebar.
- Tabel dapat menggunakan horizontal scrolling.

### Mobile

- Navigasi menggunakan drawer atau menu ringkas.
- Cards tersusun vertikal.
- Tabel menggunakan layout responsif.
- Simulator tetap dapat digunakan.
- Tombol utama memiliki area interaksi yang memadai.

---

## 8. Accessibility

- Gunakan semantic HTML.
- Setiap input mempunyai label.
- Tombol mempunyai nama yang jelas.
- Warna bukan satu-satunya pembeda status.
- Kontras teks harus terbaca.
- Navigasi mendukung keyboard.
- Focus state terlihat.
- Animasi mempertimbangkan prefers-reduced-motion.
- Informasi trace tersedia dalam bentuk tekstual, bukan hanya visual.

---

## 9. Design Constraints

1. Tidak ada light/dark mode switch.
2. Tidak menggunakan gradient.
3. Tidak menggunakan glassmorphism.
4. Tidak menggunakan animasi dekoratif berlebihan.
5. Tidak membuat UI admin yang terlalu kompleks.
6. Tidak membuat chart yang tidak diperlukan.
7. Tidak menduplikasi proses DFA di frontend.
8. Tidak menampilkan informasi sensitif kepada mahasiswa lain.

---

## 10. Design Deliverables

Dokumen desain ini menjadi acuan untuk:

- Wireframe.
- Page layout.
- Component design.
- Interaction flow.
- DFA visualization.
- Responsive behavior.
- Frontend implementation.

Detail warna, tipografi, token, komponen, dan aturan visual diatur pada `docs/DesignSystem.md`.

---

## 11. Penutup

Desain DFA-NIM mengutamakan kejelasan dan demonstrasi konsep DFA. Setiap halaman harus mendukung kebutuhan pengguna tanpa menghilangkan aspek akademik dari implementasi automata.

Antarmuka harus mampu menjelaskan bukan hanya hasil validasi, tetapi juga bagaimana hasil tersebut diperoleh melalui proses transisi state.
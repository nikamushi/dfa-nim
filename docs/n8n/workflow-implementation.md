# Workflow Implementation Standards

**Lokasi:** `docs/n8n/workflow-implementation.md`  
**Proyek:** DFA-NIM  
**Platform:** n8n Cloud

---

## 1. Tujuan

Dokumen ini menetapkan standar implementasi seluruh workflow n8n dalam DFA-NIM.

Tujuannya:

1. Menjaga konsistensi struktur dan penamaan workflow.
2. Memisahkan tanggung jawab setiap workflow.
3. Memastikan validasi NIM dilakukan oleh DFA Engine sebagai sumber kebenaran.
4. Menjaga keamanan autentikasi dan pengelolaan token.
5. Menstandarkan penanganan error dan pencatatan aktivitas.
6. Mempermudah pengujian, pemeliharaan, dan debugging.

Dokumen ini merupakan pedoman implementasi umum. Detail urutan node dan konfigurasi setiap workflow dijelaskan dalam dokumen workflow masing-masing.

## 2. Daftar Workflow

| ID | Nama Workflow | Tanggung Jawab |
|---|---|---|
| WF-01 | Student API | API untuk mahasiswa dan sesi anonim |
| WF-02 | Lecturer API | API untuk dosen dan autentikasi dosen |
| WF-03 | DFA Engine | Memproses input NIM menggunakan DFA |
| WF-04 | Shared Authentication | Pemeriksaan token dan sesi |
| WF-05 | Error Monitoring | Mencatat kegagalan workflow |
| WF-06 | Demo Seed | Menyiapkan data demonstrasi |

### 2.1 Prinsip Pemisahan

- WF-01 dan WF-02 menjadi pintu masuk API.
- WF-03 menjadi satu-satunya implementasi algoritma DFA.
- WF-04 menangani proses autentikasi bersama.
- WF-05 menangani pencatatan kegagalan.
- WF-06 hanya digunakan untuk menyiapkan data demonstrasi.

Workflow tidak boleh menduplikasi logika DFA, autentikasi, atau proses lain yang sudah menjadi tanggung jawab workflow bersama.

Pemisahan workflow harus tetap sederhana. Tidak semua operasi perlu dijadikan sub-workflow tersendiri.

## 3. Standar Penamaan

Gunakan nama workflow yang konsisten:

`DFA-NIM | WF-XX | Nama Workflow`

Contoh:

- `DFA-NIM | WF-01 | Student API`
- `DFA-NIM | WF-02 | Lecturer API`
- `DFA-NIM | WF-03 | DFA Engine`
- `DFA-NIM | WF-04 | Shared Authentication`
- `DFA-NIM | WF-05 | Error Monitoring`
- `DFA-NIM | WF-06 | Demo Seed`

Gunakan nama node yang menjelaskan fungsi, bukan nama generik seperti `Code`, `HTTP Request`, atau `Data Table`.

Contoh:

- `Validate Student Session`
- `Read Validation History`
- `Execute DFA`
- `Create Validation Record`
- `Build API Response`
- `Log Workflow Failure`

Nama node harus singkat, konsisten, dan mudah dipahami ketika workflow diperiksa.

## 4. Standar Struktur Workflow

Workflow API secara umum mengikuti urutan berikut:

1. Trigger atau Webhook.
2. Pemeriksaan dan normalisasi request.
3. Validasi autentikasi dan otorisasi.
4. Validasi input.
5. Pemanggilan proses bisnis atau sub-workflow.
6. Operasi Data Tables jika diperlukan.
7. Penyusunan response.
8. Pengiriman response.

Urutan tersebut merupakan pola umum, bukan kewajiban bahwa setiap workflow harus memiliki semua langkah.

### 4.1 Prinsip Struktur

- Setiap workflow mempunyai satu tanggung jawab utama.
- Hindari node yang menjalankan beberapa tanggung jawab berbeda.
- Hindari pengulangan logika yang sama.
- Gunakan sub-workflow jika proses benar-benar digunakan bersama atau perlu dipisahkan secara jelas.
- Hindari membuat sub-workflow untuk operasi sederhana yang hanya digunakan satu kali.
- Pastikan setiap jalur eksekusi menghasilkan response yang sesuai untuk API.

## 5. Standar Webhook dan API Response

Workflow API menggunakan Webhook sebagai pintu masuk request dari frontend.

Konfigurasi dan perilaku webhook harus diverifikasi langsung pada n8n Cloud yang digunakan.

### 5.1 Ketentuan Request

- Gunakan metode HTTP sesuai kontrak API.
- Gunakan JSON untuk request dan response.
- Periksa keberadaan field wajib.
- Jangan menganggap input dari browser selalu valid.
- Jangan mempercayai `session_id` atau identitas pengguna yang dikirim langsung oleh frontend.
- Gunakan token autentikasi untuk menentukan identitas sesi.

### 5.2 Ketentuan Response

Response API harus mengikuti kontrak pada:

`docs/api/API-SPECIFICATION.md`

Gunakan format JSON yang konsisten.

Response sukses minimal memuat:

- `success`
- `data`
- `message` jika diperlukan

Response error minimal memuat:

- `success`
- `error.code`
- `error.message`

Status HTTP harus sesuai dengan jenis hasil.

**Penting:** NIM yang tidak diterima oleh DFA bukan berarti API mengalami error. Proses validasi yang berhasil dijalankan tetapi menghasilkan status Rejected tetap merupakan response bisnis yang berhasil diproses.

### 5.3 Vite Proxy

Frontend mengakses endpoint lokal `/api`, kemudian Vite meneruskan request ke webhook n8n Cloud.

Alur:

`React Frontend → Vite Proxy → n8n Cloud Webhook`

Pengujian proxy harus memastikan:

- Path diteruskan dengan benar.
- HTTP method tidak berubah.
- Header `Authorization` diteruskan.
- Content-Type JSON diteruskan.
- Request body tidak berubah.
- Status HTTP diteruskan.
- Response body diteruskan.
- Error dari n8n dapat ditangani frontend.

URL webhook disimpan sebagai konfigurasi server-side Vite melalui environment variable, bukan ditanam sebagai konfigurasi rahasia di kode frontend.

Vite proxy hanya menjadi solusi untuk lingkungan development lokal. Jangan menganggap konfigurasi ini otomatis menjadi solusi deployment production.

## 6. Standar Penggunaan Code Node

Code Node digunakan untuk transformasi data dan logika yang memang memerlukan JavaScript.

### 6.1 Ketentuan

- Gunakan JavaScript yang sederhana dan mudah diperiksa.
- Hindari fungsi atau abstraksi yang tidak diperlukan.
- Hindari duplikasi logika.
- Gunakan nama variabel yang deskriptif.
- Tangani nilai `null`, `undefined`, dan tipe data yang tidak sesuai.
- Jangan mengandalkan package eksternal yang belum tersedia di n8n Cloud.
- Gunakan built-in module hanya jika didukung oleh lingkungan n8n yang digunakan.

### 6.2 Batasan Dependency

Jangan mengasumsikan bahwa package npm eksternal dapat dipasang atau diimpor ke Code Node n8n Cloud.

Khusus autentikasi dosen, implementasi menggunakan scrypt dengan salt acak.

Sebelum implementasi autentikasi diselesaikan, lakukan technical spike untuk memastikan:

- Modul `crypto` dapat digunakan.
- Fungsi `scrypt` tersedia.
- Proses pembuatan hash dan verifikasi berjalan.
- Hasil verifikasi konsisten.
- Implementasi tidak membutuhkan package eksternal yang tidak didukung.

Jangan mengganti scrypt dengan SHA-256 untuk menyimpan password.

SHA-256 hanya digunakan untuk hash token acak berentropi tinggi sesuai rancangan autentikasi.

## 7. Standar Data Tables

Seluruh penyimpanan data aplikasi menggunakan n8n Data Tables.

Tabel yang digunakan:

1. `validation_history`
2. `anonymous_sessions`
3. `lecturer_accounts`
4. `workflow_monitoring`

### 7.1 Ketentuan Operasi

- Gunakan tabel sesuai tanggung jawab datanya.
- Periksa hasil operasi sebelum membangun response.
- Tangani kondisi data kosong.
- Jangan menganggap operasi Data Tables mempunyai jaminan transaksi seperti database SQL.
- Jangan mengasumsikan operasi baca dan tulis bersifat atomic.
- Jangan mengandalkan constraint unik yang belum diverifikasi.
- Gunakan native row ID sebagai identitas record.
- Simpan trace DFA sebagai JSON string sesuai rancangan.

### 7.2 Konsistensi Data

Setiap record validasi harus mempunyai referensi sesi internal yang sesuai.

Identitas sesi ditentukan backend setelah token diverifikasi.

Jangan menggunakan `session_id` dari request browser sebagai dasar otorisasi.

### 7.3 Idempotensi

Setiap tindakan validasi baru menggunakan `request_id` baru.

Pengulangan request akibat retry untuk tindakan yang sama menggunakan `request_id` yang sama.

Namun, karena Data Tables tidak menjamin uniqueness dan atomicity, mekanisme ini hanya bersifat best-effort.

Jangan menyatakan bahwa sistem menjamin exactly-once processing.

## 8. Standar Keamanan

### 8.1 Token dan Password

- Jangan menyimpan password dalam bentuk plaintext.
- Jangan menyimpan token mentah di Data Tables.
- Simpan hash token di backend.
- Token mahasiswa disimpan di `localStorage`.
- Token dosen disimpan di `sessionStorage`.
- Jangan mengirim token melalui URL atau query parameter.
- Jangan mencatat token atau password ke execution log.
- Periksa expiry token di backend pada setiap operasi yang memerlukan autentikasi.

### 8.2 Otorisasi

Mahasiswa hanya dapat mengakses dan menghapus riwayat milik sesi anonimnya sendiri.

Dosen yang sudah terautentikasi dapat mengakses riwayat seluruh mahasiswa sesuai hak akses yang ditetapkan.

Backend harus memeriksa kepemilikan record sebelum melakukan operasi detail atau penghapusan.

### 8.3 Secret Management

- Jangan menanam password dosen, salt, atau token rahasia di frontend.
- Jangan memasukkan kredensial ke dalam file publik.
- Jangan menampilkan informasi sensitif pada response error.
- Gunakan konfigurasi dan mekanisme penyimpanan kredensial yang tersedia pada n8n Cloud jika diperlukan.

## 9. Standar Error Handling

Setiap workflow harus mempunyai penanganan error yang dapat dipahami dan ditelusuri.

### 9.1 Kategori Error

| Kategori | Contoh | Penanganan |
|---|---|---|
| Validation Error | Field wajib kosong | Response 400 |
| Authentication Error | Token tidak valid | Response 401 |
| Authorization Error | Akses tidak diizinkan | Response 403 |
| Not Found | Record tidak ditemukan | Response 404 |
| Rate Limit | Batas request terlampaui | Response 429 |
| Internal Error | Kesalahan pemrosesan | Response 500 |
| Service Error | Layanan tidak tersedia | Response 503 |

Kode error dan struktur response mengikuti `docs/api/error-codes.md`.

### 9.2 Prinsip Penanganan

- Jangan mengirim stack trace ke frontend.
- Jangan mengubah error internal menjadi status Rejected DFA.
- Jangan menyimpan validasi sebagai record sukses jika proses DFA belum selesai.
- Jika penyimpanan record gagal, jangan memberikan kesan bahwa hasil sudah tersimpan.
- Pertahankan input frontend agar pengguna dapat mencoba kembali.
- Berikan pesan yang cukup jelas tanpa membocorkan detail internal.

### 9.3 Error Monitoring

Workflow WF-05 digunakan untuk mencatat kegagalan workflow.

Gunakan mekanisme Error Trigger sesuai dukungan n8n Cloud.

Verifikasi apakah informasi berikut tersedia pada execution yang gagal:

- Nama workflow.
- Execution ID.
- Waktu mulai.
- Waktu selesai jika tersedia.
- Status.
- Pesan error.
- Durasi jika dapat dihitung.

Field yang tidak tersedia boleh bernilai `null`.

## 10. Standar Logging dan Monitoring

Logging digunakan untuk membantu evaluasi dan debugging, bukan untuk menyimpan seluruh isi request secara sembarangan.

Informasi yang relevan:

- Workflow name.
- Execution ID.
- Execution status.
- Started timestamp.
- Finished timestamp.
- Duration.
- Error summary jika terjadi kegagalan.

Timestamp disimpan dalam UTC.

Tampilan aplikasi menggunakan zona waktu `Asia/Makassar` atau WITA.

Jangan mencatat:

- Password.
- Token mentah.
- Salt autentikasi.
- Informasi rahasia lain.
- Isi request sensitif yang tidak diperlukan.

Status aktif atau tidak aktif workflow pada dashboard dikelola secara manual. Jangan mengklaim bahwa status tersebut diperoleh secara real-time melalui API n8n.

## 11. Standar DFA Engine

WF-03 merupakan satu-satunya tempat implementasi algoritma DFA.

Ketentuan:

1. Input diterima sebagai string.
2. Karakter diproses secara berurutan.
3. Hanya ASCII digit `0–9` yang dapat melanjutkan transisi normal.
4. Panjang tepat 13 digit menghasilkan state akhir `q13`.
5. Karakter non-digit mengarahkan mesin ke `qE`.
6. Karakter setelah digit ke-13 juga mengarahkan mesin ke `qE`.
7. `qE` merupakan dead state.
8. Hasil akhir dan trace dikembalikan kepada workflow pemanggil.

Frontend tidak boleh menjalankan ulang algoritma DFA secara terpisah.

Frontend hanya menampilkan trace yang dikembalikan WF-03.

Detail formal dan pseudocode terdapat pada:

`docs/n8n/dfa-engine.md`

## 12. Standar Pengujian Workflow

Setiap workflow harus diuji sebelum digunakan oleh frontend.

### 12.1 Pengujian Dasar

- Jalur sukses.
- Input tidak valid.
- Field wajib tidak tersedia.
- Data kosong.
- Token tidak valid.
- Token kedaluwarsa.
- Record tidak ditemukan.
- Operasi Data Tables gagal.
- Error internal.
- Retry request.

### 12.2 Pengujian Integrasi

Pastikan:

- WF-01 dapat memanggil WF-03.
- WF-01 dan WF-02 dapat menggunakan WF-04.
- WF-05 dapat menerima kegagalan yang diharapkan.
- WF-06 tidak menghapus data asli.
- Semua response sesuai kontrak API.
- Vite proxy dapat meneruskan request dan response.

### 12.3 Pengujian DFA

Gunakan contoh berikut:

| Input | Hasil |
|---|---|
| `2411102441317` | Accepted |
| `2511102441110` | Accepted |
| `0011102441317` | Accepted |
| `241110244131` | Rejected |
| `24111024413177` | Rejected |
| `24111024A1317` | Rejected |
| String kosong | Rejected |

Detail pengujian dan kriteria penerimaan terdapat dalam PRD dan dokumen testing.

## 13. Urutan Implementasi

Implementasi dilakukan bertahap agar ketergantungan teknis dapat diverifikasi lebih awal.

| Urutan | Pekerjaan | Hasil |
|---|---|---|
| 1 | Technical Spike | Verifikasi keterbatasan n8n Cloud |
| 2 | Data Tables Setup | Empat tabel tersedia |
| 3 | WF-03 DFA Engine | Mesin DFA dapat diuji |
| 4 | WF-04 Shared Authentication | Pemeriksaan token berfungsi |
| 5 | WF-01 Student API | Operasi mahasiswa berfungsi |
| 6 | WF-02 Lecturer API | Operasi dosen berfungsi |
| 7 | WF-05 Error Monitoring | Kegagalan tercatat |
| 8 | WF-06 Demo Seed | Data demonstrasi tersedia |
| 9 | Integration Testing | Integrasi frontend dan backend teruji |

Urutan dapat disesuaikan jika hasil technical spike menunjukkan keterbatasan platform.

## 14. Aktivasi dan Pemeliharaan

Sebelum workflow digunakan:

1. Periksa seluruh node dan koneksi.
2. Jalankan pengujian manual.
3. Periksa hasil execution.
4. Periksa response webhook.
5. Pastikan tidak ada secret yang terekspos.
6. Pastikan Data Tables yang digunakan benar.
7. Aktifkan workflow sesuai kebutuhan.

Setelah perubahan:

- Uji kembali jalur utama.
- Uji jalur error yang terdampak.
- Periksa workflow yang bergantung pada workflow tersebut.
- Simpan export JSON workflow setelah perubahan penting.

## 15. Backup dan Versioning

Backup dilakukan secara manual karena proyek menggunakan n8n Cloud.

Minimal simpan:

- Export JSON setiap workflow.
- Export CSV Data Tables.
- Dokumentasi konfigurasi.
- Catatan perubahan penting.

Lakukan backup:

- Sebelum perubahan besar.
- Setelah milestone penting.
- Sebelum demonstrasi akhir.

Jangan menyimpan token aktif atau password plaintext dalam dokumentasi maupun repository.

## 16. Batasan Implementasi

DFA-NIM merupakan demonstrator akademik, bukan sistem produksi berskala besar.

Batasan yang harus dipahami:

1. n8n Data Tables bukan pengganti database relasional penuh.
2. Operasi tertentu tidak menjamin atomicity.
3. Idempotensi hanya best-effort.
4. Rate limiting tidak menjamin perlindungan terhadap konkurensi tinggi.
5. Status workflow pada dashboard tidak selalu real-time.
6. Vite proxy ditujukan untuk lingkungan development lokal.
7. Ketersediaan API dan fitur n8n Cloud bergantung pada paket yang digunakan.
8. Ketersediaan modul kriptografi harus diverifikasi sebelum autentikasi dosen diselesaikan.

Batasan ini harus dijelaskan dalam laporan akhir.

## 17. Implementation Checklist

### Struktur

- [ ] Semua workflow menggunakan penamaan konsisten.
- [ ] Tanggung jawab workflow tidak tumpang tindih.
- [ ] Tidak ada duplikasi implementasi DFA.
- [ ] Sub-workflow hanya dibuat jika memang diperlukan.

### Keamanan

- [ ] Tidak ada password plaintext.
- [ ] Token mentah tidak disimpan di Data Tables.
- [ ] Session ownership diverifikasi backend.
- [ ] Expiry token diperiksa backend.
- [ ] Tidak ada secret pada frontend atau log.

### Data

- [ ] Empat Data Tables tersedia.
- [ ] Operasi CRUD sudah diuji.
- [ ] Error penyimpanan ditangani.
- [ ] Seed dapat dijalankan ulang tanpa menghapus data asli.
- [ ] Keterbatasan idempotensi dipahami.

### DFA

- [ ] DFA berjalan di WF-03.
- [ ] Semua transisi sesuai spesifikasi.
- [ ] Trace dikembalikan dengan benar.
- [ ] Frontend hanya merender trace.
- [ ] Kasus normal dan edge case lulus.

### Integrasi

- [ ] Webhook dapat menerima request.
- [ ] Vite proxy berfungsi.
- [ ] Authorization header diteruskan.
- [ ] Response JSON sesuai kontrak API.
- [ ] Error dapat ditangani frontend.

### Pemeliharaan

- [ ] Error Monitoring diuji.
- [ ] Workflow JSON diekspor.
- [ ] Data Tables di-backup.
- [ ] Dokumentasi diperbarui setelah perubahan.

---

## 18. Definition of Done

Standar implementasi workflow dianggap terpenuhi apabila:

1. Seluruh workflow yang diperlukan telah dibuat.
2. Setiap workflow menjalankan tanggung jawabnya sesuai spesifikasi.
3. DFA Engine menghasilkan status dan trace yang benar.
4. Autentikasi dan otorisasi berjalan sesuai rancangan.
5. Data Tables dapat digunakan sesuai kebutuhan.
6. Response API konsisten.
7. Error dapat ditangani tanpa membocorkan informasi internal.
8. Integrasi frontend dan n8n Cloud berhasil.
9. Pengujian dasar dan integrasi telah dilakukan.
10. Dokumentasi dan backup workflow tersedia.

**Dokumen terkait:**
- `docs/n8n/workflow-overview.md`
- `docs/n8n/dfa-engine.md`
- `docs/n8n/data-tables.md`
- `docs/api/API-SPECIFICATION.md`
- `docs/api/authentication.md`
- `docs/api/error-codes.md`
- `docs/technical-audit.md`

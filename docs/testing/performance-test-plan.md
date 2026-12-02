# Performance Test Plan — DFA-NIM

**Lokasi:** `docs/testing/performance-test-plan.md`  
**Status:** Spesifikasi pengujian performa

## 1. Tujuan

Pengujian performa bertujuan mengukur efisiensi DFA-NIM dari sisi algoritma, backend workflow, dan pengalaman pengguna.

Tujuan khusus:

1. Mengukur runtime algoritma DFA.
2. Mengevaluasi kompleksitas waktu dan ruang DFA.
3. Mengukur durasi eksekusi workflow n8n.
4. Mengukur waktu respons dari browser hingga hasil diterima.
5. Mengamati dampak beberapa request secara bersamaan.
6. Mengidentifikasi bottleneck pada frontend, proxy, n8n, atau Data Tables.

## 2. Ruang Lingkup Pengukuran

Pengukuran dibagi menjadi tiga lapisan.

| Lapisan | Metrik | Titik pengukuran |
|---|---|---|
| DFA Engine | DFA runtime | Di sekitar eksekusi DFA pada WF-03 |
| Backend | Workflow duration | Awal hingga akhir pemrosesan workflow |
| End-to-End | Client response time | Browser mengirim request hingga menerima response |

Ketiga metrik tidak boleh dianggap sebagai metrik yang sama.

### 2.1 DFA Runtime

Mengukur waktu yang dibutuhkan WF-03 untuk:
- Membaca karakter input.
- Melakukan transisi state.
- Menghasilkan status akhir.
- Membentuk transition trace.

Pengukuran harus menggunakan timer beresolusi tinggi yang tersedia pada lingkungan Code node n8n Cloud. Ketersediaan dan perilaku timer harus diverifikasi terlebih dahulu.

### 2.2 Workflow Duration

Mengukur durasi proses backend, termasuk operasi yang berada dalam cakupan workflow yang diukur.

Durasi ini dapat mencakup:
- Validasi autentikasi.
- Pemanggilan WF-03.
- Operasi Data Tables.
- Pembentukan response.

Tetapkan titik awal dan akhir secara konsisten. Jangan membandingkan durasi yang memiliki cakupan berbeda.

### 2.3 Client Response Time

Mengukur waktu dari saat browser memulai request hingga response diterima.

Metrik ini mencakup:
- Frontend.
- Vite proxy.
- Jaringan internet.
- n8n Cloud.
- Data Tables.
- Pengembalian response.

Metrik ini paling mendekati waktu tunggu yang dirasakan pengguna, tetapi dapat berubah akibat kondisi jaringan.

## 3. Analisis Kompleksitas DFA

### 3.1 Kompleksitas Waktu

DFA memproses input secara berurutan, satu karakter pada setiap transisi.

Untuk panjang input \(n\), kompleksitas waktu teoritis:

\[
T(n)=O(n)
\]

Setiap karakter membutuhkan satu pemeriksaan karakter dan satu transisi state.

Untuk input yang memenuhi aturan, DFA membaca tepat 13 karakter.

Untuk input yang tidak valid, implementasi dapat berhenti lebih awal setelah menemukan:
- Karakter non-digit.
- Karakter ke-14.

Dengan demikian, untuk implementasi dengan batas validasi 13 digit dan early termination, jumlah karakter yang diproses maksimal 14.

### 3.2 Kompleksitas Ruang

State aktif DFA hanya memerlukan satu state pada setiap langkah.

Kompleksitas ruang state machine:

\[
S(n)=O(1)
\]

Namun, jika seluruh transition trace disimpan, kebutuhan memori trace bertambah mengikuti jumlah karakter yang diproses:

\[
S_{\text{trace}}(n)=O(n)
\]

Untuk implementasi dengan early termination dan batas input 13 digit, panjang trace juga dibatasi.

### 3.3 Catatan Interpretasi

Jangan menyimpulkan kompleksitas hanya berdasarkan runtime pada satu input.

Kompleksitas harus dijelaskan berdasarkan struktur algoritma dan jumlah operasi terhadap panjang input.

Pengukuran runtime berfungsi sebagai bukti empiris pendukung analisis teoritis.

## 4. Variasi Input Pengujian

Gunakan panjang input berikut:

| Panjang | Jenis Input | Tujuan |
|---:|---|---|
| 1 | Digit | Mengukur input pendek |
| 5 | Digit | Mengukur input pendek-menengah |
| 13 | Digit | Input valid sesuai aturan |
| 20 | Digit | Menguji input terlalu panjang |
| 50 | Digit | Menguji input panjang dan early termination |

Untuk setiap panjang, siapkan:
- Input yang seluruh karakternya digit.
- Input yang mengandung karakter non-digit untuk pengujian tambahan.
- Input yang menyebabkan early termination pada posisi berbeda.

Input 13 digit digunakan untuk mengukur jalur valid penuh. Input 20 dan 50 digit digunakan untuk memeriksa bahwa implementasi tidak terus memproses karakter setelah kondisi penolakan ditemukan.

## 5. Prosedur Pengukuran DFA Runtime

### 5.1 Persiapan

1. Pastikan WF-03 telah aktif dan berhasil diuji.
2. Pastikan Code node menggunakan implementasi final.
3. Pastikan trace dihasilkan dengan format yang sama pada seluruh pengujian.
4. Pastikan tidak ada operasi tambahan yang berubah di antara pengukuran.
5. Siapkan input dengan panjang yang ditentukan.

### 5.2 Prosedur

1. Jalankan WF-03 dengan input pengujian.
2. Catat waktu sebelum eksekusi inti DFA.
3. Jalankan pemrosesan DFA dan pembentukan trace.
4. Catat waktu setelah proses selesai.
5. Hitung selisih waktu.
6. Ulangi pengukuran sebanyak 10 kali untuk setiap variasi input.
7. Catat hasil setiap pengulangan.
8. Hitung mean, minimum, dan maksimum.

Gunakan timer yang sesuai dengan lingkungan Code node dan konsisten untuk seluruh percobaan.

### 5.3 Batas Pengukuran

DFA runtime sebaiknya tidak mencakup:
- Pemanggilan workflow lain.
- Operasi Data Tables.
- Waktu tunggu jaringan.
- Rendering frontend.
- Animasi simulasi.

Jika timer mengukur pembentukan trace bersama proses DFA, tuliskan secara eksplisit bahwa metrik tersebut adalah runtime DFA beserta pembentukan trace.

## 6. Prosedur Pengukuran Workflow Duration

1. Jalankan validasi melalui endpoint normal.
2. Catat waktu mulai pada batas proses yang telah ditentukan.
3. Jalankan autentikasi dan validasi request.
4. Jalankan WF-03.
5. Simpan record ke Data Tables.
6. Bentuk response.
7. Catat waktu selesai.
8. Ulangi sebanyak 10 kali untuk setiap variasi input.

Pastikan definisi workflow duration konsisten.

Jika menggunakan durasi eksekusi yang disediakan n8n, jelaskan cakupan pengukurannya dan jangan menyamakannya dengan DFA runtime.

## 7. Prosedur Pengukuran Client Response Time

Gunakan browser Chrome sebagai browser utama.

1. Buka aplikasi lokal.
2. Pastikan frontend sudah siap.
3. Mulai pengukuran tepat sebelum request validasi dikirim.
4. Kirim request melalui Vite proxy.
5. Tunggu response dari n8n.
6. Catat waktu ketika response diterima.
7. Hitung selisih waktu.
8. Ulangi 10 kali untuk setiap variasi input.

Gunakan `performance.now()` pada frontend untuk mengukur durasi request.

Jangan memasukkan waktu animasi DFA yang berjalan setelah response diterima ke dalam client response time. Jika ingin mengukur durasi animasi, catat sebagai metrik terpisah.

## 8. Pengujian Pengguna Bersamaan

### 8.1 Tujuan

Pengujian dilakukan untuk mengamati perilaku aplikasi ketika menerima beberapa request dalam waktu berdekatan.

Jumlah pengguna simulasi:

**5 pengguna bersamaan.**

Pengujian ini bukan pengujian kapasitas produksi.

### 8.2 Skenario

| ID | Skenario | Tujuan |
|---|---|---|
| CON-01 | Satu pengguna mengirim validasi | Baseline |
| CON-02 | Dua pengguna mengirim validasi | Mengamati peningkatan beban |
| CON-03 | Lima pengguna mengirim validasi bersamaan | Mengamati perilaku concurrency |
| CON-04 | Lima pengguna membuka dashboard | Mengamati pembacaan Data Tables |
| CON-05 | Lima pengguna membuka riwayat | Mengamati pembacaan dan pagination |

### 8.3 Prosedur

1. Siapkan lima sesi anonim berbeda.
2. Pastikan masing-masing sesi memiliki token valid.
3. Jalankan request menggunakan lima worker atau lima browser context.
4. Mulai request dalam waktu yang berdekatan.
5. Catat waktu mulai dan waktu selesai setiap request.
6. Catat status response.
7. Catat apakah terjadi antrean atau kegagalan.
8. Ulangi pengujian jika hasil awal dipengaruhi gangguan jaringan yang tidak representatif.

Gunakan input sintetis. Jangan menggunakan lima browser yang berbagi satu sesi anonim jika tujuan pengujian adalah mewakili lima pengguna berbeda.

### 8.4 Interpretasi

n8n Cloud dapat memiliki batas concurrency sesuai paket dan konfigurasi akun.

Karena itu:
- Request dapat diproses secara bersamaan atau mengantre.
- Jangan mengasumsikan lima request selalu berjalan paralel.
- Catat indikasi antrean jika terlihat.
- Catat keterbatasan paket n8n yang digunakan.
- Jangan menyimpulkan kapasitas produksi dari lima pengguna simulasi.

## 9. Metrik yang Dicatat

| Metrik | Satuan | Keterangan |
|---|---|---|
| DFA runtime | ms | Pemrosesan DFA |
| Workflow duration | ms | Durasi workflow sesuai batas ukur |
| Client response time | ms | Waktu request hingga response |
| Minimum | ms | Nilai terkecil |
| Maximum | ms | Nilai terbesar |
| Mean | ms | Rata-rata |
| Success rate | % | Request berhasil dibanding total |
| Failed request | jumlah | Request gagal |
| Concurrent request | jumlah | Request yang dikirim bersamaan |

### 9.1 Rumus Mean

\[
\bar{x}=\frac{\sum_{i=1}^{n}x_i}{n}
\]

Dengan:
- \(x_i\): waktu pengukuran ke-i.
- \(n\): jumlah pengukuran.

### 9.2 Minimum dan Maximum

\[
x_{\min}=\min(x_1,x_2,\ldots,x_n)
\]

\[
x_{\max}=\max(x_1,x_2,\ldots,x_n)
\]

### 9.3 Success Rate

\[
SuccessRate=\frac{SuccessfulRequests}{TotalRequests}\times100\%
\]

Request yang menerima hasil Rejected dari DFA tetap dianggap berhasil secara teknis apabila workflow memproses dan mengembalikan hasil sesuai kontrak API.

HTTP error, timeout, dan kegagalan workflow dihitung sebagai kegagalan request.

## 10. Template Hasil Pengukuran

### 10.1 DFA Runtime

| Panjang Input | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Run 6 | Run 7 | Run 8 | Run 9 | Run 10 | Mean | Min | Max |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | - | - | - | - | - | - | - | - | - | - | - | - | - |
| 5 | - | - | - | - | - | - | - | - | - | - | - | - | - |
| 13 | - | - | - | - | - | - | - | - | - | - | - | - | - |
| 20 | - | - | - | - | - | - | - | - | - | - | - | - | - |
| 50 | - | - | - | - | - | - | - | - | - | - | - | - | - |

Satuan seluruh nilai: milidetik.

### 10.2 Workflow Duration dan Client Response Time

| Panjang Input | Mean Workflow | Min Workflow | Max Workflow | Mean Client | Min Client | Max Client |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | - | - | - | - | - | - |
| 5 | - | - | - | - | - | - |
| 13 | - | - | - | - | - | - |
| 20 | - | - | - | - | - | - |
| 50 | - | - | - | - | - | - |

Satuan seluruh nilai: milidetik.

### 10.3 Concurrent Test

| Skenario | Jumlah Pengguna | Berhasil | Gagal | Mean Response | Catatan |
|---|---:|---:|---:|---:|---|
| Baseline | 1 | - | - | - | - |
| Dua pengguna | 2 | - | - | - | - |
| Lima pengguna | 5 | - | - | - | - |

## 11. Visualisasi Hasil

Laporan akhir disarankan memiliki:

1. Grafik panjang input terhadap DFA runtime.
2. Grafik perbandingan DFA runtime, workflow duration, dan client response time.
3. Grafik perbandingan response time pada satu, dua, dan lima pengguna.
4. Tabel ringkasan minimum, maksimum, dan mean.

Grafik harus menggunakan data pengukuran aktual, bukan data simulasi atau angka perkiraan.

## 12. Faktor yang Mempengaruhi Hasil

Hasil pengujian dapat dipengaruhi oleh:

- Latensi internet.
- Kondisi server n8n Cloud.
- Batas concurrency paket.
- Waktu antrean eksekusi.
- Operasi Data Tables.
- Beban browser.
- Kondisi komputer pengujian.
- Jumlah record pada tabel.
- Variasi kondisi jaringan.

Catat faktor yang relevan agar interpretasi hasil tidak berlebihan.

## 13. Kriteria Evaluasi

Pengujian performa dinyatakan selesai apabila:

- DFA runtime berhasil diukur.
- Workflow duration berhasil diukur.
- Client response time berhasil diukur.
- Setiap variasi input memiliki 10 pengukuran.
- Pengujian concurrency lima pengguna telah dilakukan.
- Hasil minimum, maksimum, dan mean tersedia.
- Grafik dibuat berdasarkan hasil aktual.
- Analisis Big-O dijelaskan secara terpisah dari hasil empiris.
- Keterbatasan lingkungan n8n Cloud dicatat.

Dokumen ini tidak menetapkan target latency produksi. Hasil digunakan untuk evaluasi demonstrator akademik dan harus dianalisis berdasarkan kondisi pengujian sebenarnya.

## 14. Format Kesimpulan Performa

Kesimpulan akhir harus menjawab:

1. Apakah runtime DFA menunjukkan perilaku yang konsisten dengan kompleksitas teoritis?
2. Bagaimana perbedaan DFA runtime dan workflow duration?
3. Seberapa besar pengaruh jaringan terhadap client response time?
4. Apakah terdapat indikasi antrean pada pengujian lima pengguna?
5. Apakah Data Tables memberikan kontribusi signifikan terhadap waktu respons?
6. Apa keterbatasan pengujian yang perlu dipertimbangkan?

Jangan menyatakan bahwa sistem mampu menangani beban produksi hanya berdasarkan pengujian lima pengguna.

## 15. Referensi Dokumen

- `docs/prd.md`
- `docs/architecture.md`
- `docs/n8n/dfa-engine.md`
- `docs/n8n/workflow-implementation.md`
- `docs/n8n/data-tables.md`
- `docs/testing/test-plan.md`

---

**Catatan implementasi:** Sebelum pengukuran, lakukan uji teknis kecil untuk memastikan timer beresolusi tinggi tersedia pada Code node n8n Cloud dan batas pengukuran tidak mencakup waktu tunggu eksternal secara tidak sengaja.
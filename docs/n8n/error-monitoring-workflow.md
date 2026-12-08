# Error Monitoring Workflow

**Lokasi:** `docs/n8n/error-monitoring-workflow.md`  
**Workflow:** WF-05 — Error Monitoring  
**Platform:** n8n Cloud  
**Pengguna informasi:** Dosen

---

## 1. Tujuan

WF-05 bertanggung jawab mencatat kegagalan eksekusi workflow DFA-NIM.

Tujuannya:

1. Menangkap kegagalan workflow.
2. Menyimpan informasi kegagalan ke `workflow_monitoring`.
3. Menyediakan data monitoring untuk WF-02.
4. Membantu proses debugging.
5. Menyediakan riwayat kegagalan untuk evaluasi teknis.

WF-05 bukan sistem observability berskala produksi. Workflow ini merupakan mekanisme monitoring sederhana untuk demonstrator akademik.

## 2. Cakupan Monitoring

Workflow yang dipantau:

| ID | Workflow |
|---|---|
| WF-01 | Student API |
| WF-02 | Lecturer API |
| WF-03 | DFA Engine |
| WF-04 | Shared Authentication |
| WF-06 | Demo Seed |

WF-05 tidak perlu memantau dirinya sendiri pada rancangan awal.

## 3. Arsitektur

WF-05 menggunakan mekanisme Error Trigger n8n untuk menerima informasi kegagalan workflow yang telah dikonfigurasi menggunakan Error Workflow.

Alur umum:

1. Workflow utama mengalami kegagalan.
2. n8n menjalankan Error Workflow.
3. Error Trigger menerima informasi execution yang gagal.
4. WF-05 membaca informasi error.
5. WF-05 menormalisasi data.
6. WF-05 menyimpan record ke `workflow_monitoring`.
7. WF-02 dapat membaca record tersebut untuk dashboard monitoring.

**Catatan:** Error Trigger tidak boleh dianggap sebagai pengganti pencatatan execution sukses. Aktivitas sukses tetap perlu dicatat oleh workflow masing-masing melalui mekanisme logging yang sesuai.

## 4. Sumber Data Monitoring

Tabel yang digunakan:

`workflow_monitoring`

Field yang direncanakan:

| Field | Tipe | Keterangan |
|---|---|---|
| `workflow_key` | String | Identitas workflow |
| `workflow_name` | String | Nama workflow |
| `execution_id` | String | ID execution jika tersedia |
| `status` | String | SUCCESS atau ERROR |
| `started_at` | Date/String | Waktu mulai |
| `finished_at` | Date/String | Waktu selesai |
| `duration_ms` | Number | Durasi execution jika tersedia |
| `error_message` | String | Ringkasan error |
| `recorded_at` | Date/String | Waktu pencatatan |

Gunakan native row ID Data Tables sebagai identitas record. Jangan membuat ID duplikat yang tidak diperlukan.

Jika informasi tertentu tidak tersedia dari execution, simpan `null`.

## 5. Struktur WF-05

Workflow secara konseptual terdiri atas:

1. Error Trigger.
2. Extract Execution Information.
3. Normalize Monitoring Data.
4. Validate Monitoring Record.
5. Insert Monitoring Record.
6. Handle Monitoring Failure.

Nama node harus menjelaskan fungsinya.

### 5.1 Error Trigger

Menerima informasi kegagalan dari workflow yang menggunakan WF-05 sebagai Error Workflow.

Informasi yang perlu diperiksa:

- Nama workflow.
- Workflow ID jika tersedia.
- Execution ID jika tersedia.
- Waktu kegagalan.
- Pesan error.
- Informasi execution terkait.

Struktur payload Error Trigger harus diperiksa langsung pada n8n Cloud. Jangan mengasumsikan semua field selalu tersedia.

### 5.2 Extract Execution Information

Mengambil informasi yang relevan dari payload Error Trigger.

Prioritas:

1. Identitas workflow.
2. Execution ID.
3. Waktu mulai.
4. Waktu selesai jika tersedia.
5. Durasi jika dapat ditentukan.
6. Ringkasan error.

Jangan menyimpan seluruh payload mentah jika tidak diperlukan.

### 5.3 Normalize Monitoring Data

Normalisasi informasi menjadi struktur record yang konsisten.

Contoh:

```json
{
  "workflow_key": "WF-01",
  "workflow_name": "Student API",
  "execution_id": "execution-id",
  "status": "ERROR",
  "started_at": "2026-11-30T08:00:00.000Z",
  "finished_at": null,
  "duration_ms": null,
  "error_message": "Data Table operation failed",
  "recorded_at": "2026-11-30T08:00:01.000Z"
}
```

Contoh tersebut hanya ilustrasi struktur data. Nilai aktual mengikuti informasi yang tersedia.

### 5.4 Validate Monitoring Record

Sebelum menyimpan, periksa:

- Identitas workflow tersedia.
- Status bernilai `ERROR`.
- Pesan error tersedia atau dapat diberi nilai default.
- Timestamp menggunakan format yang konsisten.
- Execution ID boleh bernilai `null` jika tidak tersedia.

Jika data tidak lengkap, simpan field yang tersedia dan gunakan `null` untuk field opsional.

### 5.5 Insert Monitoring Record

Simpan hasil normalisasi ke `workflow_monitoring`.

Ketentuan:

- Setiap kegagalan merupakan satu record.
- Jangan menimpa riwayat kegagalan sebelumnya.
- Jangan menyimpan token, password, salt, atau kredensial.
- Batasi panjang pesan error jika diperlukan.
- Simpan timestamp dalam UTC.

### 5.6 Handle Monitoring Failure

Jika penyimpanan record monitoring gagal:

- Jangan membuat loop pemanggilan Error Workflow.
- Jangan terus-menerus mencoba menulis tanpa batas.
- Biarkan kegagalan monitoring dapat diketahui melalui execution WF-05.
- Jangan mengklaim bahwa kegagalan workflow utama sudah tercatat jika penyimpanan gagal.

Monitoring tidak boleh menyebabkan siklus error yang tidak berujung.

## 6. Pencatatan Execution Sukses

Error Trigger hanya menangani kegagalan.

Untuk mencatat execution sukses, WF-01, WF-02, WF-03, WF-04, dan WF-06 perlu menggunakan mekanisme pencatatan yang sesuai.

Alur konseptual:

1. Workflow dimulai.
2. Informasi waktu mulai disimpan dalam konteks execution.
3. Workflow menjalankan proses.
4. Jika proses berhasil, data execution disiapkan.
5. Record SUCCESS disimpan ke `workflow_monitoring`.

Catatan implementasi:

- Jangan mengasumsikan n8n menyediakan satu node khusus untuk semua pencatatan tersebut.
- Implementasikan pencatatan sesuai kemampuan node dan execution flow yang tersedia.
- Jika proses utama gagal sebelum pencatatan sukses, Error Trigger menangani pencatatan kegagalan.
- Hindari membuat terlalu banyak record untuk satu execution.

Untuk workflow yang terdiri dari beberapa sub-workflow, tentukan dengan jelas apakah monitoring mencatat execution utama, sub-workflow, atau keduanya. Hindari pencatatan ganda yang membingungkan.

## 7. Status Workflow

Status yang disimpan pada `workflow_monitoring` merupakan status execution, bukan status aktif workflow.

| Status | Arti |
|---|---|
| SUCCESS | Execution berhasil |
| ERROR | Execution gagal |

Status aktif atau tidak aktif dikelola secara manual pada informasi konfigurasi aplikasi.

Jangan menyimpulkan bahwa workflow sedang aktif hanya karena execution terakhir berhasil.

## 8. Integrasi dengan WF-02

WF-02 menyediakan endpoint:

`GET /api/lecturer/monitoring`

Alur:

1. Dosen membuka halaman Workflow Management.
2. Frontend meminta data monitoring.
3. WF-02 memverifikasi token dosen.
4. WF-02 membaca `workflow_monitoring`.
5. WF-02 mengelompokkan data berdasarkan workflow.
6. WF-02 mengembalikan informasi kepada frontend.
7. Frontend menampilkan status dan riwayat kegagalan.

Informasi yang ditampilkan:

- Nama workflow.
- Status execution terakhir yang tercatat.
- Waktu execution terakhir.
- Durasi jika tersedia.
- Jumlah kegagalan.
- Riwayat kegagalan.
- Ringkasan pesan error.

### 8.1 Contoh Response

```json
{
  "success": true,
  "data": {
    "workflows": [
      {
        "workflow_key": "WF-01",
        "workflow_name": "Student API",
        "last_execution_status": "SUCCESS",
        "last_execution_at": "2026-11-30T08:00:00.000Z",
        "last_duration_ms": 120,
        "failure_count": 1
      }
    ],
    "failures": []
  }
}
```

Response aktual mengikuti struktur API WF-02 dan data yang tersedia.

## 9. Retensi dan Pemeliharaan

Monitoring menggunakan Data Tables yang memiliki kapasitas terbatas.

Ketentuan:

- Hindari menyimpan payload execution yang sangat besar.
- Simpan ringkasan error yang relevan.
- Lakukan backup sebelum penghapusan data monitoring.
- Bersihkan data lama secara manual jika kapasitas mulai mendekati batas.
- Jangan menghapus record monitoring hanya karena record validasi dihapus.

Batas retensi belum ditetapkan secara otomatis. Untuk demonstrator, pengelolaan dilakukan secara manual sesuai kebutuhan.

## 10. Keamanan Monitoring

Informasi monitoring hanya dapat diakses oleh dosen yang terautentikasi melalui WF-02.

Jangan:

- Menampilkan token atau password.
- Menyimpan kredensial di pesan error.
- Mengembalikan stack trace lengkap kepada frontend.
- Membuka endpoint monitoring tanpa autentikasi.

Pesan error yang ditampilkan di dashboard harus berupa ringkasan yang aman.

## 11. Daftar Pengujian WF-05

| ID | Skenario | Hasil yang Diharapkan |
|---|---|---|
| MON-01 | Workflow utama gagal | Error Trigger berjalan |
| MON-02 | Error payload lengkap | Record berhasil dibuat |
| MON-03 | Execution ID tidak tersedia | Field bernilai null |
| MON-04 | Waktu selesai tidak tersedia | Field bernilai null |
| MON-05 | Pesan error tidak tersedia | Pesan default digunakan |
| MON-06 | Penyimpanan monitoring gagal | Tidak terjadi loop error |
| MON-07 | Workflow sukses | Record SUCCESS dicatat melalui mekanisme terpisah |
| MON-08 | Dosen membuka monitoring | Data ditampilkan |
| MON-09 | Mahasiswa mencoba mengakses monitoring | Akses ditolak |
| MON-10 | Pesan error mengandung informasi sensitif | Informasi sensitif tidak ditampilkan |
| MON-11 | Data monitoring kosong | Empty state ditampilkan |
| MON-12 | Satu execution memiliki sub-workflow | Tidak terjadi pencatatan ganda yang tidak disengaja |

## 12. Definition of Done

WF-05 dianggap selesai apabila:

- [x] Error Trigger dapat menerima kegagalan workflow.
- [x] Workflow utama telah dikonfigurasi menggunakan Error Workflow yang benar.
- [x] Informasi kegagalan dinormalisasi.
- [x] Record ERROR tersimpan di `workflow_monitoring`.
- [x] Pencatatan SUCCESS tersedia melalui mekanisme terpisah.
- [x] Informasi yang tidak tersedia ditangani dengan benar.
- [x] Tidak terjadi loop error monitoring.
- [x] Data monitoring dapat dibaca melalui WF-02.
- [x] Hanya dosen terautentikasi yang dapat melihat monitoring.
- [x] Pesan error tidak membocorkan informasi sensitif.
- [x] Seluruh pengujian telah dilakukan.

## 13. Catatan Teknis yang Harus Diverifikasi

Sebelum implementasi final, verifikasi:

1. Struktur payload Error Trigger pada versi n8n Cloud yang digunakan.
2. Cara menghubungkan Error Workflow ke masing-masing workflow utama.
3. Ketersediaan execution ID dan informasi waktu.
4. Kemampuan memperoleh durasi execution.
5. Cara menyimpan record SUCCESS tanpa menduplikasi pencatatan.
6. Perilaku Error Workflow ketika Data Tables tidak tersedia.
7. Kemampuan WF-02 membaca dan mengelompokkan data monitoring.
8. Batas kapasitas dan operasi Data Tables.

Jangan mengasumsikan Error Trigger menangkap setiap jenis kegagalan dengan informasi lengkap.

## 14. Dokumen Terkait

- `docs/n8n/workflow-overview.md`
- `docs/n8n/workflow-implementation.md`
- `docs/n8n/student-api-workflow.md`
- `docs/n8n/lecturer-api-workflow.md`
- `docs/n8n/data-tables.md`
- `docs/api/API-SPECIFICATION.md`
- `docs/technical-audit.md`

## 15. Status Implementasi (2026-12-08)

WF-05 dibuat sebagai `DFA-NIM | WF-05 | Error Monitoring` (ID `sX3HdZg6N2PIan7P`) dengan empat node: `Workflow Error Trigger`, `Extract Error Information`, `Normalize Monitoring Data`, dan `Insert Monitoring Record`. Workflow dipublikasikan lalu dipasang sebagai Error Workflow pada WF-01, WF-02, WF-03, WF-04, dan WF-06.

Perilaku yang terverifikasi:

| Uji | Hasil |
|---|---|
| Payload Error Trigger lengkap | Record `ERROR` tersimpan dengan `duration_ms` dari `startedAt`/`stoppedAt` |
| Tanpa execution ID / waktu selesai | Field opsional menjadi `null` |
| Pesan error tidak tersedia | Default `Unhandled workflow failure` |
| Workflow tidak dikenal | `workflow_key = WF-UNKNOWN` |
| Pesan mengandung password/token/Bearer | Disimpan sebagai `[redacted]` |
| Kegagalan nyata (webhook sementara) | Record dibuat tanpa stack trace |
| Eksekusi sukses WF-01 (4 request) | 4 record `SUCCESS`, `execution_id` asli, durasi 256–794 ms |
| Eksekusi sukses WF-02 (6 request) | 6 record `SUCCESS`, `execution_id` asli, durasi 235–371 ms |
| `GET /api/lecturer/monitoring` | 200 untuk dosen; 401 untuk mahasiswa/tanpa token; `last_execution_status: SUCCESS`; empty state benar |

Catatan keputusan:

- Monitoring mencatat execution utama API (`WF-01`, `WF-02`, `WF-06`); sub-workflow `WF-03` dan `WF-04` tidak dicatat terpisah agar tidak terjadi pencatatan ganda.
- File `workflow_monitoring` menyimpan `record_source = real`; seed demo memakai `demo_seed`.
- Pencatatan `SUCCESS` dilakukan di dalam WF-01 dan WF-02, bukan di WF-05: setiap node webhook menulis `$execution.customData.started_at`, lalu setiap node `Respond` terhubung ke `Log Successful Execution` → `Insert Success Monitoring` dengan `onError: continueRegularOutput`. Node ini berjalan setelah respons terkirim sehingga tidak menambah latensi klien. WF-05 tetap khusus kegagalan.
- `status` merekam status eksekusi workflow, bukan status HTTP: respons 4xx dari request yang selesai normal tetap tercatat `SUCCESS`. Baris monitoring tidak dibersihkan otomatis; pembersihan dilakukan manual seperti backup di `docs/n8n/data-tables.md` §15.

# Deployment Diagram — DFA-NIM

## 1. Overview

Deployment Diagram menggambarkan lingkungan tempat komponen DFA-NIM dijalankan.

Sistem menggunakan dua lingkungan utama:

1. Local Development Environment untuk frontend.
2. n8n Cloud Environment untuk backend dan penyimpanan data.

Tidak ada deployment publik frontend atau backend lokal dalam ruang lingkup awal.

## 2. Deployment Diagram

```mermaid
flowchart TB
    subgraph Client["Client Device"]
        BROWSER["Web Browser<br/>Chrome / Edge"]
        APP["React Application<br/>TypeScript"]
        STORAGE["Browser Storage<br/>localStorage / sessionStorage"]
        BROWSER --> APP
        APP --> STORAGE
    end

    subgraph Local["Local Development Environment"]
        VITE["Vite Development Server<br/>localhost"]
        PROXY["API Proxy<br/>/api/*"]
        SOURCE["Frontend Source Code"]
        SOURCE --> VITE
        VITE --> PROXY
    end

    subgraph Cloud["n8n Cloud Environment"]
        WEBHOOK["n8n Webhook Endpoints"]
        WORKFLOWS["API Entry Workflows"]
        SUBWORKFLOWS["Shared Sub-workflows"]
        ERROR["Error Trigger Workflow"]
        TABLES["n8n Data Tables"]

        WEBHOOK --> WORKFLOWS
        WORKFLOWS --> SUBWORKFLOWS
        SUBWORKFLOWS --> TABLES
        ERROR --> TABLES
    end

    APP -->|"HTTP to same-origin /api"| VITE
    PROXY -->|"HTTPS"| WEBHOOK
```

## 3. Deployment Nodes

### 3.1 Client Device

Menjalankan browser pengguna.

Browser bertanggung jawab untuk:

- Menampilkan aplikasi.
- Menjalankan React.
- Menyimpan token sesi anonim di `localStorage`.
- Menyimpan token dosen di `sessionStorage`.
- Menampilkan hasil validasi dan visualisasi DFA.

### 3.2 Local Development Environment

Menjalankan frontend selama pengembangan dan demonstrasi.

Komponen:

- Vite Development Server.
- React Application.
- Vite API Proxy.
- Frontend source code.

Vite menerima permintaan dari browser dan meneruskannya ke webhook n8n Cloud.

### 3.3 n8n Cloud Environment

Menjalankan backend.

Komponen:

- Webhook endpoints.
- API Entry Workflows.
- Shared Sub-workflows.
- DFA Engine.
- Session Guard.
- Lecturer Guard.
- History Operations.
- Monitoring Operations.
- Error Trigger Workflow.
- n8n Data Tables.

Seluruh proses validasi dan pemeriksaan autentikasi dilakukan pada lingkungan ini.

### 3.4 Persistence Node

n8n Data Tables menyimpan:

- `anonymous_sessions`
- `validation_history`
- `lecturer_accounts`
- `workflow_monitoring`

## 4. Network Communication

| Source | Destination | Protocol | Purpose |
|---|---|---|---|
| Browser | Vite Server | HTTP | Mengakses frontend dan API lokal |
| Vite Proxy | n8n Cloud | HTTPS | Mengirim request webhook |
| n8n Workflows | Data Tables | Internal n8n operations | Membaca dan menyimpan data |

Komunikasi ke n8n Cloud menggunakan HTTPS.

Browser tidak mengakses Data Tables secara langsung.

## 5. Environment Configuration

Konfigurasi URL webhook ditempatkan pada environment configuration Vite.

Contoh:

```env
N8N_WEBHOOK_BASE_URL=https://your-instance.app.n8n.cloud/webhook
```

Ketentuan:

- Gunakan URL webhook aktual dari n8n Cloud.
- Jangan menaruh password atau token dosen dalam environment frontend.
- Jangan menggunakan credential backend sebagai variabel `VITE_*`.
- File environment yang berisi konfigurasi lokal tidak boleh dimasukkan ke repository jika mengandung informasi sensitif.

## 6. Deployment Constraints

1. Frontend harus dijalankan melalui Vite Development Server.
2. n8n Cloud harus tersedia selama demonstrasi.
3. Koneksi internet diperlukan untuk komunikasi backend.
4. Tidak ada backend lokal sebagai fallback.
5. Tidak ada database lokal.
6. Vite proxy tidak digunakan sebagai mekanisme autentikasi.
7. Seluruh pemeriksaan token tetap dilakukan oleh workflow backend.

## 7. Demonstration Environment

Sebelum demonstrasi:

- [ ] Frontend dapat dijalankan secara lokal.
- [ ] n8n Cloud dapat diakses.
- [ ] Seluruh webhook aktif.
- [ ] Data Tables tersedia.
- [ ] Vite proxy berhasil meneruskan request.
- [ ] Sesi anonim dapat dibuat.
- [ ] Login dosen berhasil.
- [ ] DFA Engine berhasil menjalankan validasi.
- [ ] Data hasil validasi tersimpan.
- [ ] Backup workflow dan data tersedia.

## 8. Completion Criteria

Deployment Diagram dianggap selesai ketika:

- [ ] Node browser ditampilkan.
- [ ] Local development environment ditampilkan.
- [ ] n8n Cloud ditampilkan.
- [ ] Data Tables ditampilkan.
- [ ] Hubungan komunikasi antar-node dijelaskan.
- [ ] Batasan deployment demonstrasi dijelaskan.
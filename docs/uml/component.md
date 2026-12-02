# Component Diagram — DFA-NIM

## 1. Overview

Component Diagram menggambarkan pembagian komponen utama aplikasi serta hubungan antarbagian.

Komponen dibagi menjadi:

1. Frontend components.
2. Communication layer.
3. Backend workflows.
4. Persistence layer.

## 2. Component Diagram

```mermaid
flowchart TB
    subgraph Frontend["Frontend — React + TypeScript"]
        LANDING[Landing Feature]
        DASH[Dashboard Feature]
        VALIDATOR[Validator Feature]
        HISTORY[History Feature]
        AUTH[Lecturer Auth Feature]
        DETAIL[Validation Detail Feature]
        MONITOR[Monitoring Feature]
        GUIDE[DFA Guide Feature]
        API_CLIENT[API Service]
        SESSION[Session Context]
        UI[Shared UI Components]

        LANDING --> API_CLIENT
        DASH --> API_CLIENT
        VALIDATOR --> API_CLIENT
        HISTORY --> API_CLIENT
        AUTH --> API_CLIENT
        DETAIL --> API_CLIENT
        MONITOR --> API_CLIENT
        GUIDE --> UI

        SESSION --> API_CLIENT
    end

    subgraph Communication["Development Communication"]
        VITE[Vite Development Server]
        PROXY[Vite API Proxy]
        VITE --> PROXY
    end

    subgraph Backend["Backend — n8n Cloud"]
        STUDENT[Student API Workflow]
        LECTURER[Lecturer API Workflow]
        HISTORY_API[History API Workflow]
        MONITOR_API[Monitoring API Workflow]

        DFA[DFA Engine Sub-workflow]
        SESSION_GUARD[Session Guard]
        LECTURER_GUARD[Lecturer Guard]
        HISTORY_OPS[History Operations]
        MONITOR_OPS[Monitoring Operations]
        ERROR[Error Trigger Workflow]

        STUDENT --> SESSION_GUARD
        STUDENT --> DFA
        STUDENT --> HISTORY_OPS

        LECTURER --> LECTURER_GUARD
        HISTORY_API --> SESSION_GUARD
        HISTORY_API --> LECTURER_GUARD
        HISTORY_API --> HISTORY_OPS
        MONITOR_API --> LECTURER_GUARD
        MONITOR_API --> MONITOR_OPS
    end

    subgraph Storage["Persistence — n8n Data Tables"]
        SESSIONS[(anonymous_sessions)]
        RECORDS[(validation_history)]
        ACCOUNTS[(lecturer_accounts)]
        LOGS[(workflow_monitoring)]
    end

    API_CLIENT --> VITE
    PROXY --> STUDENT
    PROXY --> LECTURER
    PROXY --> HISTORY_API
    PROXY --> MONITOR_API

    SESSION_GUARD --> SESSIONS
    LECTURER_GUARD --> ACCOUNTS
    DFA --> HISTORY_OPS
    HISTORY_OPS --> RECORDS
    MONITOR_OPS --> LOGS
    ERROR --> LOGS
```

## 3. Frontend Components

| Component | Responsibility |
|---|---|
| Landing Feature | Informasi awal aplikasi |
| Dashboard Feature | Ringkasan aktivitas |
| Validator Feature | Input dan simulasi NIM |
| History Feature | Riwayat mahasiswa |
| Lecturer Auth Feature | Login dan logout dosen |
| Validation Detail Feature | Detail hasil validasi |
| Monitoring Feature | Monitoring workflow |
| DFA Guide Feature | Panduan teori DFA |
| API Service | Komunikasi HTTP |
| Session Context | State sesi dan autentikasi |
| Shared UI Components | Komponen antarmuka yang digunakan ulang |

## 4. Backend Components

| Component | Responsibility |
|---|---|
| Student API Workflow | Endpoint untuk operasi mahasiswa |
| Lecturer API Workflow | Endpoint autentikasi dan operasi dosen |
| History API Workflow | Operasi riwayat |
| Monitoring API Workflow | Data monitoring |
| DFA Engine | Validasi formal DFA |
| Session Guard | Pemeriksaan sesi anonim |
| Lecturer Guard | Pemeriksaan token dosen |
| History Operations | Penyimpanan dan pengelolaan riwayat |
| Monitoring Operations | Pencatatan monitoring |
| Error Trigger Workflow | Pencatatan kegagalan workflow |

## 5. Storage Components

| Data Table | Used By |
|---|---|
| `anonymous_sessions` | Session Guard |
| `validation_history` | History Operations |
| `lecturer_accounts` | Lecturer Guard |
| `workflow_monitoring` | Monitoring Operations dan Error Trigger |

## 6. Component Interaction Rules

1. Frontend tidak berkomunikasi langsung dengan Data Tables.
2. Frontend menggunakan API Service untuk komunikasi backend.
3. Seluruh request frontend melewati Vite proxy selama development.
4. Student API memerlukan pemeriksaan sesi anonim.
5. Lecturer API memerlukan pemeriksaan autentikasi dosen.
6. DFA Engine hanya dijalankan di backend.
7. History Operations menjadi jalur pengelolaan riwayat.
8. Monitoring Operations menangani data monitoring.
9. Error Trigger mencatat kegagalan workflow.

## 7. Design Constraints

- Tidak membuat backend Express terpisah.
- Tidak menggunakan database eksternal.
- Tidak menjalankan DFA kedua di frontend.
- Tidak menyimpan credential backend di frontend.
- Tidak membuat komponen abstraksi tambahan tanpa kebutuhan nyata.

## 8. Completion Criteria

- [ ] Komponen frontend ditampilkan.
- [ ] Komponen backend ditampilkan.
- [ ] Data Tables ditampilkan.
- [ ] Hubungan komunikasi antarbagian ditampilkan.
- [ ] Pemisahan tanggung jawab frontend dan backend jelas.
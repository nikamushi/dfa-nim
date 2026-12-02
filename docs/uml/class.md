# Class Diagram — DFA-NIM

## 1. Overview

Class Diagram menggambarkan struktur konseptual data dan tanggung jawab komponen utama DFA-NIM.

Karena sistem menggunakan React dan n8n, diagram ini merupakan model konseptual. Tidak semua elemen harus diimplementasikan sebagai class TypeScript.

## 2. Class Diagram

```mermaid
classDiagram
    class AnonymousSession {
        +string id
        +string tokenHash
        +datetime createdAt
        +datetime expiresAt
        +int rateLimitCount
        +datetime rateLimitWindow
        +isValid() boolean
        +isExpired() boolean
    }

    class ValidationRecord {
        +string id
        +string sessionId
        +string nim
        +ValidationStatus status
        +datetime validatedAt
        +string rejectionReason
        +string traceJson
        +number dfaRuntimeMs
        +number workflowDurationMs
        +string requestId
        +string recordSource
    }

    class LecturerAccount {
        +string id
        +string username
        +string passwordHash
        +string passwordSalt
        +string activeTokenHash
        +datetime activeTokenExpiresAt
        +string displayName
        +authenticate(password) boolean
        +invalidateSession() void
    }

    class WorkflowExecution {
        +string id
        +string workflowKey
        +string executionId
        +string executionStatus
        +datetime startedAt
        +datetime finishedAt
        +number durationMs
        +string errorSummary
    }

    class DFAEngine {
        +string initialState
        +string acceptingState
        +string deadState
        +validate(input) ValidationResult
        +transition(state, character) string
        +generateTrace(input) TraceStep[]
    }

    class ValidationResult {
        +string nim
        +ValidationStatus status
        +string finalState
        +int charactersRead
        +string rejectionReason
        +TraceStep[] trace
        +number runtimeMs
    }

    class TraceStep {
        +int position
        +string character
        +string fromState
        +string toState
    }

    class SessionService {
        +createSession() AnonymousSession
        +verifySession(token) boolean
        +expireSession(sessionId) void
    }

    class LecturerAuthService {
        +login(username, password) LecturerSession
        +verifyToken(token) boolean
        +logout() void
        +changePassword(password) void
    }

    class HistoryService {
        +createRecord(result, sessionId) ValidationRecord
        +getStudentHistory(sessionId) ValidationRecord[]
        +getLecturerHistory(filters) ValidationRecord[]
        +deleteStudentRecord(recordId, sessionId) boolean
        +deleteLecturerRecord(recordId) boolean
        +deleteAllRecords() int
    }

    class MonitoringService {
        +recordExecution(execution) void
        +recordFailure(error) void
        +getMonitoring() WorkflowExecution[]
    }

    class ValidationStatus {
        <<enumeration>>
        Accepted
        Rejected
    }

    AnonymousSession "1" --> "0..*" ValidationRecord : owns
    DFAEngine --> ValidationResult : produces
    ValidationResult "1" *-- "0..*" TraceStep : contains
    ValidationResult --> ValidationStatus
    ValidationRecord --> ValidationStatus
    SessionService --> AnonymousSession : manages
    LecturerAuthService --> LecturerAccount : authenticates
    HistoryService --> ValidationRecord : manages
    MonitoringService --> WorkflowExecution : manages
```

## 3. Class Responsibilities

### 3.1 AnonymousSession

Mewakili sesi anonim mahasiswa.

Tanggung jawab:

- Menyimpan identitas internal sesi.
- Menyimpan hash token.
- Menentukan masa berlaku.
- Menyimpan informasi rate limiting.

### 3.2 ValidationRecord

Mewakili satu percobaan validasi NIM.

Tanggung jawab:

- Menyimpan input asli.
- Menyimpan status hasil DFA.
- Menyimpan trace.
- Menyimpan informasi waktu proses.
- Menghubungkan record dengan sesi anonim.

### 3.3 LecturerAccount

Mewakili akun dosen.

Tanggung jawab:

- Menyimpan username.
- Menyimpan hash password dan salt.
- Menyimpan hash token aktif.
- Menyimpan waktu kedaluwarsa sesi.

### 3.4 WorkflowExecution

Mewakili satu catatan eksekusi workflow.

Tanggung jawab:

- Menyimpan identitas workflow.
- Menyimpan status eksekusi.
- Menyimpan waktu dan durasi.
- Menyimpan ringkasan kesalahan.

### 3.5 DFAEngine

Komponen konseptual yang menjalankan DFA.

Tanggung jawab:

- Memulai dari state `q0`.
- Memproses karakter satu per satu.
- Menghasilkan transisi.
- Menghasilkan trace.
- Menentukan status akhir.

DFAEngine hanya dijalankan di backend n8n.

### 3.6 ValidationResult

Mewakili hasil proses DFA sebelum atau saat disimpan ke riwayat.

Informasi yang dihasilkan:

- NIM.
- Status.
- Final state.
- Jumlah karakter yang dibaca.
- Alasan penolakan.
- Trace.
- Runtime DFA.

### 3.7 TraceStep

Mewakili satu langkah transisi DFA.

Informasi:

- Posisi karakter.
- Karakter yang dibaca.
- State asal.
- State tujuan.

### 3.8 SessionService

Menangani pembuatan dan pemeriksaan sesi anonim.

### 3.9 LecturerAuthService

Menangani login, verifikasi token, logout, dan perubahan password dosen.

### 3.10 HistoryService

Menangani operasi riwayat validasi, termasuk pemeriksaan kepemilikan record.

### 3.11 MonitoringService

Menangani pencatatan dan pengambilan informasi monitoring workflow.

## 4. Relationship Rules

1. Satu `AnonymousSession` dapat memiliki banyak `ValidationRecord`.
2. Satu `ValidationRecord` dimiliki oleh satu sesi anonim.
3. Satu `ValidationResult` dapat memiliki banyak `TraceStep`.
4. `DFAEngine` menghasilkan `ValidationResult`.
5. `HistoryService` mengelola `ValidationRecord`.
6. `LecturerAuthService` memverifikasi akses melalui `LecturerAccount`.
7. `MonitoringService` mengelola catatan `WorkflowExecution`.

## 5. Implementation Notes

- Class pada diagram merupakan abstraksi konseptual.
- Data Tables menjadi penyimpanan aktual untuk entitas persisten.
- Service dapat direpresentasikan oleh workflow atau sub-workflow n8n.
- `TraceStep` dapat menjadi objek di dalam array trace, kemudian diserialisasi menjadi JSON string.
- `ValidationStatus` hanya memiliki nilai `Accepted` dan `Rejected`.
- Native row ID Data Tables menjadi identitas record.

## 6. Completion Criteria

- [ ] Entitas sesuai dengan ERD.
- [ ] Tanggung jawab DFA Engine terpisah dari penyimpanan.
- [ ] Relasi sesi dan riwayat sesuai.
- [ ] Trace direpresentasikan sebagai kumpulan langkah.
- [ ] Tidak menganggap workflow n8n sebagai class aplikasi secara literal.
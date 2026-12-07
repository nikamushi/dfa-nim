# DFA Engine Specification — DFA-NIM

## 1. Overview

DFA Engine merupakan komponen inti DFA-NIM.

Komponen ini memvalidasi Nomor Induk Mahasiswa berdasarkan aturan:

- Panjang tepat 13 karakter.
- Seluruh karakter harus berupa ASCII digit `0–9`.
- Leading zero diperbolehkan.
- Tidak ada validasi makna atau angkatan berdasarkan dua digit pertama.
- Tidak ada trim atau normalisasi input.

DFA Engine berjalan sepenuhnya di backend n8n.

Frontend hanya menampilkan trace yang diterima.

## 2. Input Contract

Input:

```json
{
  "nim": "2411102441317"
}
```

Ketentuan:

| Rule | Requirement |
|---|---|
| Data type | String |
| Required | Yes |
| Expected length | 13 |
| Allowed characters | ASCII `0–9` |
| Leading zero | Allowed |
| Whitespace trimming | Not allowed |
| Character normalization | Not allowed |
| Prefix validation | Not required |

Input kosong tetap diproses sebagai string kosong.

Jika `nim` bukan string, request dianggap tidak valid dan tidak masuk ke proses DFA.

## 3. Formal DFA Definition

DFA didefinisikan sebagai:

\[
M=(Q,\Sigma,\delta,q_0,F)
\]

### 3.1 Set of States

\[
Q=\{q_0,q_1,\ldots,q_{13},q_E\}
\]

Keterangan:

- `q0`: initial state.
- `q1` sampai `q12`: state setelah membaca 1 sampai 12 digit.
- `q13`: accepting state setelah membaca 13 digit.
- `qE`: dead state.

Jumlah state:

\[
|Q|=15
\]

### 3.2 Input Alphabet

Alfabet formal:

\[
\Sigma=\{0,1,2,3,4,5,6,7,8,9\}
\]

Untuk menangani input aplikasi yang dapat berisi karakter selain digit, implementasi menggunakan domain karakter yang lebih luas:

\[
\Gamma = \text{Unicode code points}
\]

Aturan transisi implementasi:

- Simbol dalam \(\Sigma\) mengikuti transisi normal.
- Simbol di luar \(\Sigma\) menuju `qE`.

Dengan demikian, input aplikasi tetap dapat diproses tanpa mengubah definisi bahasa formal yang diterima.

### 3.3 Initial State

\[
q_0
\]

### 3.4 Accepting State

\[
F=\{q_{13}\}
\]

### 3.5 Transition Function

Untuk:

\[
0 \leq i < 13
\]

dan:

\[
d \in \Sigma
\]

berlaku:

\[
\delta(q_i,d)=q_{i+1}
\]

Untuk karakter non-digit:

\[
\delta(q_i,c)=q_E
\]

dengan:

\[
c \notin \Sigma
\]

Setelah mencapai `q13`, karakter tambahan apa pun membawa DFA ke `qE`.

\[
\delta(q_{13},c)=q_E
\]

Dead state memiliki self-loop:

\[
\delta(q_E,c)=q_E
\]

untuk seluruh karakter input.

### 3.6 Accepted Language

Bahasa yang diterima:

\[
L=\{w\in\Sigma^*\mid |w|=13\}
\]

Artinya, DFA menerima semua string yang memiliki tepat 13 ASCII digit.

## 4. State Diagram

```mermaid
flowchart LR
    S((Start)) --> Q0[q0]
    Q0 -->|Digit| Q1[q1]
    Q1 -->|Digit| Q2[q2]
    Q2 -->|Digit| Q3[q3]
    Q3 -->|Digit| Q4[q4]
    Q4 -->|Digit| Q5[q5]
    Q5 -->|Digit| Q6[q6]
    Q6 -->|Digit| Q7[q7]
    Q7 -->|Digit| Q8[q8]
    Q8 -->|Digit| Q9[q9]
    Q9 -->|Digit| Q10[q10]
    Q10 -->|Digit| Q11[q11]
    Q11 -->|Digit| Q12[q12]
    Q12 -->|Digit| Q13((q13))
    Q13 -->|Any character| QE[qE]
    QE -->|Any character| QE

    Q0 -.->|Non-digit| QE
    Q1 -.->|Non-digit| QE
    Q2 -.->|Non-digit| QE
    Q3 -.->|Non-digit| QE
    Q4 -.->|Non-digit| QE
    Q5 -.->|Non-digit| QE
    Q6 -.->|Non-digit| QE
    Q7 -.->|Non-digit| QE
    Q8 -.->|Non-digit| QE
    Q9 -.->|Non-digit| QE
    Q10 -.->|Non-digit| QE
    Q11 -.->|Non-digit| QE
    Q12 -.->|Non-digit| QE
```

Catatan: Diagram menggambarkan transisi digit normal dan transisi ke dead state. Implementasi harus menangani seluruh transisi sesuai definisi formal.

## 5. Transition Table

| Current State | Input | Next State |
|---|---|---|
| q0–q12 | ASCII digit | Next sequential state |
| q0–q12 | Non-digit | qE |
| q13 | Any character | qE |
| qE | Any character | qE |

Contoh:

| Current State | Input | Next State |
|---|---|---|
| q0 | `2` | q1 |
| q1 | `4` | q2 |
| q2 | `1` | q3 |
| q12 | `7` | q13 |
| q13 | `8` | qE |
| q3 | `A` | qE |
| qE | `5` | qE |

## 6. Processing Algorithm

### 6.1 Processing Rules

1. Terima string NIM mentah.
2. Mulai dari `q0`.
3. Baca karakter satu per satu.
4. Catat setiap transisi.
5. Jika karakter non-digit, pindah ke `qE`.
6. Jika input berlanjut setelah `q13`, pindah ke `qE`.
7. Jika mencapai `qE`, hentikan pemrosesan.
8. Jika seluruh input habis di `q13`, hasil Accepted.
9. Jika input habis sebelum `q13`, hasil Rejected karena panjang kurang.

### 6.2 Pseudocode

```text
function validateNIM(nim):
    state = q0
    trace = []
    characters = UnicodeCodePoints(nim)
    characters_read = 0

    for each character in characters:
        previous_state = state
        characters_read += 1

        if state == qE:
            break

        if state == q13:
            next_state = qE
        else if character is ASCII digit:
            next_state = next sequential state
        else:
            next_state = qE

        trace.append({
            position: characters_read,
            character: character,
            from_state: previous_state,
            to_state: next_state
        })

        state = next_state

        if state == qE:
            break

    if state == q13:
        status = Accepted
        reason = null
    else:
        status = Rejected
        reason = determine rejection reason

    return result
```

`UnicodeCodePoints` berarti input diiterasi berdasarkan Unicode code point, bukan UTF-16 code unit. Implementasi JavaScript dapat menggunakan `Array.from(nim)`.

## 7. Rejection Reasons

| Condition | Final State | Reason |
|---|---|---|
| Input kosong | q0 | `INSUFFICIENT_LENGTH` |
| Kurang dari 13 digit | q1–q12 | `INSUFFICIENT_LENGTH` |
| Mengandung non-digit | qE | `NON_DIGIT_CHARACTER` |
| Lebih dari 13 digit | qE | `EXCESS_LENGTH` |
| Tepat 13 digit | q13 | No rejection |

Jika input memiliki lebih dari satu kesalahan, alasan pertama yang ditemukan selama pemrosesan digunakan.

Contoh:

- `24111024A1317`: `NON_DIGIT_CHARACTER`.
- `24111024413177`: `EXCESS_LENGTH`.

## 8. Trace Contract

Trace digunakan frontend untuk menampilkan perjalanan DFA.

Setiap langkah memiliki:

| Field | Type | Description |
|---|---|---|
| `position` | Number | Posisi karakter, mulai dari 1 |
| `character` | String | Karakter yang dibaca |
| `from_state` | String | State sebelum transisi |
| `to_state` | String | State setelah transisi |

Contoh:

```json
[
  {
    "position": 1,
    "character": "2",
    "from_state": "q0",
    "to_state": "q1"
  },
  {
    "position": 2,
    "character": "4",
    "from_state": "q1",
    "to_state": "q2"
  }
]
```

Trace lengkap dikirim kepada frontend dan disimpan sebagai JSON string di Data Tables.

Trace hanya mencatat karakter yang benar-benar diproses.

## 9. Example Test Cases

| Input | Expected Result | Final State |
|---|---|---|
| `2411102441317` | Accepted | q13 |
| `2511102441110` | Accepted | q13 |
| `2611102441111` | Accepted | q13 |
| `0011102441317` | Accepted | q13 |
| `241110244131` | Rejected | q12 |
| `24111024413177` | Rejected | qE |
| `24111024A1317` | Rejected | qE |
| Empty string | Rejected | q0 |
| `1234567890123 ` | Rejected | qE |
| ` 123456789012` | Rejected | qE |

## 10. Frontend Simulation Contract

Frontend tidak menjalankan DFA.

Frontend menerima:

- Input NIM.
- Trace lengkap.
- Final state.
- Status.
- Rejection reason.
- Characters read.

Frontend menyediakan dua mode visualisasi:

### Manual Mode

- Pengguna menekan Next untuk menampilkan langkah berikutnya.
- State aktif diperbarui berdasarkan trace.
- Karakter aktif ditandai.
- Transisi aktif disorot.
- Tombol Next berhenti setelah seluruh trace ditampilkan atau `qE` tercapai.

### Automatic Mode

- Trace ditampilkan langkah demi langkah.
- Animasi mengikuti urutan trace.
- Animasi berhenti setelah trace selesai.
- Jika trace berakhir di `qE`, hasil Rejected ditampilkan.

### Finish Behavior

Finish merupakan kontrol presentasi, bukan transisi DFA.

- Input tepat 13 digit berakhir di `q13` dan menampilkan Accepted setelah Finish.
- Input kurang dari 13 digit berakhir sebelum `q13` dan menampilkan Rejected.
- Input yang mencapai `qE` langsung menampilkan Rejected.
- Finish tidak boleh mengubah hasil DFA.

### Reset Behavior

Reset:

- Mengembalikan visualisasi ke `q0`.
- Mengembalikan posisi trace ke awal.
- Mempertahankan input NIM.
- Tidak mengirim request validasi baru.

## 11. Complexity Analysis

Misalkan:

\[
n=|w|
\]

### Time Complexity

DFA memproses setiap karakter paling banyak satu kali.

\[
T(n)=O(n)
\]

Implementasi berhenti lebih awal setelah mencapai `qE`.

### Space Complexity

Jika hanya menyimpan state aktif:

\[
S(n)=O(1)
\]

Jika menyimpan seluruh trace:

\[
S(n)=O(n)
\]

### Early Termination

Implementasi berhenti setelah:

- Menemukan karakter non-digit.
- Membaca karakter ke-14.
- Menyelesaikan seluruh input.

Jumlah transisi yang dicatat tidak lebih dari 14 untuk input yang diproses dengan aturan berhenti awal.

Untuk analisis teori, DFA tetap memiliki kompleksitas waktu linear terhadap panjang input jika seluruh string dipindai.

## 12. Runtime Measurement

DFA Engine mencatat waktu pemrosesan secara terpisah dari durasi workflow.

Pengukuran:

```text
dfa_runtime_ms
workflow_duration_ms
```

Perbedaan:

- `dfa_runtime_ms`: waktu eksekusi algoritma DFA.
- `workflow_duration_ms`: durasi proses workflow backend.
- Client response time: waktu dari request browser sampai response diterima.

Pengukuran dilakukan menggunakan timer di sekitar bagian proses yang diukur.

Jangan memasukkan waktu database atau proses autentikasi ke `dfa_runtime_ms`.

## 13. Implementation Constraints

- DFA hanya berjalan di backend.
- Frontend tidak boleh menghitung ulang hasil DFA.
- Jangan melakukan trim.
- Jangan melakukan normalisasi karakter.
- Gunakan pemeriksaan ASCII digit, bukan pemeriksaan angka yang menerima format lain.
- Gunakan iterasi Unicode code point.
- Hentikan proses ketika mencapai `qE`.
- Simpan trace sebagai JSON string.
- Jangan membuat state tambahan tanpa alasan formal.

## 14. Acceptance Criteria

- [ ] Semua input valid diterima.
- [ ] Semua input kurang dari 13 digit ditolak.
- [ ] Semua input lebih dari 13 digit ditolak.
- [ ] Semua karakter non-digit ditolak.
- [ ] Leading zero diterima.
- [ ] Spasi tidak dihapus.
- [ ] qE menjadi dead state.
- [ ] Trace sesuai urutan transisi.
- [ ] Final state sesuai input.
- [ ] Frontend hanya menampilkan trace backend.
- [ ] Manual simulation berjalan.
- [ ] Automatic simulation berjalan.
- [ ] Reset tidak mengirim validasi baru.
- [ ] DFA runtime diukur terpisah dari workflow duration.

---

## 15. Formal Model vs Implementation

Pemeriksaan konsistensi (2026-12-07) terhadap WF-03 (`Ll9Se1toWAACmaNI`):

| Elemen formal | Implementasi |
|---|---|
| `Q = {q0..q13, qE}` | Nama state dipakai apa adanya sebagai string; tidak ada state tambahan |
| `Σ = {0..9}` | Uji `^[0-9]$` per karakter, bukan `Number()` atau `parseInt()` |
| `δ(qi, d) = q(i+1)` untuk `0 ≤ i < 13` | `'q' + (Number(state.slice(1)) + 1)` |
| `δ(qi, c) = qE` untuk `c ∉ Σ` | Cabang `else` → `qE`, `rejection_reason = NON_DIGIT_CHARACTER` |
| `δ(q13, c) = qE` | Cabang khusus sebelum uji digit, `rejection_reason = EXCESS_LENGTH` |
| Self-loop `qE` | Tidak dicatat; perulangan berhenti begitu `qE` tercapai |
| `F = {q13}` | `status = Accepted` hanya jika `state === 'q13'` |
| Iterasi berdasarkan Unicode code point | `Array.from(nim)` |
| Bahasa `L = {w ∈ Σ* : |w| = 13}` | Hasil uji 2.3 sesuai: 13 digit diterima, selain itu ditolak |

Implementasi berhenti lebih awal saat `qE`, sehingga trace maksimum 14 langkah (13 digit + karakter ke-14).

`nim` yang bukan string bukan urusan WF-03: pemanggil wajib memvalidasi tipe. Code node melempar error jika `typeof nim !== 'string'`.

---

## 16. WF-03 Implementation Notes

Workflow: `DFA-NIM | WF-03 | DFA Engine` (`Ll9Se1toWAACmaNI`), dipublikasikan.

| Node | Tipe | Peran |
|---|---|---|
| `Execute DFA Engine` | Execute Workflow Trigger 1.3 | Menerima input `nim` (string) dari workflow pemanggil |
| `Run DFA Transitions` | Code 2 (`runOnceForEachItem`) | Menjalankan algoritma DFA dan menyusun hasil |

Output per item:

| Field | Type |
|---|---|
| `status` | `Accepted` atau `Rejected` |
| `final_state` | `q0`–`q13` atau `qE` |
| `characters_read` | integer, jumlah karakter yang benar-benar diproses |
| `rejection_reason` | `null` atau `INSUFFICIENT_LENGTH` / `NON_DIGIT_CHARACTER` / `EXCESS_LENGTH` |
| `trace` | array langkah `position`, `character`, `from_state`, `to_state` |
| `dfa_runtime_ms` | integer milidetik dari `Date.now()`; resolusi 1 ms |

Catatan pemanggilan: node Execute Sub-workflow 1.4 membutuhkan `workflowId` sebagai resource locator (`{ __rl: true, mode: 'id', value: '<id>' }`) dan `workflowInputs` bertipe `defineBelow`. Ekspresi `={{ 'id' }}` gagal saat runtime dengan pesan `No information about the workflow to execute found`. Validator node menolak bentuk resource locator; `validate_workflow` pada graf penuh menerimanya, jadi validasi per node bukan acuan untuk node ini.
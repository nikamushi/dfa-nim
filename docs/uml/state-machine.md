# State Machine Diagram — DFA-NIM

## 1. Overview

State Machine Diagram menjelaskan perubahan state pada proses validasi NIM menggunakan Deterministic Finite Automata.

Diagram ini merupakan representasi formal perilaku DFA yang digunakan oleh DFA-NIM.

## 2. Formal DFA Definition

DFA didefinisikan sebagai:

\[
M = (Q,\Sigma,\delta,q_0,F)
\]

Dengan:

| Component | Definition |
|---|---|
| \(Q\) | Himpunan state |
| \(\Sigma\) | Alfabet input |
| \(\delta\) | Fungsi transisi |
| \(q_0\) | State awal |
| \(F\) | Himpunan state penerimaan |

Himpunan state:

\[
Q = \{q_0,q_1,\ldots,q_{13},q_E\}
\]

Alfabet formal:

\[
\Sigma = \{0,1,\ldots,9\}
\]

State awal:

\[
q_0
\]

State penerimaan:

\[
F = \{q_{13}\}
\]

Dead state:

\[
q_E
\]

Bahasa yang diterima:

\[
L = \{w \in \{0,1,\ldots,9\}^{*} \mid |w|=13\}
\]

## 3. DFA State Diagram

```mermaid
stateDiagram-v2
    [*] --> q0

    q0 --> q1: digit
    q1 --> q2: digit
    q2 --> q3: digit
    q3 --> q4: digit
    q4 --> q5: digit
    q5 --> q6: digit
    q6 --> q7: digit
    q7 --> q8: digit
    q8 --> q9: digit
    q9 --> q10: digit
    q10 --> q11: digit
    q11 --> q12: digit
    q12 --> q13: digit

    q0 --> qE: non-digit
    q1 --> qE: non-digit
    q2 --> qE: non-digit
    q3 --> qE: non-digit
    q4 --> qE: non-digit
    q5 --> qE: non-digit
    q6 --> qE: non-digit
    q7 --> qE: non-digit
    q8 --> qE: non-digit
    q9 --> qE: non-digit
    q10 --> qE: non-digit
    q11 --> qE: non-digit
    q12 --> qE: non-digit
    q13 --> qE: any additional character

    qE --> qE: any character
    q13 --> [*]: input ends
```

`q13` merupakan satu-satunya state penerimaan. Input yang berakhir tepat di `q13` diterima.

## 4. State Description

| State | Meaning |
|---|---|
| q0 | Belum membaca karakter |
| q1 | Sudah membaca 1 digit |
| q2 | Sudah membaca 2 digit |
| q3 | Sudah membaca 3 digit |
| q4 | Sudah membaca 4 digit |
| q5 | Sudah membaca 5 digit |
| q6 | Sudah membaca 6 digit |
| q7 | Sudah membaca 7 digit |
| q8 | Sudah membaca 8 digit |
| q9 | Sudah membaca 9 digit |
| q10 | Sudah membaca 10 digit |
| q11 | Sudah membaca 11 digit |
| q12 | Sudah membaca 12 digit |
| q13 | Sudah membaca 13 digit; accepting state |
| qE | Dead state; input ditolak |

## 5. Transition Rules

Untuk setiap state \(q_i\), dengan \(0 \leq i < 13\):

\[
\delta(q_i,d)=q_{i+1}
\]

Untuk karakter non-digit pada input aktual:

\[
\delta(q_i,c)=q_E
\]

Untuk karakter tambahan setelah 13 digit:

\[
\delta(q_{13},c)=q_E
\]

Untuk dead state:

\[
\delta(q_E,c)=q_E
\]

Dengan:

- \(d\) adalah karakter ASCII digit `0–9`.
- \(c\) adalah karakter input yang tidak memenuhi aturan digit atau karakter tambahan setelah posisi ke-13.

**Catatan formal:** Alfabet formal DFA adalah digit `0–9`. Implementasi menerima string yang dapat mengandung karakter lain. Untuk menyamakan keduanya, model implementasi dapat menggunakan alfabet input yang lebih luas dengan transisi non-digit menuju `qE`. Dokumentasi formal harus menjelaskan ekstensi alfabet ini secara eksplisit.

## 6. Input Acceptance Examples

| Input | Final State | Result |
|---|---|---|
| `2411102441317` | q13 | Accepted |
| `2511102441110` | q13 | Accepted |
| `2611102441111` | q13 | Accepted |
| `0011102441317` | q13 | Accepted |
| `241110244131` | q12 | Rejected |
| `24111024413177` | qE | Rejected |
| `24111024A1317` | qE | Rejected |
| Empty string | q0 | Rejected |

## 7. DFA and UI Result Distinction

Keputusan formal DFA dan penyelesaian tampilan aplikasi harus dibedakan.

- Ketika input berakhir di `q13`, DFA sudah menerima input.
- Ketika input berakhir sebelum `q13`, DFA menolak karena panjang tidak mencukupi.
- Ketika input masuk ke `qE`, DFA menolak.
- Tombol Finish hanya mengakhiri alur simulasi UI dan menampilkan hasil yang sudah ditentukan.
- Tombol Finish tidak mengubah fungsi transisi maupun keputusan formal DFA.

## 8. Complexity Analysis

Untuk panjang input \(n\):

- Time complexity: \(O(n)\).
- State memory: \(O(1)\).
- Trace storage: \(O(n)\).

Pada implementasi, proses dapat berhenti lebih awal ketika masuk `qE`.

Untuk aturan NIM dengan panjang tetap 13, input lebih dari 13 karakter dapat ditolak saat karakter ke-14 dibaca.

## 9. Completion Criteria

- [ ] Semua state q0 sampai q13 ditampilkan.
- [ ] Dead state qE ditampilkan.
- [ ] State q13 menjadi satu-satunya accepting state.
- [ ] Transisi digit dijelaskan.
- [ ] Transisi non-digit dijelaskan.
- [ ] Input tambahan setelah 13 karakter ditolak.
- [ ] Perbedaan keputusan DFA dan penyelesaian UI dijelaskan.
- [ ] Definisi alfabet formal dan input implementasi konsisten.
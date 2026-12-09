export interface DfaCase {
  id: string
  nim: string
  status: 'Accepted' | 'Rejected'
  finalState: string
  charactersRead: number
  rejectionReason: string | null
  note: string
}

export const VALID_CASES: DfaCase[] = [
  {
    id: 'DFA-01',
    nim: '2411102441317',
    status: 'Accepted',
    finalState: 'q13',
    charactersRead: 13,
    rejectionReason: null,
    note: '13 digit',
  },
  {
    id: 'DFA-02',
    nim: '2511102441110',
    status: 'Accepted',
    finalState: 'q13',
    charactersRead: 13,
    rejectionReason: null,
    note: '13 digit',
  },
  {
    id: 'DFA-03',
    nim: '2611102441111',
    status: 'Accepted',
    finalState: 'q13',
    charactersRead: 13,
    rejectionReason: null,
    note: '13 digit',
  },
  {
    id: 'DFA-04',
    nim: '0011102441317',
    status: 'Accepted',
    finalState: 'q13',
    charactersRead: 13,
    rejectionReason: null,
    note: 'leading zero diperbolehkan',
  },
]

export const INVALID_CASES: DfaCase[] = [
  {
    id: 'DFA-05',
    nim: '241110244131',
    status: 'Rejected',
    finalState: 'q12',
    charactersRead: 12,
    rejectionReason: 'INSUFFICIENT_LENGTH',
    note: '12 digit',
  },
  {
    id: 'DFA-06',
    nim: '24111024413177',
    status: 'Rejected',
    finalState: 'qE',
    charactersRead: 14,
    rejectionReason: 'EXCESS_LENGTH',
    note: '14 digit',
  },
  {
    id: 'DFA-07',
    nim: '24111024A1317',
    status: 'Rejected',
    finalState: 'qE',
    charactersRead: 9,
    rejectionReason: 'NON_DIGIT_CHARACTER',
    note: 'huruf pada posisi 9',
  },
  {
    id: 'DFA-08',
    nim: '',
    status: 'Rejected',
    finalState: 'q0',
    charactersRead: 0,
    rejectionReason: 'INSUFFICIENT_LENGTH',
    note: 'input kosong',
  },
  {
    id: 'DFA-09',
    nim: ' 2411102441317',
    status: 'Rejected',
    finalState: 'qE',
    charactersRead: 1,
    rejectionReason: 'NON_DIGIT_CHARACTER',
    note: 'spasi di awal tidak di-trim',
  },
  {
    id: 'DFA-10',
    nim: '2411102441317 ',
    status: 'Rejected',
    finalState: 'qE',
    charactersRead: 14,
    rejectionReason: 'EXCESS_LENGTH',
    note: 'spasi setelah q13',
  },
  {
    id: 'DFA-11',
    nim: '24111024413 7',
    status: 'Rejected',
    finalState: 'qE',
    charactersRead: 12,
    rejectionReason: 'NON_DIGIT_CHARACTER',
    note: 'spasi di tengah',
  },
  {
    id: 'DFA-12',
    nim: '１２１１１０２４４１３１７',
    status: 'Rejected',
    finalState: 'qE',
    charactersRead: 1,
    rejectionReason: 'NON_DIGIT_CHARACTER',
    note: 'digit Unicode bukan ASCII',
  },
]

export const ALL_CASES = [...VALID_CASES, ...INVALID_CASES]

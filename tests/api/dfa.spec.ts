import { expect, test } from '@playwright/test'
import {
  cleanupStudentSession,
  initStudentSession,
  newRequestId,
  validateNim,
  type StudentSession,
} from '../support/api'
import { INVALID_CASES, VALID_CASES } from '../support/dfa-cases'

let session: StudentSession

test.describe('DFA engine melalui API', () => {
  test.beforeAll(async ({ request }) => {
    session = await initStudentSession(request)
  })

  test.afterAll(async ({ request }) => {
    if (session) await cleanupStudentSession(request, session.token)
  })

  for (const item of VALID_CASES) {
    test(`${item.id} ${item.nim} → Accepted (${item.note})`, async ({ request }) => {
      const result = await validateNim(request, session.token, item.nim)

      expect(result.status).toBe(200)
      expect(result.data?.status).toBe(item.status)
      expect(result.data?.final_state).toBe(item.finalState)
      expect(result.data?.characters_read).toBe(item.charactersRead)
      expect(result.data?.rejection_reason).toBe(item.rejectionReason)
      expect(result.data?.nim).toBe(item.nim)
      expect(result.data?.trace).toHaveLength(item.charactersRead)
    })
  }

  for (const item of INVALID_CASES) {
    test(`${item.id} ${JSON.stringify(item.nim)} → Rejected (${item.note})`, async ({ request }) => {
      const result = await validateNim(request, session.token, item.nim)

      expect(result.status).toBe(200)
      expect(result.data?.status).toBe(item.status)
      expect(result.data?.final_state).toBe(item.finalState)
      expect(result.data?.characters_read).toBe(item.charactersRead)
      expect(result.data?.rejection_reason).toBe(item.rejectionReason)
      expect(result.data?.trace).toHaveLength(item.charactersRead)
    })
  }

  test('DFA trace Accepted konsisten dari q0 sampai q13', async ({ request }) => {
    const nim = '2411102441317'
    const result = await validateNim(request, session.token, nim)
    const trace = result.data?.trace ?? []

    expect(trace).toHaveLength(13)
    expect(trace[0].from_state).toBe('q0')
    expect(trace[0].to_state).toBe('q1')
    expect(trace.at(-1)?.to_state).toBe('q13')

    for (const [index, step] of trace.entries()) {
      expect(step.position).toBe(index + 1)
      expect(step.character).toBe(nim[index])
      if (index > 0) expect(step.from_state).toBe(trace[index - 1].to_state)
      expect(step.to_state).toBe(index === 12 ? 'q13' : `q${index + 1}`)
    }
  })

  test('DFA-13 input satu digit berhenti di q1', async ({ request }) => {
    const result = await validateNim(request, session.token, '2')
    expect(result.data?.final_state).toBe('q1')
    expect(result.data?.trace).toHaveLength(1)
    expect(result.data?.rejection_reason).toBe('INSUFFICIENT_LENGTH')
  })

  test('DFA-14 input lima digit berhenti di q5', async ({ request }) => {
    const result = await validateNim(request, session.token, '24111')
    expect(result.data?.final_state).toBe('q5')
    expect(result.data?.trace).toHaveLength(5)
  })

  test('DFA-16 non-digit masuk qE dan berhenti di karakter penyebab', async ({ request }) => {
    const result = await validateNim(request, session.token, '24A11102441317')
    expect(result.data?.final_state).toBe('qE')
    expect(result.data?.characters_read).toBe(3)
    expect(result.data?.trace?.at(-1)).toMatchObject({
      position: 3,
      character: 'A',
      from_state: 'q2',
      to_state: 'qE',
    })
  })

  test('DFA-17 karakter ke-14 membawa q13 ke qE', async ({ request }) => {
    const result = await validateNim(request, session.token, '24111024413177')
    expect(result.data?.trace?.at(-1)).toMatchObject({
      position: 14,
      character: '7',
      from_state: 'q13',
      to_state: 'qE',
    })
    expect(result.data?.rejection_reason).toBe('EXCESS_LENGTH')
  })

  test('DFA-18 input setelah qE tidak diproses lagi', async ({ request }) => {
    const result = await validateNim(request, session.token, '24111024A13172411102')
    expect(result.data?.final_state).toBe('qE')
    expect(result.data?.characters_read).toBe(9)
    expect(result.data?.trace).toHaveLength(9)
  })

  test('API-S05 nim tidak tersedia → 400', async ({ request }) => {
    const response = await request.post('/api/validation', {
      headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' },
      data: { request_id: newRequestId() },
    })
    const body = await response.json()
    expect(response.status()).toBe(400)
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('MISSING_FIELD')
  })

  test('API-S06 request_id tidak tersedia → 400', async ({ request }) => {
    const response = await request.post('/api/validation', {
      headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' },
      data: { nim: '2411102441317' },
    })
    const body = await response.json()
    expect(response.status()).toBe(400)
    expect(body.error.code).toBe('INVALID_REQUEST_ID')
  })

  test('API-S07 token tidak valid → 401', async ({ request }) => {
    const response = await request.post('/api/validation', {
      headers: { Authorization: 'Bearer token-palsu', 'Content-Type': 'application/json' },
      data: { nim: '2411102441317', request_id: newRequestId() },
    })
    const body = await response.json()
    expect(response.status()).toBe(401)
    expect(body.error.code).toBe('SESSION_INVALID')
  })

  test('DATA-02 retry request_id yang sama tidak menghasilkan error', async ({ request }, testInfo) => {
    const requestId = newRequestId()
    const first = await validateNim(request, session.token, '2411102441317', requestId)
    const second = await validateNim(request, session.token, '2411102441317', requestId)

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect(second.data?.request_id).toBe(requestId)

    testInfo.annotations.push({
      type: 'request_id',
      description:
        first.data?.record_id === second.data?.record_id
          ? 'best-effort dedupe: record sama'
          : 'best-effort dedupe: dua record dibuat (Data Tables tanpa unique constraint)',
    })
  })

  test('DATA-03 request_id baru menghasilkan record baru', async ({ request }) => {
    const first = await validateNim(request, session.token, '2411102441317')
    const second = await validateNim(request, session.token, '2411102441317')

    expect(first.status).toBe(200)
    expect(second.status).toBe(200)
    expect(second.data?.record_id).not.toBe(first.data?.record_id)
  })
})

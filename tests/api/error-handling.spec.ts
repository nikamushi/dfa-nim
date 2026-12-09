import { expect, test } from '@playwright/test'
import {
  auth,
  authJson,
  cleanupStudentSession,
  initStudentSession,
  newRequestId,
  validateNim,
  type StudentSession,
} from '../support/api'

test.describe.configure({ mode: 'serial' })

test.describe('Error handling kontrak API', () => {
  let session: StudentSession

  test.beforeAll(async ({ request }) => {
    session = await initStudentSession(request)
  })

  test.afterAll(async ({ request }) => {
    if (session) await cleanupStudentSession(request, session.token)
  })

  test('API-E02 tanpa Authorization → 401', async ({ request }) => {
    const dashboard = await request.get('/api/student/dashboard')
    expect(dashboard.status()).toBe(401)
    const body = await dashboard.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBeTruthy()

    const validation = await request.post('/api/validation', {
      headers: { 'Content-Type': 'application/json' },
      data: { nim: '2411102441317', request_id: newRequestId() },
    })
    expect(validation.status()).toBe(401)
  })

  test('API-E01 JSON malformed → 400', async ({ request }) => {
    const response = await request.post('/api/validation', {
      headers: authJson(session.token),
      data: '{"nim": "2411102441317", ',
    })
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.success).toBe(false)
  })

  test('INT-03 request_id sama dengan NIM berbeda → 409 REQUEST_CONFLICT', async ({ request }) => {
    const requestId = newRequestId()
    const first = await validateNim(request, session.token, '2411102441317', requestId)
    expect(first.status).toBe(200)

    const second = await validateNim(request, session.token, '2511102441110', requestId)
    expect(second.status).toBe(409)
    expect(second.error?.code).toBe('REQUEST_CONFLICT')

    const retrySame = await validateNim(request, session.token, '2411102441317', requestId)
    expect(retrySame.status).toBe(200)
    expect(retrySame.data?.record_id).toBe(first.data?.record_id)
  })

  test('DATA-10 timestamp validasi memakai ISO UTC', async ({ request }) => {
    const result = await validateNim(request, session.token, '2411102441317')
    const validatedAt = result.data?.validated_at ?? ''

    expect(validatedAt).toMatch(/Z$/)
    expect(Date.parse(validatedAt)).toBeGreaterThan(Date.now() - 5 * 60_000)
  })

  test('DATA-08 record mahasiswa terhubung ke sesi yang sama', async ({ request }) => {
    const first = await validateNim(request, session.token, '2411102441317')
    const second = await validateNim(request, session.token, '2511102441110')

    const list = await request.get('/api/student/history?limit=10', {
      headers: auth(session.token),
    })
    const page = await list.json()
    const ids = page.data.items.map((item: { record_id: string }) => item.record_id)
    expect(ids).toEqual(expect.arrayContaining([first.data!.record_id, second.data!.record_id]))
  })
})

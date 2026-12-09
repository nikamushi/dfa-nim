import { expect, test } from '@playwright/test'
import {
  authJson,
  cleanupStudentSession,
  initStudentSession,
  newRequestId,
  type StudentSession,
} from '../support/api'

test.describe('Rate limiting validasi', () => {
  test.setTimeout(180_000)

  let session: StudentSession

  test.beforeAll(async ({ request }) => {
    session = await initStudentSession(request)
  })

  test.afterAll(async ({ request }) => {
    if (session) await cleanupStudentSession(request, session.token)
  })

  test('INT-RATE 31 validasi berturut-turut → 429 pada permintaan ke-31', async ({ request }) => {
    const statuses: number[] = []
    let limitedResponse: Awaited<ReturnType<typeof request.post>> | null = null
    const startedAt = Date.now()

    for (let index = 1; index <= 31; index += 1) {
      const response = await request.post('/api/validation', {
        headers: authJson(session.token),
        data: { nim: '2411102441317', request_id: newRequestId() },
      })
      statuses.push(response.status())
      if (response.status() === 429) {
        limitedResponse = response
        break
      }
    }

    const elapsedMs = Date.now() - startedAt
    expect(statuses.slice(0, 30).every((status) => status === 200)).toBe(true)
    expect(statuses[30]).toBe(429)
    expect(elapsedMs).toBeLessThan(60_000)

    expect(limitedResponse).not.toBeNull()
    const body = await limitedResponse!.json()
    expect(body.success).toBe(false)
    expect(body.error.code).toBe('RATE_LIMIT_EXCEEDED')
    expect(limitedResponse!.headers()['retry-after']).toBeTruthy()
  })
})

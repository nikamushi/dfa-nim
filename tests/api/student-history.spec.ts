import { expect, test } from '@playwright/test'
import {
  auth,
  authJson,
  cleanupStudentSession,
  initStudentSession,
  newRequestId,
  validateNim,
  type HistoryPage,
  type StudentSession,
  type ValidationPayload,
} from '../support/api'

interface Dashboard {
  total_validations: number
  accepted: number
  rejected: number
  recent_activity: { record_id: string; nim: string; status: string; validated_at: string }[]
}

function makassarToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(Date.now())
}

test.describe.configure({ mode: 'serial' })

test.describe('Dashboard dan riwayat mahasiswa', () => {
  let session: StudentSession
  let accepted: ValidationPayload
  let rejected: ValidationPayload
  let third: ValidationPayload
  let fourth: ValidationPayload
  let fifth: ValidationPayload

  test.beforeAll(async ({ request }) => {
    session = await initStudentSession(request)

    accepted = (await validateNim(request, session.token, '2411102441317')).data!
    rejected = (await validateNim(request, session.token, '241110244131')).data!
    third = (await validateNim(request, session.token, '0011102441317')).data!
    fourth = (await validateNim(request, session.token, '24111024A1317')).data!
    fifth = (await validateNim(request, session.token, '2411102441318')).data!
  })

  test.afterAll(async ({ request }) => {
    if (session) await cleanupStudentSession(request, session.token)
  })

  test('UI-02 dashboard menghitung record sesi sendiri', async ({ request }) => {
    const response = await request.get('/api/student/dashboard', { headers: auth(session.token) })
    const body = await response.json()
    const data = body.data as Dashboard

    expect(response.status()).toBe(200)
    expect(data.total_validations).toBe(5)
    expect(data.accepted).toBe(3)
    expect(data.rejected).toBe(2)
    expect(data.recent_activity).toHaveLength(5)
    expect(data.recent_activity[0].record_id).toBe(fifth.record_id)
    expect(data.recent_activity.at(-1)?.record_id).toBe(accepted.record_id)
  })

  test('UI-07 pagination keyset tidak menduplikasi record', async ({ request }) => {
    const seen: string[] = []
    let cursor: string | null = null
    let pages = 0

    do {
      const query: string = cursor ? `limit=2&cursor=${encodeURIComponent(cursor)}` : 'limit=2'
      const response = await request.get(`/api/student/history?${query}`, {
        headers: auth(session.token),
      })
      const body = await response.json()
      const page = body.data as HistoryPage

      expect(response.status()).toBe(200)
      seen.push(...page.items.map((item) => item.record_id))
      cursor = page.pagination.next_cursor
      pages += 1
    } while (cursor && pages < 10)

    expect(pages).toBe(3)
    expect(seen).toHaveLength(5)
    expect(new Set(seen).size).toBe(5)

    const ids = seen.map((id) => Number(id))
    expect([...ids].sort((a, b) => a - b)).toEqual(ids)
  })

  test('UI-03/UI-04 filter status Accepted dan Rejected', async ({ request }) => {
    const acceptedResponse = await request.get('/api/student/history?status=Accepted&limit=10', {
      headers: auth(session.token),
    })
    const acceptedPage = (await acceptedResponse.json()).data as HistoryPage
    expect(acceptedPage.items).toHaveLength(3)
    expect(acceptedPage.items.every((item) => item.status === 'Accepted')).toBe(true)

    const rejectedResponse = await request.get('/api/student/history?status=Rejected&limit=10', {
      headers: auth(session.token),
    })
    const rejectedPage = (await rejectedResponse.json()).data as HistoryPage
    expect(rejectedPage.items).toHaveLength(2)
    expect(rejectedPage.items.every((item) => item.status === 'Rejected')).toBe(true)
  })

  test('UI-05 pencarian NIM mengembalikan record yang cocok', async ({ request }) => {
    const response = await request.get('/api/student/history?nim=2411102441317&limit=10', {
      headers: auth(session.token),
    })
    const page = (await response.json()).data as HistoryPage

    expect(response.status()).toBe(200)
    expect(page.items.length).toBeGreaterThanOrEqual(1)
    expect(page.items.every((item) => item.nim.includes('2411102441317'))).toBe(true)
  })

  test('UI-06 filter tanggal hari ini (WITA)', async ({ request }) => {
    const day = makassarToday()
    const query = new URLSearchParams({
      date_from: `${day}T00:00:00+08:00`,
      date_to: `${day}T23:59:59.999+08:00`,
      limit: '10',
    })
    const response = await request.get(`/api/student/history?${query}`, {
      headers: auth(session.token),
    })
    const page = (await response.json()).data as HistoryPage
    expect(page.items).toHaveLength(5)
  })

  test('UI-08 detail record menampilkan trace lengkap', async ({ request }) => {
    const response = await request.get(
      `/api/student/history?id=${encodeURIComponent(accepted.record_id)}`,
      { headers: auth(session.token) },
    )
    const body = await response.json()
    const detail = body.data as ValidationPayload

    expect(response.status()).toBe(200)
    expect(detail.record_id).toBe(accepted.record_id)
    expect(detail.status).toBe('Accepted')
    expect(detail.trace).toHaveLength(13)
    expect(detail.trace.at(-1)?.to_state).toBe('q13')

    const rejectedResponse = await request.get(
      `/api/student/history?id=${encodeURIComponent(rejected.record_id)}`,
      { headers: auth(session.token) },
    )
    const rejectedDetail = (await rejectedResponse.json()).data as ValidationPayload
    expect(rejectedDetail.rejection_reason).toBe('INSUFFICIENT_LENGTH')
  })

  test('API-E05 record tidak ditemukan → 404', async ({ request }) => {
    const response = await request.get('/api/student/history?id=999999999', {
      headers: auth(session.token),
    })
    expect(response.status()).toBe(404)
  })

  test('API-E01 limit di atas 10 dan cursor tidak valid → 400', async ({ request }) => {
    const limit = await request.get('/api/student/history?limit=100', {
      headers: auth(session.token),
    })
    expect(limit.status()).toBe(400)

    const cursor = await request.get('/api/student/history?cursor=bukan-angka', {
      headers: auth(session.token),
    })
    expect(cursor.status()).toBe(400)
  })

  test('DATA-04 hapus satu record memperbarui dashboard', async ({ request }) => {
    const response = await request.delete(
      `/api/student/history?id=${encodeURIComponent(third.record_id)}`,
      { headers: auth(session.token) },
    )
    expect(response.status()).toBe(200)

    const dashboard = await request.get('/api/student/dashboard', { headers: auth(session.token) })
    const data = (await dashboard.json()).data as Dashboard
    expect(data.total_validations).toBe(4)
    expect(data.accepted).toBe(2)
  })

  test('DATA-05 hapus terpilih lalu seluruh riwayat', async ({ request }) => {
    const bulk = await request.delete('/api/student/history', {
      headers: authJson(session.token),
      data: { record_ids: [fourth.record_id, fifth.record_id] },
    })
    const bulkBody = await bulk.json()
    expect(bulk.status()).toBe(200)
    expect(bulkBody.data.deleted_count).toBe(2)

    const remaining = await request.get('/api/student/history?limit=10', {
      headers: auth(session.token),
    })
    const page = (await remaining.json()).data as HistoryPage
    const remainingIds = page.items.map((item) => item.record_id)
    expect(remainingIds).toHaveLength(2)

    const rest = await request.delete('/api/student/history', {
      headers: authJson(session.token),
      data: { record_ids: remainingIds },
    })
    expect(rest.status()).toBe(200)

    const dashboard = await request.get('/api/student/dashboard', { headers: auth(session.token) })
    const data = (await dashboard.json()).data as Dashboard
    expect(data.total_validations).toBe(0)
    expect(data.accepted).toBe(0)
    expect(data.rejected).toBe(0)
    expect(data.recent_activity).toHaveLength(0)
  })

  test('UI-01 dashboard tanpa data menampilkan aktivitas kosong', async ({ request }) => {
    const response = await request.get('/api/student/dashboard', { headers: auth(session.token) })
    const data = (await response.json()).data as Dashboard
    expect(response.status()).toBe(200)
    expect(data.total_validations).toBe(0)
    expect(data.recent_activity).toEqual([])
  })

  test('API-S01 session init mengembalikan token 64 hex', async ({ request }) => {
    const fresh = await initStudentSession(request)
    expect(fresh.token).toMatch(/^[0-9a-f]{64}$/)
    expect(Date.parse(fresh.expiresAt)).toBeGreaterThan(Date.now())
    await cleanupStudentSession(request, fresh.token)
  })

  test('DATA-03 request baru dengan request_id baru membuat record baru', async ({ request }) => {
    const before = await request.get('/api/student/history?limit=10', {
      headers: auth(session.token),
    })
    const beforePage = (await before.json()).data as HistoryPage

    const left = await validateNim(request, session.token, '2411102441317', newRequestId())
    const right = await validateNim(request, session.token, '2411102441317', newRequestId())
    expect(left.data?.record_id).not.toBe(right.data?.record_id)

    await request.delete('/api/student/history', {
      headers: authJson(session.token),
      data: { record_ids: [left.data!.record_id, right.data!.record_id] },
    })

    const after = await request.get('/api/student/history?limit=10', {
      headers: auth(session.token),
    })
    const afterPage = (await after.json()).data as HistoryPage
    expect(afterPage.items).toHaveLength(beforePage.items.length)
  })
})

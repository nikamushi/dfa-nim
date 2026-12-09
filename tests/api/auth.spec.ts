import { expect, test } from '@playwright/test'
import {
  auth,
  authJson,
  cleanupStudentSession,
  initStudentSession,
  lecturerLogin,
  lecturerLogout,
  validateNim,
  type StudentSession,
  type ValidationPayload,
} from '../support/api'
import { lecturerCredentials } from '../support/credentials'

const credentials = lecturerCredentials()

test.describe.configure({ mode: 'serial' })

test.describe('Autentikasi dan otorisasi', () => {
  let sessionA: StudentSession
  let sessionB: StudentSession
  let recordA: ValidationPayload
  let lecturerToken = ''
  let lecturerUsername = ''

  test.beforeAll(async ({ request }) => {
    sessionA = await initStudentSession(request)
    sessionB = await initStudentSession(request)
    recordA = (await validateNim(request, sessionA.token, '2411102441317')).data!
  })

  test.afterAll(async ({ request }) => {
    if (sessionA) await cleanupStudentSession(request, sessionA.token)
    if (sessionB) await cleanupStudentSession(request, sessionB.token)
  })

  test('AUTH-06 sesi mahasiswa tidak dapat membaca data sesi lain', async ({ request }) => {
    const list = await request.get('/api/student/history?limit=10', { headers: auth(sessionB.token) })
    const page = (await list.json()).data
    expect(page.items).toHaveLength(0)

    const detail = await request.get(
      `/api/student/history?id=${encodeURIComponent(recordA.record_id)}`,
      { headers: auth(sessionB.token) },
    )
    expect(detail.status()).toBe(404)

    const remove = await request.delete(
      `/api/student/history?id=${encodeURIComponent(recordA.record_id)}`,
      { headers: auth(sessionB.token) },
    )
    expect(remove.status()).toBe(404)

    const own = await request.get(
      `/api/student/history?id=${encodeURIComponent(recordA.record_id)}`,
      { headers: auth(sessionA.token) },
    )
    expect(own.status()).toBe(200)
  })

  test('AUTH-11 mahasiswa tidak dapat membuka endpoint dosen', async ({ request }) => {
    const dashboard = await request.get('/api/lecturer/dashboard', {
      headers: auth(sessionA.token),
    })
    expect([401, 403]).toContain(dashboard.status())

    const noToken = await request.get('/api/lecturer/dashboard')
    expect(noToken.status()).toBe(401)
  })

  test('AUTH-10 dosen tidak dapat memakai endpoint validasi mahasiswa', async ({ request }) => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')

    const login = await lecturerLogin(request, credentials!.username, credentials!.password)
    expect(login.status).toBe(200)
    const token = login.data!.access_token

    const validation = await request.post('/api/validation', {
      headers: authJson(token),
      data: { nim: '2411102441317', request_id: crypto.randomUUID() },
    })
    expect([401, 403]).toContain(validation.status())

    await lecturerLogout(request, token)
  })

  test('AUTH-09/AUTH-10 password salah dan username tidak dikenal memberi respons sama', async ({
    request,
  }) => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')

    const wrongPassword = await lecturerLogin(request, credentials!.username, 'password-palsu-uji')
    const unknownUser = await lecturerLogin(request, 'dosen-tidak-ada', 'password-palsu-uji')

    expect(wrongPassword.status).toBe(401)
    expect(unknownUser.status).toBe(401)
    expect(wrongPassword.error?.code).toBe('INVALID_CREDENTIALS')
    expect(unknownUser.error?.code).toBe(wrongPassword.error?.code)
    expect(unknownUser.error?.message).toBe(wrongPassword.error?.message)
  })

  test('AUTH-08 login benar membuka dashboard, riwayat, settings, monitoring', async ({
    request,
  }) => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')

    const login = await lecturerLogin(request, credentials!.username, credentials!.password)
    expect(login.status).toBe(200)
    expect(login.data?.access_token).toMatch(/^[0-9a-f]{64}$/)
    expect(login.data?.lecturer.username).toBe(credentials!.username)

    lecturerToken = login.data!.access_token
    lecturerUsername = login.data!.lecturer.username

    for (const path of [
      '/api/lecturer/dashboard',
      '/api/lecturer/history?limit=10',
      '/api/lecturer/monitoring',
      '/api/lecturer/settings',
    ]) {
      const response = await request.get(path, { headers: auth(lecturerToken) })
      expect(response.status(), path).toBe(200)
    }

    const history = await request.get('/api/lecturer/history?limit=10', {
      headers: auth(lecturerToken),
    })
    const page = (await history.json()).data
    expect(page.items.map((item: { record_id: string }) => item.record_id)).toContain(
      recordA.record_id,
    )
  })

  test('AUTH-13 login baru menginvalidasi token dosen sebelumnya', async ({ request }) => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')

    const firstToken = lecturerToken
    const second = await lecturerLogin(request, credentials!.username, credentials!.password)
    expect(second.status).toBe(200)
    lecturerToken = second.data!.access_token

    const oldToken = await request.get('/api/lecturer/dashboard', { headers: auth(firstToken) })
    expect(oldToken.status()).toBe(401)

    const newToken = await request.get('/api/lecturer/dashboard', { headers: auth(lecturerToken) })
    expect(newToken.status()).toBe(200)
  })

  test('AUTH-15 password lama salah ditolak tanpa mengubah akun', async ({ request }) => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')
    expect(lecturerToken).toBeTruthy()

    const response = await request.patch('/api/lecturer/settings/password', {
      headers: authJson(lecturerToken),
      data: {
        current_password: 'password-lama-palsu',
        new_password: 'PasswordBaru-Uji-2026',
      },
    })
    expect([400, 401]).toContain(response.status())

    const settings = await request.get('/api/lecturer/settings', {
      headers: auth(lecturerToken),
    })
    expect(settings.status()).toBe(200)
    const profile = (await settings.json()).data
    expect(profile.username).toBe(lecturerUsername)
  })

  test('AUTH-14 logout membatalkan token aktif', async ({ request }) => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')
    expect(lecturerToken).toBeTruthy()

    const logout = await lecturerLogout(request, lecturerToken)
    expect(logout).toBe(200)

    const afterLogout = await request.get('/api/lecturer/dashboard', {
      headers: auth(lecturerToken),
    })
    expect(afterLogout.status()).toBe(401)
  })

  test('API-E03 token dosen tidak valid → 401', async ({ request }) => {
    const response = await request.get('/api/lecturer/history', {
      headers: auth('token-tidak-valid'),
    })
    expect(response.status()).toBe(401)
  })

  test('API-S07 token mahasiswa tidak valid → 401', async ({ request }) => {
    const response = await request.get('/api/student/dashboard', {
      headers: auth('token-tidak-valid'),
    })
    expect(response.status()).toBe(401)
  })

  test('API-S12/AUTH-06 hapus record sendiri berhasil, record sesi lain tidak', async ({
    request,
  }) => {
    const other = await validateNim(request, sessionB.token, '2511102441110')
    const foreignDelete = await request.delete(
      `/api/student/history?id=${encodeURIComponent(other.data!.record_id)}`,
      { headers: auth(sessionA.token) },
    )
    expect(foreignDelete.status()).toBe(404)

    const ownDelete = await request.delete(
      `/api/student/history?id=${encodeURIComponent(other.data!.record_id)}`,
      { headers: auth(sessionB.token) },
    )
    expect(ownDelete.status()).toBe(200)
  })
})

import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import {
  cleanupStudentSession,
  lecturerLogin,
  lecturerLogout,
} from '../support/api'
import { lecturerCredentials } from '../support/credentials'

const credentials = lecturerCredentials()
const STUDENT_KEY = 'dfa_nim_student_session'
const LECTURER_KEY = 'dfa_nim_lecturer_session'

test.describe.configure({ mode: 'serial' })

test.describe('Siklus hidup sesi', () => {
  let context: BrowserContext
  let page: Page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ viewport: { width: 1440, height: 1000 } })
    page = await context.newPage()
  })

  test.afterAll(async ({ request }) => {
    const token = await page
      .evaluate((key) => {
        const raw = localStorage.getItem(key)
        return raw ? (JSON.parse(raw) as { token: string }).token : null
      }, STUDENT_KEY)
      .catch(() => null)
    if (token) await cleanupStudentSession(request, token)
    await context.close()
  })

  test('AUTH-02 sesi yang sama dipakai ulang saat aplikasi dibuka kembali', async () => {
    await page.goto('/')
    await page.waitForFunction((key) => localStorage.getItem(key) !== null, STUDENT_KEY)
    const first = await page.evaluate((key) => localStorage.getItem(key), STUDENT_KEY)

    await page.goto('/dashboard')
    await expect(page.getByText('Total validasi', { exact: true })).toBeVisible()

    const second = await page.evaluate((key) => localStorage.getItem(key), STUDENT_KEY)
    expect(second).toBe(first)
  })

  test('AUTH-04 token tidak valid diganti otomatis dan pengguna diberi pemberitahuan', async () => {
    const bogus = 'f'.repeat(64)
    await page.evaluate(
      ({ key, token }) => {
        localStorage.setItem(
          key,
          JSON.stringify({ token, expires_at: new Date(Date.now() + 86_400_000).toISOString() }),
        )
      },
      { key: STUDENT_KEY, token: bogus },
    )

    await page.goto('/dashboard')
    await expect(page.getByText(/Sesi sebelumnya berakhir/)).toBeVisible({ timeout: 30_000 })
    await expect(page.getByText('Total validasi', { exact: true })).toBeVisible()

    const stored = await page.evaluate((key) => {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as { token: string }).token : null
    }, STUDENT_KEY)
    expect(stored).not.toBe(bogus)
    expect(stored).toMatch(/^[0-9a-f]{64}$/)
  })

  test('AUTH-05 token lokal kedaluwarsa dibuang dan sesi baru dibuat', async () => {
    const expiredToken = 'e'.repeat(64)
    await page.evaluate(
      ({ key, token }) => {
        localStorage.setItem(
          key,
          JSON.stringify({ token, expires_at: new Date(Date.now() - 60_000).toISOString() }),
        )
      },
      { key: STUDENT_KEY, token: expiredToken },
    )

    await page.goto('/dashboard')
    await expect(page.getByText('Total validasi', { exact: true })).toBeVisible({ timeout: 30_000 })

    const stored = await page.evaluate((key) => {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as { token: string; expires_at: string }) : null
    }, STUDENT_KEY)
    expect(stored).not.toBeNull()
    expect(stored!.token).not.toBe(expiredToken)
    expect(Date.parse(stored!.expires_at)).toBeGreaterThan(Date.now())
  })

  test('AUTH-07 menghapus penyimpanan browser menghilangkan akses riwayat lama', async ({
    request,
  }) => {
    await page.goto('/validator')
    await page.getByLabel('NIM', { exact: true }).fill('2411102441317')
    await page.getByRole('button', { name: 'Validasi NIM' }).click()
    await expect(
      page.locator('[aria-label="Urutan state DFA, dapat digeser horizontal"]'),
    ).toBeVisible({ timeout: 40_000 })
    await page.getByRole('button', { name: 'Finish', exact: true }).click()

    const oldToken = await page.evaluate((key) => {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as { token: string }).token : null
    }, STUDENT_KEY)
    expect(oldToken).toMatch(/^[0-9a-f]{64}$/)

    await page.evaluate(() => localStorage.clear())
    await page.goto('/riwayat')
    await expect(
      page.getByRole('table', { name: 'Riwayat validasi mahasiswa' }).locator('tbody tr'),
    ).toHaveCount(0)

    await cleanupStudentSession(request, oldToken!)
  })

  test('AUTH-12 sesi dosen kedaluwarsa diarahkan ke login', async ({ request }) => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')

    const login = await lecturerLogin(request, credentials!.username, credentials!.password)
    expect(login.status).toBe(200)
    const accessToken = login.data!.access_token

    try {
      await page.goto('/dosen/login')
      await page.evaluate(
        ({ key, token, lecturer }) => {
          sessionStorage.setItem(
            key,
            JSON.stringify({
              token,
              expires_at: new Date(Date.now() - 60_000).toISOString(),
              lecturer,
            }),
          )
        },
        {
          key: LECTURER_KEY,
          token: accessToken,
          lecturer: login.data!.lecturer,
        },
      )

      await page.goto('/dosen')
      await expect(page).toHaveURL(/\/dosen\/login$/)
      const stored = await page.evaluate((key) => sessionStorage.getItem(key), LECTURER_KEY)
      expect(stored).toBeNull()
    } finally {
      await lecturerLogout(request, accessToken)
    }
  })

  test('AUTH-13 token dosen yang diganti login lain ditolak dan sesi lokal dibersihkan', async ({
    request,
  }) => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')

    const login = await lecturerLogin(request, credentials!.username, credentials!.password)
    expect(login.status).toBe(200)
    const staleToken = login.data!.access_token

    // Login baru dari "browser lain" menginvalidasi token sebelumnya.
    const second = await lecturerLogin(request, credentials!.username, credentials!.password)
    expect(second.status).toBe(200)

    await page.goto('/dosen/login')
    await page.evaluate(
      ({ key, token, lecturer }) => {
        sessionStorage.setItem(
          key,
          JSON.stringify({
            token,
            expires_at: new Date(Date.now() + 3_600_000).toISOString(),
            lecturer,
          }),
        )
      },
      { key: LECTURER_KEY, token: staleToken, lecturer: login.data!.lecturer },
    )

    try {
      await page.goto('/dosen')
      await expect(page).toHaveURL(/\/dosen\/login$/, { timeout: 30_000 })
      const stored = await page.evaluate((key) => sessionStorage.getItem(key), LECTURER_KEY)
      expect(stored).toBeNull()
    } finally {
      await lecturerLogout(request, second.data!.access_token)
    }
  })
})

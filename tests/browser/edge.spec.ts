import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { cleanupStudentSession } from '../support/api'

test.describe.configure({ mode: 'serial' })

test.describe('Kompatibilitas Microsoft Edge', () => {
  let context: BrowserContext
  let page: Page

  test.beforeAll(async ({ browser }) => {
    context = await browser.newContext({ viewport: { width: 1440, height: 1200 } })
    page = await context.newPage()
  })

  test.afterAll(async ({ request }) => {
    const token = await page.evaluate(() => {
      const raw = localStorage.getItem('dfa_nim_student_session')
      return raw ? (JSON.parse(raw) as { token: string }).token : null
    })
    if (token) await cleanupStudentSession(request, token)
    await context.close()
  })

  test('landing dan sesi anonim berjalan di Edge', async () => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: /Mulai Validasi/ })).toBeVisible()
    await page.waitForFunction(() => localStorage.getItem('dfa_nim_student_session') !== null)
    const token = await page.evaluate(() => {
      const raw = localStorage.getItem('dfa_nim_student_session')
      return raw ? (JSON.parse(raw) as { token: string }).token : null
    })
    expect(token).toMatch(/^[0-9a-f]{64}$/)
  })

  test('validasi dan simulasi manual berjalan di Edge', async () => {
    await page.goto('/validator')
    await page.getByLabel('NIM', { exact: true }).fill('2411102441317')
    await page.getByRole('button', { name: 'Validasi NIM' }).click()
    await expect(
      page.locator('[aria-label="Urutan state DFA, dapat digeser horizontal"]'),
    ).toBeVisible({ timeout: 40_000 })

    await page.getByRole('button', { name: 'Finish', exact: true }).click()
    const result = page.locator('[aria-label="Hasil validasi"]')
    await expect(result).toBeVisible()
    await expect(result.getByText('Accepted', { exact: true })).toBeVisible()
    await expect(result).toContainText('q13')
  })

  test('login dosen tampil dan responsif di Edge', async () => {
    await page.goto('/dosen/login')
    await expect(page.getByRole('heading', { name: 'Login dosen' })).toBeVisible()
    await expect(page.getByLabel('Username')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()
  })

  test('halaman riwayat dan empty state berjalan di Edge', async () => {
    await page.goto('/riwayat')
    await expect(page.getByRole('heading', { name: 'Riwayat validasi' })).toBeVisible()
    await expect(
      page.getByRole('table', { name: 'Riwayat validasi mahasiswa' }).locator('tbody tr'),
    ).toHaveCount(1)
  })
})

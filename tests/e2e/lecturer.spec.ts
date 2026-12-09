import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import {
  cleanupStudentSession,
  initStudentSession,
  lecturerLogout,
  validateNim,
  type StudentSession,
} from '../support/api'
import { lecturerCredentials } from '../support/credentials'

const credentials = lecturerCredentials()
const SEED_NIM = '2611102441999'

test.describe.configure({ mode: 'serial' })

test.describe('Alur dosen (Chromium)', () => {
  let context: BrowserContext
  let page: Page
  let seedSession: StudentSession

  const historyTable = () => page.getByRole('table', { name: 'Riwayat validasi seluruh sesi' })

  test.beforeAll(async ({ browser, request }) => {
    seedSession = await initStudentSession(request)
    await validateNim(request, seedSession.token, SEED_NIM)
    context = await browser.newContext({ viewport: { width: 1440, height: 1200 } })
    page = await context.newPage()
  })

  test.afterAll(async ({ request }) => {
    const lecturerToken = await page
      .evaluate(() => {
        const raw = sessionStorage.getItem('dfa_nim_lecturer_session')
        return raw ? (JSON.parse(raw) as { token: string }).token : null
      })
      .catch(() => null)
    if (lecturerToken) await lecturerLogout(request, lecturerToken)

    if (seedSession) await cleanupStudentSession(request, seedSession.token)
    await context.close()
  })

  test('AUTH-11 halaman dosen tanpa token dialihkan ke login', async () => {
    await page.goto('/dosen')
    await expect(page).toHaveURL(/\/dosen\/login$/)
    await expect(
      page.getByRole('heading', { name: 'Masuk untuk mengelola data validasi.' }),
    ).toBeVisible()
  })

  test('AUTH-09 password salah ditolak dengan pesan umum', async () => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')

    await page.getByLabel('Username').fill(credentials!.username)
    await page.getByLabel('Password').fill('password-palsu-uji')
    await page.getByRole('button', { name: 'Login', exact: true }).click()

    await expect(page.getByText('Login gagal')).toBeVisible()
    await expect(page).toHaveURL(/\/dosen\/login$/)
  })

  test('AUTH-08 login benar membuka dashboard dosen', async () => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')

    await page.getByLabel('Username').fill(credentials!.username)
    await page.getByLabel('Password').fill(credentials!.password)
    await page.getByRole('button', { name: 'Login', exact: true }).click()

    await expect(page).toHaveURL(/\/dosen$/)
    await expect(page.getByText('Total validasi', { exact: true })).toBeVisible()
    await expect(page.getByText(SEED_NIM).first()).toBeVisible()
    await expect(
      page.locator('[aria-label="Grafik batang aktivitas validasi 30 hari terakhir"]'),
    ).toBeVisible()
  })

  test('UI-03/UI-08 filter riwayat dosen lalu buka detail', async () => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')
    await page.getByRole('link', { name: 'Riwayat', exact: true }).click()
    await expect(page).toHaveURL(/\/dosen\/riwayat$/)

    await page.getByLabel('Cari NIM').fill(SEED_NIM)
    await page.getByRole('button', { name: 'Terapkan filter' }).click()
    await expect(historyTable().locator('tbody tr')).toHaveCount(1)
    await expect(historyTable()).toContainText(SEED_NIM)

    await historyTable().getByRole('link', { name: 'Detail' }).click()
    await expect(page).toHaveURL(/\/dosen\/riwayat\/\d+$/)
    await expect(page.getByRole('heading', { name: 'Detail validasi' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Trace transisi' })).toBeVisible()
    await expect(page.locator('[aria-label="Ringkasan validasi"]')).toContainText('q13')

    await page.getByRole('link', { name: 'Kembali ke riwayat' }).click()
    await expect(page).toHaveURL(/\/dosen\/riwayat$/)
  })

  test('UI-10 monitoring workflow menampilkan status per workflow', async () => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')
    await page.getByRole('link', { name: 'Workflow', exact: true }).click()
    await expect(page).toHaveURL(/\/dosen\/workflow$/)
    await expect(page.getByText('Status per workflow')).toBeVisible()
    await expect(page.getByText('WF-01')).toBeVisible()
    await expect(page.getByText('WF-06')).toBeVisible()
  })

  test('Settings menampilkan profil publik tanpa hash atau token', async () => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')
    await page.getByRole('link', { name: 'Pengaturan', exact: true }).click()
    await expect(page).toHaveURL(/\/dosen\/pengaturan$/)
    await expect(page.getByText('Informasi aplikasi')).toBeVisible()
    await expect(page.getByText(credentials?.username ?? 'dosen').first()).toBeVisible()
    await expect(page.getByText(/password_hash|token_hash|salt/i)).toHaveCount(0)
  })

  test('UI-09 dosen menghapus satu record lewat dialog', async () => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')
    await page.getByRole('link', { name: 'Riwayat', exact: true }).click()
    await page.getByLabel('Cari NIM').fill(SEED_NIM)
    await page.getByRole('button', { name: 'Terapkan filter' }).click()
    await expect(historyTable().locator('tbody tr')).toHaveCount(1)

    await historyTable().getByRole('button', { name: 'Hapus', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Hapus record?' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Hapus', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText('Tidak ada record yang cocok')).toBeVisible()
  })

  test('AUTH-14 logout kembali ke login dan halaman dosen terkunci', async () => {
    test.skip(!credentials, 'Kredensial dosen tidak tersedia')
    await page.getByRole('button', { name: 'Logout' }).click()
    await expect(page).toHaveURL(/\/dosen\/login$/)

    await page.goto('/dosen')
    await expect(page).toHaveURL(/\/dosen\/login$/)
  })
})

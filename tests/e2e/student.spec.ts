import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { cleanupStudentSession } from '../support/api'

test.describe.configure({ mode: 'serial' })

test.describe('Alur mahasiswa (Chromium)', () => {
  let context: BrowserContext
  let page: Page

  const historyTable = () =>
    page.getByRole('table', { name: 'Riwayat validasi mahasiswa' })

  const submitValidation = async (nim: string) => {
    await page.getByLabel('NIM', { exact: true }).fill(nim)
    await page.getByRole('button', { name: 'Validasi NIM' }).click()
    await expect(page.locator('[aria-label="Urutan state DFA, dapat digeser horizontal"]')).toBeVisible({
      timeout: 40_000,
    })
  }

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

  test('AUTH-01 membuka aplikasi membuat sesi anonim 30 hari', async () => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: /Mulai Validasi/ })).toBeVisible()

    await page.waitForFunction(() => localStorage.getItem('dfa_nim_student_session') !== null)

    const session = await page.evaluate(() => {
      const raw = localStorage.getItem('dfa_nim_student_session')
      return raw ? (JSON.parse(raw) as { token: string; expires_at: string }) : null
    })

    expect(session).not.toBeNull()
    expect(session!.token).toMatch(/^[0-9a-f]{64}$/)
    const lifetimeDays = (Date.parse(session!.expires_at) - Date.now()) / 86_400_000
    expect(lifetimeDays).toBeGreaterThan(29)
    expect(lifetimeDays).toBeLessThanOrEqual(30)
  })

  test('SIM-01/DFA-01 mode manual, Next, Finish, Reset', async () => {
    await page.goto('/validator')
    await submitValidation('2411102441317')

    const status = page.getByRole('status').filter({ hasText: 'Langkah' })
    await expect(status).toContainText('Posisi awal di q0')

    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(status).toContainText('Langkah 1 dari 13')
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(status).toContainText('Langkah 2 dari 13')

    await page.getByRole('button', { name: 'Finish', exact: true }).click()
    const result = page.locator('[aria-label="Hasil validasi"]')
    await expect(result).toBeVisible()
    await expect(result.getByText('Accepted', { exact: true })).toBeVisible()
    await expect(result).toContainText('q13')
    await expect(result).toContainText('13')
    await expect(result).toContainText('Tidak ada')

    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(result).toHaveCount(0)
    await expect(status).toContainText('Posisi awal di q0')
  })

  test('SIM-02/SIM-05/DFA-07 mode otomatis, Pause, Play, Rejected di qE', async () => {
    await page.goto('/validator')
    await page.locator('input[value="automatic"]').check()
    await submitValidation('24111024A1317')

    const status = page.getByRole('status').filter({ hasText: 'Langkah' })
    await page.getByRole('button', { name: 'Play', exact: true }).click()
    await expect(status).toContainText('Langkah 1 dari 9', { timeout: 10_000 })

    await page.getByRole('button', { name: 'Pause', exact: true }).click()
    const pausedText = (await status.textContent()) ?? ''
    const pausedStep = /Langkah (\d+)/.exec(pausedText)?.[1]
    expect(pausedStep).toBeTruthy()
    await page.waitForTimeout(2_500)
    await expect(status).toContainText(`Langkah ${pausedStep}`)

    await page.getByRole('button', { name: 'Play', exact: true }).click()
    const result = page.locator('[aria-label="Hasil validasi"]')
    await expect(result).toBeVisible({ timeout: 30_000 })
    await expect(result.getByText('Rejected', { exact: true })).toBeVisible()
    await expect(result).toContainText('qE')
    await expect(result).toContainText('Mengandung karakter non-digit')

    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(result).toHaveCount(0)
  })

  test('SIM-07/DFA-05 input 12 digit ditolak setelah Finish', async () => {
    await page.goto('/validator')
    await submitValidation('241110244131')
    await page.getByRole('button', { name: 'Finish', exact: true }).click()

    const result = page.locator('[aria-label="Hasil validasi"]')
    await expect(result).toBeVisible()
    await expect(result.getByText('Rejected', { exact: true })).toBeVisible()
    await expect(result).toContainText('q12')
    await expect(result).toContainText('Digit kurang dari 13')
  })

  test('UI-03/UI-08 filter Accepted lalu buka detail trace', async () => {
    await page.goto('/riwayat')
    await expect(historyTable().locator('tbody tr')).toHaveCount(3)

    await page.getByLabel('Status').selectOption('Accepted')
    await page.getByRole('button', { name: 'Terapkan filter' }).click()
    await expect(historyTable().locator('tbody tr')).toHaveCount(1)
    await expect(historyTable().locator('tbody tr').first()).toContainText('Accepted')

    await historyTable().getByRole('link', { name: 'Detail' }).first().click()
    await expect(page).toHaveURL(/\/riwayat\/\d+$/)
    await expect(page.getByRole('heading', { name: 'Detail validasi' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Trace transisi' })).toBeVisible()
    await expect(page.locator('[aria-label="Ringkasan validasi"]')).toContainText('q13')

    await page.getByRole('link', { name: 'Kembali ke riwayat' }).click()
    await expect(page).toHaveURL(/\/riwayat$/)
  })

  test('UI-09 hapus satu record rejected lewat dialog', async () => {
    await page.goto('/riwayat')
    await page.getByLabel('Status').selectOption('Rejected')
    await page.getByRole('button', { name: 'Terapkan filter' }).click()
    await expect(historyTable().locator('tbody tr')).toHaveCount(2)

    await historyTable().getByRole('button', { name: 'Hapus', exact: true }).first().click()
    const dialog = page.getByRole('dialog', { name: 'Hapus record?' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Hapus', exact: true }).click()
    await expect(dialog).toBeHidden()
    await expect(historyTable().locator('tbody tr')).toHaveCount(1)
  })

  test('UI-09/DATA-05 hapus terpilih lalu empty state', async () => {
    await page.getByRole('button', { name: 'Reset', exact: true }).click()
    await expect(historyTable().locator('tbody tr')).toHaveCount(2)

    await page.getByLabel('Pilih semua record di halaman ini').check()
    await page.getByRole('button', { name: 'Hapus terpilih' }).click()
    const dialog = page.getByRole('dialog', { name: 'Hapus record terpilih?' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: 'Hapus terpilih' }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByText('Belum ada riwayat')).toBeVisible()
  })

  test('UI-12 tampilan mobile 390px tanpa overflow horizontal', async () => {
    await page.setViewportSize({ width: 390, height: 844 })

    await page.goto('/dashboard')
    await expect(page.getByText('Total validasi', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390)

    await page.getByRole('button', { name: 'Buka navigasi' }).click()
    const drawer = page.getByRole('dialog', { name: 'Navigasi aplikasi' })
    await expect(drawer).toBeVisible()
    await drawer.getByRole('button', { name: 'Tutup navigasi' }).click()
    await expect(drawer).toBeHidden()

    await page.goto('/validator')
    await expect(page.getByLabel('NIM', { exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390)
  })
})

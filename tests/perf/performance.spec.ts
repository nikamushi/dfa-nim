import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import {
  cleanupStudentSession,
  initStudentSession,
  type StudentSession,
} from '../support/api'

const LENGTHS = [1, 5, 13, 20, 50] as const

function nimFor(length: number): string {
  if (length === 13) return '2411102441317'
  return '2'.repeat(length)
}

interface Sample {
  clientMs: number
  dfaRuntimeMs: number
  workflowDurationMs: number
  httpStatus: number
  status: string | null
}

interface Stats {
  mean: number
  min: number
  max: number
}

function stats(values: number[]): Stats {
  const rounded = values.map((value) => Math.round(value * 100) / 100)
  return {
    mean: Math.round((rounded.reduce((sum, value) => sum + value, 0) / rounded.length) * 100) / 100,
    min: Math.min(...rounded),
    max: Math.max(...rounded),
  }
}

test.describe.configure({ mode: 'serial' })

test.describe('Performance (Chromium)', () => {
  let context: BrowserContext
  let page: Page
  let browserVersion = ''
  const sessions = new Map<number, StudentSession>()
  const concurrentSessions: StudentSession[] = []
  const samples = new Map<number, Sample[]>()
  let concurrentSamples: Sample[] = []
  let concurrentWallMs = 0

  test.beforeAll(async ({ browser, request }) => {
    browserVersion = browser.version()
    context = await browser.newContext({ viewport: { width: 1440, height: 1200 } })
    page = await context.newPage()
    await page.goto('/')

    for (const length of LENGTHS) {
      sessions.set(length, await initStudentSession(request))
    }
    for (let index = 0; index < 5; index += 1) {
      concurrentSessions.push(await initStudentSession(request))
    }
  })

  test.afterAll(async ({ request }) => {
    const payload = {
      generated_at: new Date().toISOString(),
      environment: {
        browser: `Chromium ${browserVersion}`,
        base_url: 'http://localhost:5173',
        node: process.version,
        os: process.platform,
        timezone: 'Asia/Makassar',
      },
      dfa_samples: Object.fromEntries(
        LENGTHS.map((length) => {
          const lengthSamples = samples.get(length) ?? []
          return [
            length,
            {
              runs: lengthSamples,
              client_ms: stats(lengthSamples.map((sample) => sample.clientMs)),
              workflow_ms: stats(lengthSamples.map((sample) => sample.workflowDurationMs)),
              dfa_ms: stats(lengthSamples.map((sample) => sample.dfaRuntimeMs)),
            },
          ]
        }),
      ),
      concurrent: {
        users: 5,
        wall_ms: Math.round(concurrentWallMs * 100) / 100,
        runs: concurrentSamples,
        client_ms: stats(concurrentSamples.map((sample) => sample.clientMs)),
        success: concurrentSamples.filter((sample) => sample.httpStatus === 200).length,
      },
    }

    const outDir = resolve(process.cwd(), 'docs/testing/evidence')
    mkdirSync(outDir, { recursive: true })
    writeFileSync(resolve(outDir, 'performance-raw.json'), `${JSON.stringify(payload, null, 2)}\n`)

    for (const session of sessions.values()) {
      await cleanupStudentSession(request, session.token)
    }
    for (const session of concurrentSessions) {
      await cleanupStudentSession(request, session.token)
    }

    await context.close()
  })

  for (const length of LENGTHS) {
    test(`client response time panjang ${length} karakter (10 run)`, async () => {
      const session = sessions.get(length)!
      const nim = nimFor(length)

      const runs = await page.evaluate(
        async ({ token, value, count }) => {
          const collected: {
            clientMs: number
            dfaRuntimeMs: number
            workflowDurationMs: number
            httpStatus: number
            status: string | null
          }[] = []
          for (let index = 0; index < count; index += 1) {
            const start = performance.now()
            const response = await fetch('/api/validation', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({ nim: value, request_id: crypto.randomUUID() }),
            })
            const clientMs = performance.now() - start
            const body = await response.json()
            collected.push({
              clientMs: Math.round(clientMs * 100) / 100,
              dfaRuntimeMs: body.data?.dfa_runtime_ms ?? -1,
              workflowDurationMs: body.data?.workflow_duration_ms ?? -1,
              httpStatus: response.status,
              status: body.data?.status ?? null,
            })
          }
          return collected
        },
        { token: session.token, value: nim, count: 10 },
      )

      samples.set(length, runs)
      expect(runs).toHaveLength(10)
      expect(runs.every((run) => run.httpStatus === 200)).toBe(true)
      expect(runs.every((run) => run.workflowDurationMs > 0)).toBe(true)
      expect(runs.every((run) => run.dfaRuntimeMs >= 0)).toBe(true)
    })
  }

  test('lima pengguna bersamaan mengirim validasi', async () => {
    const tokens = concurrentSessions.map((session) => session.token)

    const outcome = await page.evaluate(async (values) => {
      const start = performance.now()
      const results = await Promise.all(
        values.map(async (token) => {
          const requestStart = performance.now()
          const response = await fetch('/api/validation', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({ nim: '2411102441317', request_id: crypto.randomUUID() }),
          })
          const clientMs = performance.now() - requestStart
          const body = await response.json()
          return {
            clientMs: Math.round(clientMs * 100) / 100,
            dfaRuntimeMs: body.data?.dfa_runtime_ms ?? -1,
            workflowDurationMs: body.data?.workflow_duration_ms ?? -1,
            httpStatus: response.status,
            status: body.data?.status ?? null,
          }
        }),
      )
      return { wallMs: performance.now() - start, results }
    }, tokens)

    concurrentSamples = outcome.results
    concurrentWallMs = outcome.wallMs

    expect(concurrentSamples).toHaveLength(5)
    expect(concurrentSamples.every((sample) => sample.httpStatus === 200)).toBe(true)
  })
})

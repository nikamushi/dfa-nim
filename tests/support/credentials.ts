import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export interface LecturerCredentials {
  username: string
  password: string
}

/**
 * Kredensial dosen untuk pengujian lokal.
 *
 * Urutan sumber:
 * 1. `TEST_LECTURER_USERNAME` / `TEST_LECTURER_PASSWORD`.
 * 2. `.secrets/lecturer-initial.txt` (gitignored, hasil provisioning).
 *
 * Password tidak pernah dicetak ke output pengujian.
 */
export function lecturerCredentials(): LecturerCredentials | null {
  const fromEnvUser = process.env.TEST_LECTURER_USERNAME
  const fromEnvPassword = process.env.TEST_LECTURER_PASSWORD
  if (fromEnvUser && fromEnvPassword) {
    return { username: fromEnvUser, password: fromEnvPassword }
  }

  const file = resolve(process.cwd(), '.secrets/lecturer-initial.txt')
  if (!existsSync(file)) return null

  const content = readFileSync(file, 'utf8')
  const username = content.match(/^username:\s*(\S+)/im)?.[1]
  const password = content.match(/^password:\s*(\S+)/im)?.[1]
  if (!username || !password) return null
  return { username, password }
}

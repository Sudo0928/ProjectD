/**
 * fixtures.ts - Firebase Auth Emulator 연동 헬퍼
 * 에뮬레이터 환경에서 테스트 유저 생성/삭제를 지원
 */
import { test as base } from '@playwright/test'

export type TestUser = {
  email: string
  password: string
  displayName: string
}

/**
 * createTestUser - Firebase Auth Emulator REST API로 테스트 유저 생성
 */
export async function createTestUser(user: TestUser): Promise<string> {
  const EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? 'localhost:9099'
  const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? 'demo-project'

  const res = await fetch(
    `http://${EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: user.email,
        password: user.password,
        displayName: user.displayName,
        returnSecureToken: true,
      }),
    }
  )

  if (!res.ok) {
    throw new Error(`Failed to create test user: ${await res.text()}`)
  }

  const data = await res.json()
  return data.localId as string
}

/**
 * deleteAllTestUsers - Firebase Auth Emulator에서 모든 유저 삭제
 */
export async function deleteAllTestUsers(): Promise<void> {
  const EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? 'localhost:9099'
  const PROJECT_ID = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? 'demo-project'

  await fetch(
    `http://${EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}/accounts`,
    { method: 'DELETE' }
  )
}

// 에뮬레이터 없이 실행 시 스킵하는 fixture
export const test = base.extend<{ emulatorAvailable: boolean }>({
  emulatorAvailable: async ({}, use) => {
    const EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? 'localhost:9099'
    try {
      const res = await fetch(`http://${EMULATOR_HOST}/`, { signal: AbortSignal.timeout(1000) })
      await use(res.ok)
    } catch {
      await use(false)
    }
  },
})

export { expect } from '@playwright/test'

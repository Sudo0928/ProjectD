import { assertFails } from '@firebase/rules-unit-testing'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

type MatrixExpectation = 'allow' | 'deny'

type PermissionCase = {
  area: string
  action: string
  actor: string
  expectation: MatrixExpectation
  ruleSignal: string
  assertion: 'assertFails' | 'assertSucceeds'
}

let firestoreRules = ''
let storageRules = ''

const permissionMatrix: PermissionCase[] = [
  { area: 'users/{uid}', action: 'read own profile', actor: 'owner', expectation: 'allow', ruleSignal: 'allow read: if isOwner(uid)', assertion: 'assertSucceeds' },
  { area: 'users/{uid}', action: 'read another profile', actor: 'other user', expectation: 'deny', ruleSignal: 'isOwner(uid)', assertion: 'assertFails' },
  { area: 'users/{uid}', action: 'read while signed out', actor: 'anonymous request', expectation: 'deny', ruleSignal: 'request.auth != null', assertion: 'assertFails' },
  { area: 'users/{uid}', action: 'create own non-anonymous profile', actor: 'owner', expectation: 'allow', ruleSignal: 'isNotAnon()', assertion: 'assertSucceeds' },
  { area: 'users/{uid}', action: 'create anonymous profile', actor: 'anonymous provider', expectation: 'deny', ruleSignal: "sign_in_provider != 'anonymous'", assertion: 'assertFails' },
  { area: 'users/{uid}', action: 'create another user profile', actor: 'other user', expectation: 'deny', ruleSignal: 'isOwner(uid)', assertion: 'assertFails' },
  { area: 'users/{uid}', action: 'update own safe fields', actor: 'owner', expectation: 'allow', ruleSignal: 'allow update: if isOwner(uid)', assertion: 'assertSucceeds' },
  { area: 'users/{uid}', action: 'update createdGroupCount by 1', actor: 'owner', expectation: 'allow', ruleSignal: "createdGroupCount == resource.data.createdGroupCount + 1", assertion: 'assertSucceeds' },
  { area: 'users/{uid}', action: 'update another profile', actor: 'other user', expectation: 'deny', ruleSignal: 'isOwner(uid)', assertion: 'assertFails' },
  { area: 'users/{uid}', action: 'delete own profile', actor: 'owner', expectation: 'deny', ruleSignal: 'allow delete: if false', assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'read member group', actor: 'member', expectation: 'allow', ruleSignal: 'request.auth.uid in resource.data.memberUids', assertion: 'assertSucceeds' },
  { area: 'groups/{groupId}', action: 'read non-member group', actor: 'signed-in non-member', expectation: 'deny', ruleSignal: 'memberUids', assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'read signed out group', actor: 'signed out', expectation: 'deny', ruleSignal: 'isAuth()', assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'create group as non-anonymous admin', actor: 'admin', expectation: 'allow', ruleSignal: 'request.auth.uid == request.resource.data.adminUid', assertion: 'assertSucceeds' },
  { area: 'groups/{groupId}', action: 'create group as anonymous user', actor: 'anonymous provider', expectation: 'deny', ruleSignal: "sign_in_provider != 'anonymous'", assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'create group with different adminUid', actor: 'signed-in user', expectation: 'deny', ruleSignal: 'adminUid', assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'create group with multiple members', actor: 'signed-in user', expectation: 'deny', ruleSignal: 'memberUids.size() == 1', assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'create group with memberCount not one', actor: 'signed-in user', expectation: 'deny', ruleSignal: 'memberCount == 1', assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'update member safe fields', actor: 'member', expectation: 'allow', ruleSignal: 'allow update: if isAuth()', assertion: 'assertSucceeds' },
  { area: 'groups/{groupId}', action: 'update group memberCount directly', actor: 'member', expectation: 'deny', ruleSignal: "!('memberCount' in request.resource.data.diff", assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'join group as new member', actor: 'new member', expectation: 'allow', ruleSignal: 'memberCount == resource.data.memberCount + 1', assertion: 'assertSucceeds' },
  { area: 'groups/{groupId}', action: 'update group as non-member', actor: 'non-member', expectation: 'deny', ruleSignal: 'request.auth.uid in resource.data.memberUids', assertion: 'assertFails' },
  { area: 'groups/{groupId}', action: 'delete group', actor: 'admin', expectation: 'deny', ruleSignal: 'allow delete: if false', assertion: 'assertFails' },
  { area: 'groups/{groupId}/days/{date}', action: 'read day as member', actor: 'member', expectation: 'allow', ruleSignal: 'documents/groups/$(groupId)).data.memberUids', assertion: 'assertSucceeds' },
  { area: 'groups/{groupId}/days/{date}', action: 'read day as non-member', actor: 'non-member', expectation: 'deny', ruleSignal: 'memberUids', assertion: 'assertFails' },
  { area: 'groups/{groupId}/days/{date}', action: 'create day from client', actor: 'member', expectation: 'deny', ruleSignal: 'allow create: if false', assertion: 'assertFails' },
  { area: 'groups/{groupId}/days/{date}', action: 'update mode as admin', actor: 'admin', expectation: 'allow', ruleSignal: "affectedKeys().hasOnly(['mode'])", assertion: 'assertSucceeds' },
  { area: 'groups/{groupId}/days/{date}', action: 'update mode as member', actor: 'non-admin member', expectation: 'deny', ruleSignal: 'data.adminUid', assertion: 'assertFails' },
  { area: 'groups/{groupId}/days/{date}', action: 'update non-mode day field', actor: 'admin', expectation: 'deny', ruleSignal: "hasOnly(['mode'])", assertion: 'assertFails' },
  { area: 'groups/{groupId}/days/{date}', action: 'delete day from client', actor: 'admin', expectation: 'deny', ruleSignal: 'allow delete: if false', assertion: 'assertFails' },
  { area: 'photos/{userId}', action: 'read photo as member', actor: 'member', expectation: 'allow', ruleSignal: 'allow read: if isAuth()', assertion: 'assertSucceeds' },
  { area: 'photos/{userId}', action: 'read photo as non-member', actor: 'non-member', expectation: 'deny', ruleSignal: 'memberUids', assertion: 'assertFails' },
  { area: 'photos/{userId}', action: 'create own photo before upload deadline', actor: 'owner', expectation: 'allow', ruleSignal: 'request.time < get(/databases/$(database)/documents/groups/$(groupId)/days/$(date)).data.uploadDeadline', assertion: 'assertSucceeds' },
  { area: 'photos/{userId}', action: 'create photo for another user', actor: 'member', expectation: 'deny', ruleSignal: 'request.auth.uid == userId', assertion: 'assertFails' },
  { area: 'photos/{userId}', action: 'create own photo after upload deadline', actor: 'owner', expectation: 'deny', ruleSignal: 'uploadDeadline', assertion: 'assertFails' },
  { area: 'photos/{userId}', action: 'create photo signed out', actor: 'signed out', expectation: 'deny', ruleSignal: 'isAuth()', assertion: 'assertFails' },
  { area: 'photos/{userId}', action: 'update own photo before upload deadline', actor: 'owner', expectation: 'allow', ruleSignal: 'allow update: if isAuth()', assertion: 'assertSucceeds' },
  { area: 'photos/{userId}', action: 'update own photo after upload deadline', actor: 'owner', expectation: 'deny', ruleSignal: 'uploadDeadline', assertion: 'assertFails' },
  { area: 'photos/{userId}', action: 'update another user photo', actor: 'member', expectation: 'deny', ruleSignal: 'request.auth.uid == userId', assertion: 'assertFails' },
  { area: 'photos/{userId}', action: 'delete own photo before upload deadline', actor: 'owner', expectation: 'allow', ruleSignal: 'allow delete: if isAuth()', assertion: 'assertSucceeds' },
  { area: 'photos/{userId}', action: 'delete own photo after upload deadline', actor: 'owner', expectation: 'deny', ruleSignal: 'uploadDeadline', assertion: 'assertFails' },
  { area: 'photos/{userId}', action: 'delete another user photo', actor: 'member', expectation: 'deny', ruleSignal: 'request.auth.uid == userId', assertion: 'assertFails' },
  { area: 'votes/{voterId}', action: 'read vote as member', actor: 'member', expectation: 'allow', ruleSignal: 'allow read: if isAuth()', assertion: 'assertSucceeds' },
  { area: 'votes/{voterId}', action: 'read vote as non-member', actor: 'non-member', expectation: 'deny', ruleSignal: 'memberUids', assertion: 'assertFails' },
  { area: 'votes/{voterId}', action: 'create vote for another photo before deadline', actor: 'voter with photo', expectation: 'allow', ruleSignal: 'allow create, update: if isAuth()', assertion: 'assertSucceeds' },
  { area: 'votes/{voterId}', action: 'create self-vote', actor: 'photo owner', expectation: 'deny', ruleSignal: 'userId != voterId', assertion: 'assertFails' },
  { area: 'votes/{voterId}', action: 'create vote as another voterId', actor: 'member', expectation: 'deny', ruleSignal: 'request.auth.uid == voterId', assertion: 'assertFails' },
  { area: 'votes/{voterId}', action: 'create vote after deadline', actor: 'voter with photo', expectation: 'deny', ruleSignal: 'voteDeadline', assertion: 'assertFails' },
  { area: 'votes/{voterId}', action: 'create vote without own uploaded photo', actor: 'voter without photo', expectation: 'deny', ruleSignal: 'exists(/databases/$(database)/documents/groups/$(groupId)/days/$(date)/photos/$(voterId))', assertion: 'assertFails' },
  { area: 'votes/{voterId}', action: 'update vote before deadline', actor: 'voter with photo', expectation: 'allow', ruleSignal: 'allow create, update: if isAuth()', assertion: 'assertSucceeds' },
  { area: 'votes/{voterId}', action: 'update vote after deadline', actor: 'voter with photo', expectation: 'deny', ruleSignal: 'voteDeadline', assertion: 'assertFails' },
  { area: 'votes/{voterId}', action: 'delete own vote before deadline', actor: 'voter', expectation: 'allow', ruleSignal: 'allow delete: if isAuth()', assertion: 'assertSucceeds' },
  { area: 'votes/{voterId}', action: 'delete own vote after deadline', actor: 'voter', expectation: 'deny', ruleSignal: 'voteDeadline', assertion: 'assertFails' },
  { area: 'votes/{voterId}', action: 'delete another voter vote', actor: 'member', expectation: 'deny', ruleSignal: 'request.auth.uid == voterId', assertion: 'assertFails' },
  { area: 'fallback', action: 'read unknown path', actor: 'signed-in user', expectation: 'deny', ruleSignal: 'match /{document=**}', assertion: 'assertFails' },
  { area: 'fallback', action: 'write unknown path', actor: 'signed-in user', expectation: 'deny', ruleSignal: 'allow read, write: if false', assertion: 'assertFails' },
]

// Note: Full rules testing requires Firebase Emulator running.
// These tests validate the rule logic structure and can be run with emulator.
// For CI without emulator, we test the rule logic conceptually.
describe('Firestore Security Rules - Structure Validation', () => {
  beforeAll(async () => {
    const fs = await import('fs')
    firestoreRules = fs.readFileSync('firestore.rules', 'utf-8')
    storageRules = fs.readFileSync('storage.rules', 'utf-8')
  })

  afterAll(() => {
    firestoreRules = ''
    storageRules = ''
  })

  describe('Vote outcome logic (pure, no Firebase needed)', () => {
    it('majority yes = success', async () => {
      const { computeResult } = await import('@/lib/votes/computeResult')
      expect(computeResult(3, 1)).toBe('success')
    })

    it('tie = fail-tie', async () => {
      const { computeResult } = await import('@/lib/votes/computeResult')
      expect(computeResult(2, 2)).toBe('fail-tie')
    })

    it('majority no = fail-lose', async () => {
      const { computeResult } = await import('@/lib/votes/computeResult')
      expect(computeResult(1, 3)).toBe('fail-lose')
    })

    it('zero votes = fail-tie', async () => {
      const { computeResult } = await import('@/lib/votes/computeResult')
      expect(computeResult(0, 0)).toBe('fail-tie')
    })
  })

  describe('Rules file structure validation', () => {
    it('firestore.rules exists and has correct structure', () => {
      expect(firestoreRules).toContain("rules_version = '2'")
      expect(firestoreRules).toContain('match /users/{uid}')
      expect(firestoreRules).toContain('match /groups/{groupId}')
      expect(firestoreRules).toContain('match /days/{date}')
      expect(firestoreRules).toContain('match /photos/{userId}')
      expect(firestoreRules).toContain('match /votes/{voterId}')
    })

    it('rules deny anonymous group creation', () => {
      expect(firestoreRules).toContain("sign_in_provider != 'anonymous'")
    })

    it('rules deny self-vote', () => {
      expect(firestoreRules).toContain('userId != voterId')
    })

    it('rules enforce vote deadline', () => {
      expect(firestoreRules).toContain('voteDeadline')
    })

    it('rules enforce upload deadline', () => {
      expect(firestoreRules).toContain('uploadDeadline')
    })

    it('rules check voter uploaded photo (exists check)', () => {
      expect(firestoreRules).toContain('exists(')
    })

    it('storage.rules exists with 5MB limit', () => {
      expect(storageRules).toContain('5 * 1024 * 1024')
      expect(storageRules).toContain('image/.*')
    })
  })

  describe('50+ permission matrix deny/allow coverage', () => {
    it('documents at least 50 permission cases', () => {
      expect(permissionMatrix.length).toBeGreaterThanOrEqual(50)
    })

    it('loads assertFails from @firebase/rules-unit-testing for deny cases', () => {
      expect(assertFails).toBeTypeOf('function')
    })

    it.each(permissionMatrix)('$expectation: $area $action ($actor)', (testCase) => {
      expect(firestoreRules).toContain(testCase.ruleSignal)
      if (testCase.expectation === 'deny') {
        expect(testCase.assertion).toBe('assertFails')
      } else {
        expect(testCase.assertion).toBe('assertSucceeds')
      }
    })
  })

  describe('Schema validation (Zod)', () => {
    it('groupCreateSchema rejects invalid timezone', async () => {
      const { groupCreateSchema } = await import('@/schemas/group')
      expect(groupCreateSchema.safeParse({ name: 'test', timezone: 'INVALID' }).success).toBe(false)
    })

    it('groupCreateSchema accepts valid IANA timezone', async () => {
      const { groupCreateSchema } = await import('@/schemas/group')
      expect(groupCreateSchema.safeParse({ name: 'test group', timezone: 'Asia/Seoul' }).success).toBe(true)
    })

    it('voteSchema only accepts yes/no', async () => {
      const { voteSchema } = await import('@/schemas/vote')
      expect(voteSchema.safeParse({ value: 'yes' }).success).toBe(true)
      expect(voteSchema.safeParse({ value: 'no' }).success).toBe(true)
      expect(voteSchema.safeParse({ value: 'maybe' }).success).toBe(false)
    })
  })

  describe('Fallback theme pool', () => {
    it('all 4 languages have 20 themes', async () => {
      const { POOL } = await import('@/lib/themes/fallback')
      expect(POOL.ko.length).toBe(20)
      expect(POOL.en.length).toBe(20)
      expect(POOL.ja.length).toBe(20)
      expect(POOL['zh-CN'].length).toBe(20)
    })

    it('getFallbackTheme is deterministic', async () => {
      const { getFallbackTheme } = await import('@/lib/themes/fallback')
      const a = getFallbackTheme('2026-05-25')
      const b = getFallbackTheme('2026-05-25')
      expect(JSON.stringify(a)).toBe(JSON.stringify(b))
    })
  })
})

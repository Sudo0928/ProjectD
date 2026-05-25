# Group Photo Diary App (MVP)

## TL;DR

> **Quick Summary**: 매일 AI가 자동 생성한 주제로 그룹 멤버가 사진 1장을 업로드하고, 그룹 내 Yes/No 투표로 인증을 결정하는 그룹 사진 다이어리 앱을 Next.js 16 + Firebase 기반 PWA로 4개 언어(ko/en/ja/zh-CN)에 맞춰 구축한다.
>
> **Deliverables**:
> - 4가지 인증 방식(Google/Email/Apple/Anonymous) Firebase Auth 통합
> - 그룹 생성/가입/관리 (초대코드 + 초대링크, 최대 10명, 인당 5그룹)
> - AI 일일 주제 (OpenAI GPT-4o-mini, 4개 언어 동시, 정적 폴백 풀)
> - 사진 업로드 (EXIF 제거, 압축, 재개 가능 업로드, 교체-투표 초기화)
> - Yes/No 투표 + 결과 표시 (분모=참여자, 동점=실패)
> - 다국어 UI (next-intl) + PWA 설치
> - Firestore Security Rules + Cloud Functions (스케줄링 + 카운터 + 정리)
> - Vitest 유닛 테스트 + Playwright E2E + Firebase Emulator 보안 규칙 테스트
>
> **Estimated Effort**: XL
> **Parallel Execution**: YES - 6 waves + Final Verification wave
> **Critical Path**: 1 → 2 → 3 → 14 → 22 → 23 → 25 → 27 → F1-F4 → user okay

---

## Context

### Original Request
그룹 다이어리를 만들거야. 매일 주제를 던져주고, 해당 주제로 사진을 찍어 인증하는 어플이야. 주제 기능은 On/Off가 가능해. 그룹 내 투표로 과반수가 넘어야 인정이 되고, 동점은 실패야. 다개국어를 지원할 예정이야.

### Interview Summary
**Key Discussions** (드래프트 `.omo/drafts/group-diary-app.md` 참조):
- 백엔드 스택: Firebase (Firestore + Storage + Auth) 선택
- AI 제공자: OpenAI GPT-4o-mini, 4개 언어 1회 호출
- 지원 언어: ko/en/ja/zh-CN
- 인증: Google + Email/Password + Apple + Anonymous(읽기 전용)
- 그룹 정책: 최대 10명, 인당 5그룹, 초대코드+링크 둘 다 허용
- 시간 정책: 그룹 IANA 타임존 기준 00:00 리셋, 업로드 당일 23:59, 투표 익일 23:59
- 사진: 인당 1장, 캡션 허용, 5MB, EXIF 제거, 교체 가능(투표 초기화)
- 투표: Yes/No, 자기 사진 불가, 분모=실제 투표자, 동점=실패
- 주제 OFF 모드: 날짜별 그룹장이 (a) 자유+투표 또는 (b) 순수공유 선택
- MVP 범위: 코어 기능만, 댓글/좋아요/통계/푸시알림/다크모드 제외
- 테스트 전략: 구현 후 Vitest + Playwright

**Research Findings**:
- 프로젝트는 빈 Next.js 16.2 스캐폴드, Firebase/i18n/Auth 등 모든 의존성 미설치
- Next.js 16 App Router는 `next-intl` 권장, AGENTS.md는 `node_modules/next/dist/docs/` 참조 명시
- Firebase Admin SDK + 세션 쿠키 기반 SSR 인증이 정석 패턴

### Metis Review
**Identified Gaps** (모두 해결됨):
- 투표 분모 미정의 → `Yes / (Yes + No)` 실제 참여자 기준 확정
- 주제-OFF 모드 적용 단위 → 날짜별 (days/{date}.mode 필드)
- 미참여 표시의 표시면 부재 → MVP에서 제거 (단순화)
- 추가 가드레일 8건 채택: EXIF 제거 / displayName 강제 / 사진 교체-투표 초기화 / 마지막 관리자 탈퇴 차단 / IANA 타임존 / AI 폴백 풀 / FieldValue.increment / 트랜잭션 가입

---

## Work Objectives

### Core Objective
Next.js 16 + Firebase + OpenAI 기반의 그룹 사진 다이어리 PWA를 4개 언어로 구축하여, 그룹 멤버가 매일 AI 주제로 사진을 업로드하고 그룹 내 Yes/No 투표로 인증을 받을 수 있게 한다.

### Concrete Deliverables
- `app/[locale]/**/*.tsx`: 모든 페이지 (로그인, 그룹, 오늘, 설정)
- `lib/firebase/client.ts`, `lib/firebase/admin.ts`: Firebase SDK 싱글톤
- `functions/src/**/*.ts`: Cloud Functions (스케줄러, 트리거)
- `firestore.rules`, `storage.rules`: 보안 규칙
- `messages/{ko,en,ja,zh-CN}.json`: 번역 파일
- `public/manifest.json`, `public/sw.js`: PWA 자산
- `vitest.config.ts` + 유닛 테스트
- `playwright.config.ts` + E2E 테스트
- `firebase.json` + Emulator 설정

### Definition of Done
- [ ] `npm run build` → 빌드 성공 (warnings only)
- [ ] `npm run lint` → exit 0
- [ ] `npx tsc --noEmit` → exit 0
- [ ] `npx vitest run` → 모든 유닛 테스트 통과
- [ ] `npx playwright test` → 모든 E2E 테스트 통과
- [ ] `firebase emulators:exec "npx vitest run tests/rules"` → 보안 규칙 테스트 통과
- [ ] 4개 언어 페이지 모두 200 응답 (`/ko`, `/en`, `/ja`, `/zh-CN`)
- [ ] 모든 QA 시나리오 evidence 파일 `.omo/evidence/`에 존재

### Must Have
- Firebase Auth 4가지 방식 모두 작동
- 그룹 생성/가입/탈퇴/관리자 양도/강퇴 트랜잭션 작동
- AI 일일 주제 (4개 언어 동시) 또는 폴백 풀
- 사진 EXIF 제거 + 재개 업로드 + 압축
- 투표 Yes/No + 분모=실제 투표자 + 동점=실패 정확히 구현
- 사진 교체 시 votes 서브컬렉션 + 카운터 모두 초기화
- 마지막 관리자 탈퇴 차단
- 그룹 타임존 IANA 저장, DST 자동 처리
- 다국어 UI 4종 + 언어 자동 감지 + 수동 변경 지속
- PWA 설치 가능 (manifest + service worker)
- 모든 Firestore/Storage 보안 규칙 작성 및 테스트

### Must NOT Have (Guardrails)
- **댓글, 좋아요, 리액션** — UI 없음, 데이터 모델 없음
- **통계, 히스토리, 캘린더 뷰** — 오늘 화면만
- **푸시 알림 (FCM), 브라우저 알림 API** — MVP에서 절대 제외
- **검색 기능, 신고/차단, 결제, 프리미엄** — 없음
- **다크 모드** — Tailwind 라이트 톤 고정, `color-scheme: light` 고정
- **OpenAI API 키 클라이언트 노출** — `NEXT_PUBLIC_*` 금지, Cloud Functions Secret만
- **Firebase Client SDK를 Server Component에서 사용** — 모두 `"use client"`
- **`as any`, `@ts-ignore`** — 타입 우회 금지
- **Read-modify-write 패턴으로 카운터 갱신** — `FieldValue.increment()`만
- **`uploadBytes` 단일 업로드** — `uploadBytesResumable`만
- **EXIF 보존** — 모든 사진 업로드 전 EXIF 자동 제거
- **`next-pwa` 패키지** — App Router 호환 이슈, 직접 manifest+sw 구현
- **푸시 알림 코드, FCM 토큰 저장 등 알림 인프라** — 코드베이스에 흔적 금지
- **모더레이션 시스템(타인 사진 삭제 권한 부여 등)** — 자기 사진만 삭제, 부적절 콘텐츠는 강퇴로 대응
- **댓글/리액션용 Firestore 서브컬렉션** — 데이터 모델에 없음

### Spec Framework Integration
> 감지된 SDD 프레임워크 없음 — 해당 섹션 생략.

---

## Verification Strategy (MANDATORY)

> **ZERO HUMAN INTERVENTION** - 모든 검증은 에이전트가 직접 실행. 사람이 수동으로 확인하는 acceptance criteria는 금지.

### Test Decision
- **Infrastructure exists**: NO (현재 빈 스캐폴드)
- **Automated tests**: YES (구현 후 테스트)
- **Framework**: Vitest (유닛/통합) + Playwright (E2E) + Firebase Emulator Suite (보안 규칙)
- **TDD/Tests-after**: Tests-after. 코어 도메인 로직(투표 결과, 타임존 리셋, 폴백 풀)은 유닛 테스트, UI 흐름은 Playwright E2E.

### QA Policy
모든 태스크는 agent-executed QA scenarios 필수. Evidence는 `.omo/evidence/task-{N}-{scenario-slug}.{ext}`.

- **Frontend/UI**: Playwright (playwright skill) — 네비게이션, 클릭, 폼, DOM assertion, 스크린샷
- **API/Backend (Cloud Functions)**: Bash + curl (또는 Firebase Emulator HTTP 트리거) — 요청 보내고 응답 검증
- **Library/Module**: Bash (node/bun) — import, 함수 호출, 출력 비교
- **Security Rules**: Firebase Emulator + `@firebase/rules-unit-testing` — 인증/비인증 시나리오 모두

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Foundation — 시작 즉시, 8 parallel):
├── 1. 프로젝트 의존성 + next.config.ts + env 템플릿 [quick]
├── 2. Firebase SDK 초기화 (client + admin 싱글톤) [quick]
├── 3. Firestore 데이터 모델 + TypeScript 타입 [quick]
├── 4. Zod 검증 스키마 [quick]
├── 5. next-intl 설정 + 미들웨어 + 메시지 파일 [quick]
├── 6. PWA manifest + service worker + color-scheme light [quick]
├── 7. Tailwind v4 토큰 + 글로벌 레이아웃 [visual-engineering]
└── 8. 정적 폴백 주제 풀 (4언어 × 20개) [writing]

Wave 2 (Auth + Utilities, 5 parallel, depends Wave 1):
├── 9. Firebase Auth providers + 로그인/회원가입 페이지 [unspecified-high]
├── 10. User profile Firestore 동기화 훅 [quick]
├── 11. 언어 스위처 + locale 지속 [visual-engineering]
├── 12. Cloud Functions 프로젝트 설정 (firebase.json, functions/) [quick]
└── 13. 이미지 압축 + EXIF strip 유틸리티 [unspecified-high]

Wave 3 (Groups + Upload, 6 parallel, depends Wave 2):
├── 14. 그룹 생성 흐름 (트랜잭션 with memberCount) [deep]
├── 15. 그룹 가입 (초대코드 + 링크, 트랜잭션 with capacity check) [deep]
├── 16. 그룹 설정 페이지 (theme toggle / kick / transfer / leave + last-admin block) [unspecified-high]
├── 17. 그룹 목록 + 네비게이션 [visual-engineering]
├── 18. Firestore 보안 규칙: users/, groups/ [deep]
└── 19. 사진 업로드 컴포넌트 (resumable + EXIF + 압축 통합) [unspecified-high]

Wave 4 (Theme + Daily, 5 parallel, depends 12, 14, 19):
├── 20. Cloud Function: 스케줄 UTC cron + 그룹별 타임존 fan-out [ultrabrain]
├── 21. OpenAI 주제 생성 (재시도 + 폴백 풀) [deep]
├── 22. 오늘 화면 (주제 + 멤버 아바타 + 활동 보드) [visual-engineering]
├── 23. 사진 라이프사이클 (업로드 + 캡션 + 교체-투표초기화 + 자가삭제) [deep]
└── 24. Firestore 보안 규칙: days/, photos/ [deep]

Wave 5 (Voting, 4 parallel, depends 23, 24):
├── 25. 투표 컴포넌트 (Yes/No + 변경 + 자기투표 차단) [unspecified-high]
├── 26. Cloud Function: 투표 카운터 denormalization 트리거 [deep]
├── 27. 결과 표시 (마감 후 인증/실패 라벨) [visual-engineering]
└── 28. Firestore 보안 규칙: votes/ [deep]

Wave 6 (Tests + Polish, 5 parallel, depends Wave 5):
├── 29. Vitest 설정 + 핵심 유닛 테스트 (투표 로직 / 타임존 / 폴백 풀) [unspecified-high]
├── 30. Playwright 설정 + 인증/그룹 E2E [unspecified-high]
├── 31. Playwright E2E: 사진 업로드 + 투표 [unspecified-high]
├── 32. Firebase Emulator 보안 규칙 테스트 [deep]
└── 33. Error boundaries + empty states + loading states [visual-engineering]

Wave FINAL (모든 작업 후 — 4 parallel reviews, 그리고 user okay):
├── F1. 플랜 준수 감사 (oracle)
├── F2. 코드 품질 리뷰 (unspecified-high)
├── F3. 실제 수동 QA (unspecified-high + playwright)
└── F4. 범위 충실도 점검 (deep)
-> 결과 종합 → 사용자 명시적 okay 후 완료

Critical Path: 1 → 3 → 14 → 22 → 23 → 25 → 27 → F1-F4 → user okay
Parallel Speedup: ~65% 순차 대비
Max Concurrent: 8 (Wave 1)
```

### Dependency Matrix (요약 — 전체는 각 태스크의 Parallelization 섹션에 명시)

- **1-8 (Wave 1)**: 없음 → 9-13에 unblock
- **9-13 (Wave 2)**: 1-8 (필요한 것들) → 14-19에 unblock
- **14-19 (Wave 3)**: 9, 10, 18 (rules) 등 → 20, 22, 23에 unblock
- **20-24 (Wave 4)**: 12, 14, 19 → 25-28에 unblock
- **25-28 (Wave 5)**: 23, 24 → 29-33에 unblock
- **29-33 (Wave 6)**: 전체 구현 → F1-F4에 unblock
- **F1-F4 (Final)**: 모든 태스크 완료 → user okay

### Agent Dispatch Summary

- **Wave 1**: 8 — T1-T6 → `quick`, T7 → `visual-engineering`, T8 → `writing`
- **Wave 2**: 5 — T9, T13 → `unspecified-high`, T10, T12 → `quick`, T11 → `visual-engineering`
- **Wave 3**: 6 — T14, T15, T18 → `deep`, T16, T19 → `unspecified-high`, T17 → `visual-engineering`
- **Wave 4**: 5 — T20 → `ultrabrain`, T21, T23, T24 → `deep`, T22 → `visual-engineering`
- **Wave 5**: 4 — T25 → `unspecified-high`, T26, T28 → `deep`, T27 → `visual-engineering`
- **Wave 6**: 5 — T29, T30, T31 → `unspecified-high`, T32 → `deep`, T33 → `visual-engineering`
- **FINAL**: 4 — F1 → `oracle`, F2, F3 → `unspecified-high`, F4 → `deep`

---

## TODOs

- [x] 1. 프로젝트 의존성 설치 + 환경 설정

  **What to do**:
  - `package.json`에 의존성 추가: `firebase`, `firebase-admin`, `next-intl`, `react-hook-form`, `zod`, `@hookform/resolvers`, `browser-image-compression`, `date-fns`, `date-fns-tz`
  - devDependencies: `vitest`, `@vitejs/plugin-react`, `jsdom`, `@playwright/test`, `@firebase/rules-unit-testing`, `firebase-tools` (로컬)
  - `next.config.ts` 업데이트: `images.remotePatterns`에 Firebase Storage 도메인 추가
  - `.env.local.example` 생성 (모든 env 변수 키만, 값 placeholder)
  - `tsconfig.json`에 `"@/*": ["./*"]` paths alias 추가 (이미 있다면 유지)
  - `.gitignore`에 `.env.local`, `.firebase/`, `playwright-report/`, `test-results/` 추가
  - `npm install` 실행 후 lock 파일 커밋

  **Must NOT do**:
  - `next-pwa` 패키지 설치 금지 (App Router 호환 이슈)
  - `.env.local` 자체를 git에 추가 금지
  - `NEXT_PUBLIC_OPENAI_API_KEY` 같은 클라이언트 노출 키 추가 금지

  **Recommended Agent Profile**:
  - **Category**: `quick` — 단순 설치/설정, 새로운 로직 없음
  - **Skills**: 없음 (의존성 설치는 표준 작업)

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (T2-T8과 동시)
  - **Blocks**: T2(Firebase 의존성), T5(next-intl), T9(react-hook-form), T13(browser-image-compression), T29(vitest), T30(playwright)
  - **Blocked By**: None (즉시 시작 가능)

  **References**:

  **Pattern References** (existing code):
  - `package.json` (현재) — 기존 deps 유지, 추가만
  - `next.config.ts` (현재 비어있음) — 시작점

  **External References**:
  - Firebase Web SDK 설치: `node_modules/next/dist/docs/` 참조 (AGENTS.md 지시)
  - next-intl 설치 가이드: https://next-intl.dev/docs/getting-started/app-router
  - Vitest + Next.js: https://nextjs.org/docs/app/building-your-application/testing/vitest
  - Playwright: https://playwright.dev/docs/intro

  **WHY Each Reference Matters**:
  - AGENTS.md가 Next.js 16의 breaking change 가능성을 경고 → `node_modules/next/dist/docs/` 직접 참조 필수
  - next-intl은 App Router에서 정석 패턴 (i18n 라우팅, 미들웨어, 메타데이터)

  **Acceptance Criteria**:
  - [ ] `npm install` 성공 (exit 0)
  - [ ] `npx tsc --noEmit` exit 0 (의존성 추가 후 타입 깨짐 없음)
  - [ ] `cat .env.local.example` 출력에 OPENAI_API_KEY, FIREBASE_*, NEXT_PUBLIC_FIREBASE_* 키 모두 존재
  - [ ] `grep -r "NEXT_PUBLIC_OPENAI" .` 결과 0건 (절대 노출 금지)

  **QA Scenarios**:

  ```
  Scenario: 의존성 설치 검증 (happy path)
    Tool: Bash
    Preconditions: 빈 프로젝트, package.json만 존재
    Steps:
      1. `npm install` 실행
      2. `node -e "require('firebase/app'); require('next-intl'); require('zod'); console.log('OK')"` 실행
      3. `npx tsc --noEmit` 실행
    Expected Result: 모두 exit 0, "OK" 출력
    Failure Indicators: peer dependency 에러, tsc 에러
    Evidence: .omo/evidence/task-1-deps-install.txt (npm install 출력)

  Scenario: 환경 변수 누출 방지 (negative)
    Tool: Bash
    Preconditions: .env.local.example 작성됨
    Steps:
      1. `grep -E "NEXT_PUBLIC_(OPENAI|FIREBASE_PRIVATE)" .env.local.example`
      2. `grep -r "NEXT_PUBLIC_OPENAI" .` (전체 코드베이스)
    Expected Result: 두 grep 모두 결과 0건 (exit 1)
    Evidence: .omo/evidence/task-1-env-leak-check.txt
  ```

  **Commit**: YES (groups: setup)
  - Message: `setup(deps): install firebase, next-intl, zod, react-hook-form, image-compression, test tools`
  - Files: `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `.gitignore`, `.env.local.example`
  - Pre-commit: `npx tsc --noEmit`

- [x] 2. Firebase SDK 초기화 (client + admin 싱글톤)

  **What to do**:
  - `lib/firebase/client.ts` 생성: `initializeApp` 싱글톤, `getAuth`, `getFirestore`, `getStorage` exports. `getApps().length` 체크로 중복 초기화 방지.
  - `lib/firebase/admin.ts` 생성: `firebase-admin` 싱글톤, service account credential via env 변수 (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
  - `lib/firebase/client.ts`에 `"use client"` 또는 모듈을 import하는 곳에서 client 마킹을 강제하는 규칙 주석 추가
  - `firebase.json` 기본 구조 생성 (firestore, storage, functions, emulators 설정 placeholder)
  - `firestore.rules` 시작 파일 (deny-all default)
  - `storage.rules` 시작 파일 (deny-all default)

  **Must NOT do**:
  - `lib/firebase/client.ts`에서 `firebase-admin` import 금지
  - `lib/firebase/admin.ts`에서 `firebase/app` (client SDK) import 금지
  - Private key를 코드에 하드코딩 금지
  - 개발 환경에서 prod credentials 사용 금지 (emulator 우선)

  **Recommended Agent Profile**:
  - **Category**: `quick` — 표준 설정 패턴
  - **Skills**: `context7-mcp` — Firebase v10+ modular SDK 최신 API 확인

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (T1, T3-T8과 동시)
  - **Blocks**: T9 (Auth), T10 (User sync), T14-T16 (Groups), T19 (Upload), T20-T28 (모든 Firebase 사용 태스크)
  - **Blocked By**: T1 (의존성 설치)

  **References**:

  **Pattern References**:
  - 없음 (신규 생성)

  **External References**:
  - Firebase modular SDK v10+: https://firebase.google.com/docs/web/modular-upgrade
  - Firebase Admin Node.js: https://firebase.google.com/docs/admin/setup
  - Next.js App Router + Firebase 패턴 (검색 권장)

  **WHY Each Reference Matters**:
  - v10 modular SDK는 v8과 import 패턴이 완전히 다름 — `import { getAuth } from "firebase/auth"`
  - Admin SDK는 service account를 environment variable로 받는 패턴이 SSR에서 표준

  **Acceptance Criteria**:
  - [ ] `lib/firebase/client.ts` 존재, `getApps().length` 체크 포함
  - [ ] `lib/firebase/admin.ts` 존재, env 변수 기반 초기화
  - [ ] `grep "firebase-admin" lib/firebase/client.ts` 결과 0건
  - [ ] `grep "firebase/app" lib/firebase/admin.ts` 결과 0건
  - [ ] `firebase.json` 파싱 가능 (`firebase --version && firebase init --help` 작동)
  - [ ] `firestore.rules`와 `storage.rules` deny-all 기본값
  - [ ] `npx tsc --noEmit` exit 0

  **QA Scenarios**:

  ```
  Scenario: Client SDK 싱글톤 검증 (happy path)
    Tool: Bash (node 스크립트)
    Preconditions: T1 완료, .env.local 작성됨
    Steps:
      1. `node --experimental-vm-modules -e "import('./lib/firebase/client.js').then(m => { console.log(typeof m.auth, typeof m.db); })"`
      2. 두 번 호출 시 동일 인스턴스 반환 확인
    Expected Result: typeof auth === 'object', typeof db === 'object'
    Evidence: .omo/evidence/task-2-client-singleton.txt

  Scenario: SDK 격리 검증 (negative)
    Tool: Bash
    Preconditions: 두 SDK 파일 존재
    Steps:
      1. `grep -E "from ['\"]firebase-admin" lib/firebase/client.ts`
      2. `grep -E "from ['\"]firebase/(app|auth|firestore|storage)" lib/firebase/admin.ts`
    Expected Result: 두 grep 모두 결과 0건
    Evidence: .omo/evidence/task-2-sdk-isolation.txt
  ```

  **Commit**: YES
  - Message: `feat(firebase): add client and admin SDK singletons with rules placeholders`
  - Files: `lib/firebase/client.ts`, `lib/firebase/admin.ts`, `firebase.json`, `firestore.rules`, `storage.rules`
  - Pre-commit: `npx tsc --noEmit`

- [x] 3. Firestore 데이터 모델 + TypeScript 타입

  **What to do**:
  - `types/db.ts` 생성: 모든 Firestore 컬렉션의 TypeScript 인터페이스
    - `UserDoc`: { uid, displayName, email, locale, createdGroupCount, createdAt }
    - `GroupDoc`: { id, name, adminUid, memberUids: string[], memberCount, timezone (IANA), themeEnabledDefault, inviteCode, createdAt }
    - `DayDoc`: { date (YYYY-MM-DD), mode: 'theme' | 'free-with-vote' | 'free-no-vote', themes: { ko, en, ja, 'zh-CN' } | null, uploadDeadline (Timestamp), voteDeadline (Timestamp), themeSource: 'ai' | 'fallback' }
    - `PhotoDoc`: { userId, storageURL, caption?, yesCount, noCount, uploadedAt, replaceCount }
    - `VoteDoc`: { voterId, value: 'yes' | 'no', votedAt }
  - `types/locale.ts`: `Locale = 'ko' | 'en' | 'ja' | 'zh-CN'` + `LOCALES` array + `DEFAULT_LOCALE`
  - `lib/db/paths.ts`: 모든 Firestore 경로 헬퍼 (typed paths)
    - `userPath(uid)`, `groupPath(groupId)`, `dayPath(groupId, date)`, `photoPath(groupId, date, userId)`, `votePath(groupId, date, userId, voterId)`

  **Must NOT do**:
  - Firestore Timestamp을 `Date`나 `number`로 잘못 타입핑 금지 → `Timestamp` 또는 `FieldValue` 사용
  - `any` 타입 사용 금지
  - 미참여 멤버 관련 필드 추가 금지 (MVP 제외)
  - 댓글, 리액션, 좋아요 관련 필드 추가 금지

  **Recommended Agent Profile**:
  - **Category**: `quick` — 타입 정의 단순
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (T1, T2, T4-T8과 동시)
  - **Blocks**: T4 (Zod 스키마), T10, T14-T16, T18, T19, T22-T28
  - **Blocked By**: T1 (TypeScript 설정)

  **References**:

  **Pattern References**:
  - `.omo/drafts/group-diary-app.md` "Firestore 데이터 모델" 섹션 — 컬렉션 구조 정의

  **External References**:
  - Firestore 데이터 타입: https://firebase.google.com/docs/firestore/manage-data/data-types
  - TypeScript Firestore 타이핑 패턴: `import { Timestamp, FieldValue } from "firebase/firestore"`

  **WHY**:
  - 모델은 T18, T24, T28의 보안 규칙 기준이 되므로 일관성 필수
  - `replaceCount`는 사진 교체 시 votes 초기화 트리거의 audit용

  **Acceptance Criteria**:
  - [ ] `types/db.ts`에 5개 인터페이스 모두 존재
  - [ ] `grep -E "any\\b" types/db.ts` 결과 0건
  - [ ] `lib/db/paths.ts`의 모든 헬퍼가 string 리턴 + typed args
  - [ ] `npx tsc --noEmit` exit 0
  - [ ] `LOCALES.length === 4` 확인

  **QA Scenarios**:

  ```
  Scenario: 타입 정의 컴파일 (happy path)
    Tool: Bash
    Preconditions: T1 완료
    Steps:
      1. `npx tsc --noEmit types/db.ts types/locale.ts lib/db/paths.ts`
      2. `node -e "const { LOCALES } = require('./types/locale'); console.log(LOCALES.length === 4 ? 'PASS' : 'FAIL')"`
    Expected Result: tsc exit 0, 출력 "PASS"
    Evidence: .omo/evidence/task-3-types-compile.txt

  Scenario: any 타입 누출 방지 (negative)
    Tool: Bash
    Preconditions: types/ 파일 작성됨
    Steps:
      1. `grep -nE ":\\s*any\\b|<any>" types/db.ts types/locale.ts lib/db/paths.ts`
    Expected Result: 결과 0건
    Evidence: .omo/evidence/task-3-no-any.txt
  ```

  **Commit**: YES
  - Message: `feat(types): add Firestore data model types and path helpers`
  - Files: `types/db.ts`, `types/locale.ts`, `lib/db/paths.ts`
  - Pre-commit: `npx tsc --noEmit`

- [x] 4. Zod 검증 스키마

  **What to do**:
  - `schemas/auth.ts`: 회원가입 (이메일+비번+displayName), 로그인 스키마
  - `schemas/group.ts`: 그룹 생성 (name 2-30자, timezone IANA), 그룹 가입 (invite code 6-8자)
  - `schemas/photo.ts`: 사진 업로드 (caption 0-200자, 파일은 별도 검증)
  - `schemas/vote.ts`: 투표 (`'yes' | 'no'` enum)
  - `schemas/profile.ts`: displayName 변경, locale 변경
  - 모든 스키마는 `z.object().strict()` 사용 (extra field 거부)
  - 4개 언어용 에러 메시지는 별도 함수로 (i18n 통합은 T5에서)

  **Must NOT do**:
  - 비밀번호 평문 저장 스키마 금지 (Firebase Auth가 처리)
  - displayName XSS 검증 우회 금지 — 최대 길이 + 특수문자 제한
  - timezone에 임의 string 허용 금지 → IANA `Intl.DateTimeFormat().resolvedOptions().timeZone` 호환 검증

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES (T3과 직렬 권장 — T3 타입을 참조)
  - **Parallel Group**: Wave 1 후반 (T3 완료 후)
  - **Blocks**: T9 (Auth 폼), T14 (Group 생성), T19 (Upload), T25 (Vote)
  - **Blocked By**: T3 (타입), T1 (zod 설치)

  **References**:

  **Pattern References**:
  - `types/db.ts` (T3) — 필드 길이/제약을 데이터 모델과 일치시킬 것

  **External References**:
  - Zod docs: https://zod.dev
  - IANA timezone 검증: `Intl.supportedValuesOf('timeZone')` (Node 18+)

  **WHY**:
  - Zod는 server actions / client forms 양쪽에서 재사용 → 단일 진실의 원천
  - `.strict()`는 인젝션 방지 (예: extra field로 admin 권한 escalation 시도)

  **Acceptance Criteria**:
  - [ ] 5개 스키마 파일 존재
  - [ ] 모든 `z.object()`에 `.strict()` 적용
  - [ ] timezone IANA 검증 로직 존재 (`Intl.supportedValuesOf('timeZone').includes(tz)`)
  - [ ] `npx vitest run schemas/` (간단한 검증 테스트) 통과 — T29에서 작성 가능, 여기는 컴파일만

  **QA Scenarios**:

  ```
  Scenario: 유효한 입력 통과 (happy path)
    Tool: Bash (node script)
    Preconditions: T3, T1 완료
    Steps:
      1. node -e "const { groupCreateSchema } = require('./schemas/group'); const r = groupCreateSchema.safeParse({ name: '우리 모임', timezone: 'Asia/Seoul' }); console.log(r.success)"
    Expected Result: 출력 "true"
    Evidence: .omo/evidence/task-4-schema-happy.txt

  Scenario: 잘못된 timezone 거부 (negative)
    Tool: Bash
    Preconditions: schemas/ 작성됨
    Steps:
      1. node -e "const { groupCreateSchema } = require('./schemas/group'); const r = groupCreateSchema.safeParse({ name: 'x', timezone: 'FAKE/Zone' }); console.log(r.success === false ? 'PASS' : 'FAIL')"
      2. node -e "const { groupCreateSchema } = require('./schemas/group'); const r = groupCreateSchema.safeParse({ name: 'x', timezone: 'Asia/Seoul', extraField: 'bad' }); console.log(r.success === false ? 'PASS' : 'FAIL')"
    Expected Result: 둘 다 "PASS" 출력
    Evidence: .omo/evidence/task-4-schema-strict.txt
  ```

  **Commit**: YES
  - Message: `feat(schemas): add Zod schemas for auth, group, photo, vote, profile`
  - Files: `schemas/*.ts`
  - Pre-commit: `npx tsc --noEmit`

- [x] 5. next-intl 설정 + 미들웨어 + 메시지 파일 스캐폴드

  **What to do**:
  - `next-intl` App Router 통합: `i18n/routing.ts` (locales=['ko','en','ja','zh-CN'], defaultLocale='en')
  - `middleware.ts` 생성: `createMiddleware` from next-intl. 미들웨어는 locale 처리만, auth는 클라이언트 쪽에서.
  - `app/[locale]/layout.tsx`: NextIntlClientProvider 래핑
  - `app/[locale]/page.tsx`: 기본 랜딩 페이지 (다국어 헬로 메시지로 검증)
  - `messages/{ko,en,ja,zh-CN}.json` 스캐폴드: 공통 키 5-10개만 (`common.appName`, `common.signIn`, `common.signOut`, `common.create`, `common.cancel`)
  - `i18n/request.ts`: `getRequestConfig` 정의 (locale에 따라 동적 메시지 로드)
  - 루트 `app/page.tsx` 제거 (locale로 모든 라우팅)

  **Must NOT do**:
  - locale 외 라우팅 처리(auth 등) 미들웨어에 추가 금지
  - 메시지 파일에 인라인 HTML 금지 (XSS 위험)
  - 4개 언어 중 하나라도 누락 금지

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: `context7-mcp` — next-intl v3+ App Router 가이드 확인

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1 (T1, T2, T3, T4, T6-T8과 동시)
  - **Blocks**: T11 (Language switcher), T9 (로그인 페이지), T17 (그룹 목록), T22 (오늘 화면), 모든 UI 태스크
  - **Blocked By**: T1 (next-intl 설치)

  **References**:

  **Pattern References**:
  - 없음 (신규 i18n 설정)

  **External References**:
  - next-intl App Router: https://next-intl.dev/docs/getting-started/app-router/with-i18n-routing
  - 미들웨어 작성: https://next-intl.dev/docs/routing/middleware
  - AGENTS.md 명시: `node_modules/next/dist/docs/` 확인

  **WHY**:
  - next-intl이 미들웨어로 URL 변환을 처리하므로 다른 미들웨어와의 충돌 회피 필요
  - Firebase Auth는 클라이언트 사이드 redirect(`useRouter().push`)로 처리, 미들웨어 충돌 방지

  **Acceptance Criteria**:
  - [ ] `middleware.ts` 존재, next-intl `createMiddleware`만 사용
  - [ ] 4개 locale 디렉토리 라우팅 작동 (`/ko`, `/en`, `/ja`, `/zh-CN`)
  - [ ] 4개 메시지 파일 모두 존재, 동일한 키 집합
  - [ ] `app/page.tsx` 부재 (locale 전용)

  **QA Scenarios**:

  ```
  Scenario: 4개 언어 라우팅 (happy path)
    Tool: Playwright
    Preconditions: T5 구현 완료, `npm run dev` 실행 중
    Steps:
      1. page.goto('http://localhost:3000/ko') → status 200
      2. page.locator('html').getAttribute('lang') === 'ko'
      3. page.goto('http://localhost:3000/en') → status 200, lang === 'en'
      4. page.goto('http://localhost:3000/ja') → status 200, lang === 'ja'
      5. page.goto('http://localhost:3000/zh-CN') → status 200, lang === 'zh-CN'
      6. page.screenshot path: .omo/evidence/task-5-locales-{ko,en,ja,zh-CN}.png
    Expected Result: 4개 모두 200, lang attr 정확
    Evidence: .omo/evidence/task-5-locales-*.png

  Scenario: 메시지 키 일관성 (negative)
    Tool: Bash
    Preconditions: 4개 메시지 파일 작성됨
    Steps:
      1. node -e "const files = ['ko','en','ja','zh-CN'].map(l => Object.keys(require('./messages/'+l+'.json').common).sort().join(',')); console.log(new Set(files).size === 1 ? 'PASS' : 'FAIL: keys differ')"
    Expected Result: "PASS" 출력
    Evidence: .omo/evidence/task-5-message-keys.txt
  ```

  **Commit**: YES
  - Message: `feat(i18n): set up next-intl with ko/en/ja/zh-CN routing and middleware`
  - Files: `i18n/`, `middleware.ts`, `app/[locale]/*`, `messages/*.json`
  - Pre-commit: `npx tsc --noEmit && npm run lint`

- [x] 6. PWA manifest + service worker + color-scheme 고정

  **What to do**:
  - `public/manifest.json`: name="Group Diary", short_name="Diary", display="standalone", start_url="/", `theme_color`, `background_color`, icons (192, 512 placeholder)
  - `public/sw.js`: 최소 service worker (install/activate 핸들러 + 정적 자산만 캐시, RSC는 제외)
  - `app/[locale]/layout.tsx`에 `<meta name="color-scheme" content="light">`, `<meta name="theme-color" content="#ffffff">`, manifest link 추가
  - `public/icons/icon-192.png`, `icon-512.png` (placeholder 단색 이미지로 시작 — 실제 디자인은 추후)
  - `app/sw-register.tsx` (client component): service worker 등록 로직, layout에서 호출

  **Must NOT do**:
  - `next-pwa` 패키지 사용 금지 (App Router 비호환)
  - `/_next/*`, RSC 페이로드 캐싱 금지 (stale data 위험)
  - 다크모드 자동 적용 금지 — `color-scheme: light` 고정

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: T33 (PWA 설치 프롬프트 UI는 정책상 MVP 제외지만 manifest 존재 확인은 필요)
  - **Blocked By**: T1

  **References**:

  **External References**:
  - Web App Manifest: https://developer.mozilla.org/en-US/docs/Web/Manifest
  - Service Worker 기초: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
  - color-scheme: https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme

  **WHY**:
  - 모바일 다크모드일 때 흰 배경이 OS UI와 충돌 → `color-scheme: light`로 명시 시 OS도 라이트 톤으로 처리
  - service worker는 fetch 핸들러 신중히 — RSC 캐싱 시 stale data로 인증/투표 불일치 발생

  **Acceptance Criteria**:
  - [ ] `public/manifest.json` 파싱 가능, 모든 필수 필드 존재
  - [ ] `public/sw.js` 존재, fetch 핸들러 없거나 정적 자산만 (`.png`, `.svg`, `.woff2`)
  - [ ] `<meta name="color-scheme" content="light">` 모든 페이지에서 렌더링
  - [ ] Chrome DevTools "Application > Manifest" 에러 0건

  **QA Scenarios**:

  ```
  Scenario: PWA 설치 가능 여부 (happy path)
    Tool: Playwright
    Preconditions: T6 완료, `npm run build && npm start`
    Steps:
      1. page.goto('http://localhost:3000/ko')
      2. const manifest = await page.evaluate(() => fetch('/manifest.json').then(r => r.json()))
      3. expect(manifest.name).toBe('Group Diary')
      4. expect(manifest.display).toBe('standalone')
      5. expect(manifest.icons.length).toBeGreaterThanOrEqual(2)
      6. const sw = await page.evaluate(() => navigator.serviceWorker?.getRegistration())
      7. screenshot: .omo/evidence/task-6-pwa-manifest.png
    Expected Result: 모든 assertion 통과
    Evidence: .omo/evidence/task-6-pwa-manifest.png + .omo/evidence/task-6-manifest.json

  Scenario: 다크모드 강제 라이트 (negative for dark scheme)
    Tool: Playwright
    Preconditions: T6 완료
    Steps:
      1. page.emulateMedia({ colorScheme: 'dark' })
      2. page.goto('http://localhost:3000/ko')
      3. const meta = await page.locator('meta[name="color-scheme"]').getAttribute('content')
      4. expect(meta).toBe('light')
      5. screenshot: .omo/evidence/task-6-dark-mode-forced-light.png
    Expected Result: meta content === 'light', 화면 라이트 톤 유지
    Evidence: .omo/evidence/task-6-dark-mode-forced-light.png
  ```

  **Commit**: YES
  - Message: `feat(pwa): add manifest, service worker, and color-scheme light`
  - Files: `public/manifest.json`, `public/sw.js`, `public/icons/*`, `app/sw-register.tsx`, `app/[locale]/layout.tsx`
  - Pre-commit: `npx tsc --noEmit && npm run build`

- [x] 7. Tailwind v4 토큰 + 글로벌 레이아웃

  **What to do**:
  - `app/globals.css` 업데이트: Tailwind v4 `@theme` 디렉티브로 디자인 토큰 정의
    - 색상: primary, neutral, success, danger, surface, text (라이트 톤만)
    - 간격, 라운드(rounded-card, rounded-button), 그림자
    - 폰트: Geist (이미 설정됨) 확장
  - `app/[locale]/layout.tsx` 글로벌 레이아웃: 헤더(앱명 + 언어 스위처 placeholder), 메인 슬롯, 모바일 친화적 max-w-md container
  - `components/ui/`: 기본 컴포넌트 4개
    - `Button.tsx` (primary/secondary/ghost variants)
    - `Card.tsx` (그룹 카드, 사진 카드용)
    - `Input.tsx` (텍스트 input + 에러 표시)
    - `Avatar.tsx` (displayName 이니셜 표시)
  - 모든 컴포넌트는 `"use client"` 또는 unstyled-server-friendly 분리

  **Must NOT do**:
  - dark: variant Tailwind 클래스 사용 금지
  - 인라인 style 색상 사용 금지 (토큰만 사용)
  - 컴포넌트에 비즈니스 로직 포함 금지

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: `frontend-ui-ux` — 디자인 토큰과 모바일 우선 레이아웃

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: 모든 UI 태스크 (T9, T11, T16, T17, T22, T25, T27, T33)
  - **Blocked By**: T1 (Tailwind v4 이미 설치됨, 사용만 필요)

  **References**:

  **Pattern References**:
  - `app/globals.css` (현재) — 시작 토대
  - `app/page.tsx` (현재 Next.js 기본 페이지) — 제거 또는 교체 대상

  **External References**:
  - Tailwind v4 `@theme`: https://tailwindcss.com/docs/v4-beta#theme
  - Mobile-first 가이드라인

  **WHY**:
  - v4의 `@theme` 디렉티브가 v3의 `tailwind.config.ts`를 대체 — 토큰 정의가 CSS 안에서 이루어짐
  - 모바일 우선(max-w-md)으로 PWA 컨텍스트에 최적화

  **Acceptance Criteria**:
  - [ ] `app/globals.css`에 `@theme` 블록 존재, 8+ 토큰 정의
  - [ ] `components/ui/` 4개 컴포넌트 존재
  - [ ] `grep -E "dark:" components/ app/` 결과 0건
  - [ ] `npm run build` 성공
  - [ ] Lighthouse Mobile 점수 측정 가능 (Performance ≥ 60 — 빈 페이지 기준)

  **QA Scenarios**:

  ```
  Scenario: 글로벌 레이아웃 렌더링 (happy path)
    Tool: Playwright
    Preconditions: T5, T7 완료
    Steps:
      1. page.goto('http://localhost:3000/ko')
      2. expect(page.locator('header')).toBeVisible()
      3. expect(page.locator('main')).toBeVisible()
      4. const container = await page.locator('main').first().evaluate(el => getComputedStyle(el).maxWidth)
      5. expect(container).toMatch(/^[3-5]\d\dpx$/) // max-w-md 근사값
      6. screenshot: .omo/evidence/task-7-layout-mobile.png (viewport 375x812)
    Expected Result: 모바일 레이아웃 정상 표시
    Evidence: .omo/evidence/task-7-layout-mobile.png

  Scenario: 다크모드 우회 시도 차단 (negative)
    Tool: Bash
    Preconditions: T7 완료
    Steps:
      1. grep -rnE "dark:" app/ components/
    Expected Result: 결과 0건
    Evidence: .omo/evidence/task-7-no-dark-variant.txt
  ```

  **Commit**: YES
  - Message: `feat(ui): add Tailwind v4 design tokens and base UI components`
  - Files: `app/globals.css`, `app/[locale]/layout.tsx`, `components/ui/*.tsx`
  - Pre-commit: `npx tsc --noEmit && npm run build`

- [x] 8. 정적 폴백 주제 풀 (4언어 × 20개)

  **What to do**:
  - `lib/themes/fallback.ts` 생성
  - 각 언어별 20개 일상적인 사진 주제 작성 (예: "오늘의 점심", "창문 밖 풍경", "내 책상", "좋아하는 책 한 권"...)
  - 4개 언어 모두 의미적으로 동등하게 번역 (ko 기준 작성 후 다른 언어 번역)
  - 함수 `getFallbackTheme()`: 날짜를 시드로 한 결정적 무작위 선택 (같은 날 같은 주제 보장)
    - `function getFallbackTheme(dateISO: string): Record<Locale, string>`
  - 단위 테스트 작성 가능한 구조 (T29에서 검증)

  **Must NOT do**:
  - 정치/종교/민감 주제 포함 금지
  - 언어별로 다른 주제 부여 금지 (4개 언어가 같은 의미)
  - 외부 API 호출 금지 (이건 폴백, 완전 정적)
  - 비결정적 `Math.random()` 사용 금지 (같은 날 같은 주제 위해 시드 필요)

  **Recommended Agent Profile**:
  - **Category**: `writing` — 다국어 콘텐츠 번역 + 큐레이션
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: T21 (OpenAI 통합 — 실패 시 이 풀로 폴백)
  - **Blocked By**: T3 (Locale 타입)

  **References**:

  **Pattern References**:
  - `types/locale.ts` (T3) — Locale 타입 사용

  **WHY**:
  - 결정적 시드: 같은 날 멤버들이 다른 주제를 보면 안 됨 → `dateISO`로 시드
  - 20개 × 4 = 80 항목. 1년에 약 18번 반복되지만 MVP로 OK
  - 정치/종교 제외는 그룹 분위기 보호

  **Acceptance Criteria**:
  - [ ] `lib/themes/fallback.ts` 존재
  - [ ] 4개 언어 × 20개 = 80개 주제 정의
  - [ ] `getFallbackTheme('2026-05-25')` 동일 호출 → 동일 결과 (idempotent)
  - [ ] 다른 날짜 → 다른 주제 (적어도 19/20 다름)

  **QA Scenarios**:

  ```
  Scenario: 결정적 폴백 (happy path)
    Tool: Bash (node)
    Preconditions: T8 완료
    Steps:
      1. node -e "const { getFallbackTheme } = require('./lib/themes/fallback'); const a = getFallbackTheme('2026-05-25'); const b = getFallbackTheme('2026-05-25'); console.log(JSON.stringify(a) === JSON.stringify(b) ? 'PASS' : 'FAIL')"
      2. node -e "const { getFallbackTheme } = require('./lib/themes/fallback'); const t = getFallbackTheme('2026-05-25'); console.log(t.ko && t.en && t.ja && t['zh-CN'] ? 'PASS' : 'FAIL')"
    Expected Result: 두 호출 모두 "PASS"
    Evidence: .omo/evidence/task-8-fallback-deterministic.txt

  Scenario: 풀 크기 검증 (negative — 풀이 작거나 누락)
    Tool: Bash
    Preconditions: T8 완료
    Steps:
      1. node -e "const m = require('./lib/themes/fallback'); console.log(Object.values(m.POOL).every(arr => arr.length >= 20) ? 'PASS' : 'FAIL')"
    Expected Result: "PASS"
    Evidence: .omo/evidence/task-8-pool-size.txt
  ```

  **Commit**: YES
  - Message: `feat(themes): add static fallback theme pool (4 langs × 20 items)`
  - Files: `lib/themes/fallback.ts`
  - Pre-commit: `npx tsc --noEmit`

- [x] 9. Firebase Auth providers + 로그인/회원가입 페이지

  **What to do**:
  - `lib/auth/providers.ts`: Google, Apple, Email/Password, Anonymous 프로바이더 헬퍼 함수
    - `signInWithGoogle()`, `signInWithApple()`, `signInWithEmail(email, password)`, `signUpWithEmail(email, password, displayName)`, `signInAnonymously()`, `signOut()`
  - `app/[locale]/(auth)/login/page.tsx`: 로그인 페이지 (4가지 옵션 버튼, react-hook-form + Zod)
  - `app/[locale]/(auth)/signup/page.tsx`: 회원가입 (이메일+비밀번호+displayName 강제 입력)
  - `app/[locale]/(auth)/layout.tsx`: 인증 전용 레이아웃 (헤더 없음, 가운데 정렬)
  - `hooks/useAuth.ts`: `onAuthStateChanged` 구독, `{ user, loading }` 반환
  - displayName 미설정 시(이메일 가입) 강제 입력 단계
  - 익명 사용자는 그룹 생성/가입 시도 시 안내 모달로 정식 계정 유도

  **Must NOT do**:
  - 비밀번호 평문 어디든 노출 금지 (입력 후 즉시 Firebase Auth)
  - 클라이언트에 service account 키 노출 금지
  - 익명 사용자에게 그룹 생성 권한 부여 금지

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high` — 4가지 프로바이더 통합 + 폼 + 익명 권한 처리
  - **Skills**: `context7-mcp` — Firebase Auth v10+ provider API
  - **Skills Evaluated but Omitted**:
    - `supabase`: 도메인 불일치 (Firebase 사용)

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2 (T10-T13과 동시)
  - **Blocks**: T10 (User profile sync는 useAuth 의존), T14-T16 (Groups), 모든 보호된 라우트
  - **Blocked By**: T1, T2, T4, T5, T7

  **References**:

  **Pattern References**:
  - `lib/firebase/client.ts` (T2) — auth 인스턴스
  - `schemas/auth.ts` (T4) — Zod 폼 검증

  **External References**:
  - Firebase Auth providers: https://firebase.google.com/docs/auth/web/google-signin
  - Apple Sign-In setup: https://firebase.google.com/docs/auth/web/apple
  - react-hook-form + Zod: https://react-hook-form.com/get-started#SchemaValidation

  **WHY**:
  - displayName이 필수임을 코드 레벨에서 강제 — 빈 string으로 진행 못 하게 함
  - 익명 → 정식 계정 업그레이드 경로는 MVP 아니지만, 안내는 필수

  **Acceptance Criteria**:
  - [ ] 4가지 프로바이더 모두 함수로 노출
  - [ ] 회원가입 폼: displayName 빈 값 → 에러 표시
  - [ ] `/ko/login`, `/en/login`, `/ja/login`, `/zh-CN/login` 모두 200
  - [ ] 익명 사용자는 그룹 생성 버튼 비활성화 또는 안내 모달

  **QA Scenarios**:

  ```
  Scenario: Google 로그인 흐름 (Playwright + 에뮬레이터 mock)
    Tool: Playwright + Firebase Auth Emulator
    Preconditions: T9 완료, `firebase emulators:start --only auth`
    Steps:
      1. page.goto('http://localhost:3000/ko/login')
      2. await page.locator('[data-testid="signin-google"]').click()
      3. (에뮬레이터 UI에서 가상 계정 선택)
      4. await page.waitForURL(/\/(ko|en|ja|zh-CN)\/groups$/, { timeout: 10000 })
      5. screenshot: .omo/evidence/task-9-google-signin.png
    Expected Result: 그룹 목록 페이지로 리다이렉트
    Evidence: .omo/evidence/task-9-google-signin.png

  Scenario: displayName 누락 거부 (negative)
    Tool: Playwright
    Preconditions: T9 완료
    Steps:
      1. page.goto('http://localhost:3000/ko/signup')
      2. page.fill('[data-testid="email"]', 'test@example.com')
      3. page.fill('[data-testid="password"]', 'Pass1234!')
      4. // displayName은 비워둠
      5. page.click('[data-testid="submit"]')
      6. expect(page.locator('[data-testid="error-displayName"]')).toBeVisible()
      7. screenshot: .omo/evidence/task-9-signup-displayname-required.png
    Expected Result: 에러 메시지 표시, 제출 차단
    Evidence: .omo/evidence/task-9-signup-displayname-required.png
  ```

  **Commit**: YES
  - Message: `feat(auth): add 4 sign-in providers and login/signup pages with displayName requirement`
  - Files: `lib/auth/*`, `app/[locale]/(auth)/*`, `hooks/useAuth.ts`
  - Pre-commit: `npx tsc --noEmit && npm run lint`

- [x] 10. User profile Firestore 동기화 훅 + Auth state 전역

  **What to do**:
  - `hooks/useAuth.ts` 확장: Auth state 변경 시 `users/{uid}` 문서 upsert (displayName, email, locale, createdGroupCount=0)
  - `lib/auth/syncUserDoc.ts`: 멱등 sync 함수 (이미 있으면 displayName/locale만 업데이트, 없으면 전체 생성)
  - `app/[locale]/layout.tsx`에 AuthProvider 추가 (전역 user 컨텍스트)
  - locale 변경 시 user doc의 locale 필드 업데이트 (T11과 통합)
  - 익명 사용자도 `users/` 문서 생성하되 `isAnonymous: true` 플래그
  - 로그아웃 시 client 캐시 정리

  **Must NOT do**:
  - 매 페이지 로드마다 user doc fetch 금지 (실시간 구독 1회로)
  - displayName이 비어 있으면 다음 단계 진행 금지
  - 익명 사용자 doc에 createdGroupCount > 0 허용 금지

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: T14-T16 (그룹 생성 시 user doc 필요), T22 (오늘 화면 user 컨텍스트)
  - **Blocked By**: T2, T3, T9

  **References**:

  **Pattern References**:
  - `lib/firebase/client.ts` (T2)
  - `types/db.ts` (T3) — UserDoc 인터페이스
  - `hooks/useAuth.ts` (T9) — 기본 구조

  **External References**:
  - Firestore `setDoc` with merge: https://firebase.google.com/docs/firestore/manage-data/add-data#set_a_document
  - `onSnapshot` 구독: https://firebase.google.com/docs/firestore/query-data/listen

  **WHY**:
  - upsert 멱등성: 같은 user 여러 로그인 디바이스에서 race 없이 동작
  - merge: false 사용 시 displayName 덮어쓰기, true 사용 시 안전한 부분 갱신 — 신규 가입은 false, 그 외 true

  **Acceptance Criteria**:
  - [ ] `users/{uid}` 문서 sign-in 후 0-2초 내 존재
  - [ ] displayName 변경 → Firestore 반영
  - [ ] 익명 사용자 문서에 `isAnonymous: true`
  - [ ] 로그아웃 후 user 컨텍스트 null

  **QA Scenarios**:

  ```
  Scenario: 로그인 후 user doc 생성 (happy path)
    Tool: Bash (Firebase Admin SDK script with emulator)
    Preconditions: Auth Emulator + Firestore Emulator 실행 중, T10 완료
    Steps:
      1. (가상으로 Google 로그인 후) await waitFor 2초
      2. Admin SDK로 `users/{uid}` 문서 조회
      3. expect: displayName, email, locale='ko', createdGroupCount=0, createdAt 모두 존재
    Expected Result: 모든 필드 검증 성공
    Evidence: .omo/evidence/task-10-user-doc-created.json

  Scenario: 익명 사용자 플래그 (negative for missing flag)
    Tool: Bash
    Preconditions: T10 완료
    Steps:
      1. 익명 로그인 트리거
      2. Admin SDK로 user doc 조회
      3. expect: doc.isAnonymous === true
    Expected Result: isAnonymous 플래그 정확히 true
    Evidence: .omo/evidence/task-10-anonymous-flag.json
  ```

  **Commit**: YES
  - Message: `feat(auth): add user profile Firestore sync with anonymous flag`
  - Files: `lib/auth/syncUserDoc.ts`, `hooks/useAuth.ts`, `app/[locale]/layout.tsx`, `components/AuthProvider.tsx`
  - Pre-commit: `npx tsc --noEmit`

- [x] 11. 언어 스위처 UI + locale 지속

  **What to do**:
  - `components/LanguageSwitcher.tsx` (client): 4개 언어 드롭다운, 현재 locale 표시
  - 선택 시 `useRouter().push(`/${newLocale}${pathname}`)` (next-intl 헬퍼 사용)
  - 로그인된 사용자: user doc의 locale 필드 업데이트
  - 비로그인 사용자: cookie로 저장 (`NEXT_LOCALE`)
  - 헤더에 마운트, 모바일 친화적 (드롭다운 또는 모달)

  **Must NOT do**:
  - 페이지 새로고침 사용 금지 (`window.location.reload`)
  - 4개 언어 외 다른 언어 옵션 표시 금지
  - locale 변경 시 사용자 인증 상태 잃지 않게 보장

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: `frontend-ui-ux`

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: 없음 (UI 컴포넌트로 독립)
  - **Blocked By**: T5, T7, T10

  **References**:

  **Pattern References**:
  - `components/ui/*` (T7) — Button, Card 재사용
  - `hooks/useAuth.ts` (T10) — user doc 업데이트

  **External References**:
  - next-intl `useRouter`: https://next-intl.dev/docs/routing/navigation
  - Cookie 처리: `document.cookie` (서버에서는 read만)

  **WHY**:
  - locale 변경은 단순한 URL 변경 + 메시지 재로드 — 페이지 전체 reload 불필요
  - 로그인 사용자는 DB에 저장하여 모든 디바이스에서 동기화

  **Acceptance Criteria**:
  - [ ] 4개 언어 옵션 모두 표시
  - [ ] 클릭 → URL prefix 변경 (`/ko` → `/en`)
  - [ ] 로그인 사용자의 `users/{uid}.locale` 갱신
  - [ ] 비로그인 사용자의 cookie 저장

  **QA Scenarios**:

  ```
  Scenario: 언어 전환 (happy path)
    Tool: Playwright
    Preconditions: T11 완료
    Steps:
      1. page.goto('http://localhost:3000/ko')
      2. await page.locator('[data-testid="lang-switcher"]').click()
      3. await page.locator('[data-testid="lang-option-en"]').click()
      4. await page.waitForURL(/\/en/)
      5. expect(page.locator('html').getAttribute('lang')).toBe('en')
      6. screenshot: .omo/evidence/task-11-lang-switch.png
    Expected Result: URL과 lang 모두 en으로 전환
    Evidence: .omo/evidence/task-11-lang-switch.png

  Scenario: 로그인 사용자 locale 지속 (negative for non-persistence)
    Tool: Bash + Playwright
    Preconditions: T11, T10 완료, 로그인 상태
    Steps:
      1. (로그인 후) 한국어 → 일본어 변경
      2. Firestore Admin으로 user doc 조회
      3. expect: doc.locale === 'ja'
      4. 로그아웃 → 재로그인
      5. 자동으로 일본어 화면 표시 확인
    Expected Result: locale 'ja' 영구 지속
    Evidence: .omo/evidence/task-11-locale-persist.json
  ```

  **Commit**: YES
  - Message: `feat(i18n): add language switcher with locale persistence`
  - Files: `components/LanguageSwitcher.tsx`, `app/[locale]/layout.tsx` (헤더 마운트)
  - Pre-commit: `npx tsc --noEmit`

- [x] 12. Cloud Functions 프로젝트 설정

  **What to do**:
  - `functions/` 디렉토리 생성: `package.json`, `tsconfig.json`, `src/index.ts`
  - `functions/package.json`: `firebase-functions@^5`, `firebase-admin@^12`, `openai@^4`
  - `firebase.json` 업데이트: functions 빌드 설정, emulator 포트
  - `.firebaserc` 생성 (project ID placeholder)
  - `functions/src/index.ts`: 빈 export {} (실제 함수는 T20, T21, T26 추가)
  - 로컬 개발용 Secret Manager 우회: `.env` (functions/) — gitignore
  - Firestore Emulator + Auth Emulator + Functions Emulator + Storage Emulator 모두 활성화

  **Must NOT do**:
  - functions/ 디렉토리에서 Firebase Client SDK 사용 금지
  - root `node_modules`와 `functions/node_modules` 충돌 방지 (별도 package.json)
  - `OPENAI_API_KEY` 평문 `firebase.json` 또는 git에 노출 금지

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: T20 (스케줄러), T21 (OpenAI), T26 (vote trigger)
  - **Blocked By**: T2 (firebase.json 기본)

  **References**:

  **Pattern References**:
  - `firebase.json` (T2) — 확장

  **External References**:
  - Cloud Functions v2 setup: https://firebase.google.com/docs/functions/get-started
  - Functions + Secret Manager: https://firebase.google.com/docs/functions/config-env

  **WHY**:
  - Cloud Functions v2는 별도 `functions/` 디렉토리 + 별도 빌드
  - Secret Manager는 프로덕션, 로컬은 .env 파일 패턴

  **Acceptance Criteria**:
  - [ ] `functions/` 디렉토리 존재
  - [ ] `cd functions && npm install` 성공
  - [ ] `cd functions && npx tsc --noEmit` 성공
  - [ ] `firebase emulators:start` 시 functions/firestore/auth/storage 모두 시작
  - [ ] `OPENAI_API_KEY` git에 없음 (`git log --all -p | grep -i 'OPENAI_API_KEY=sk-'` 결과 없음)

  **QA Scenarios**:

  ```
  Scenario: 에뮬레이터 부팅 (happy path)
    Tool: Bash + interactive_bash (tmux)
    Preconditions: T12 완료
    Steps:
      1. tmux: `firebase emulators:start`
      2. 로그에 "All emulators ready!" 30초 내 출력 확인
      3. curl http://localhost:4000 → Emulator UI 응답
      4. 종료: Ctrl+C
    Expected Result: 모든 에뮬레이터 정상 시작
    Evidence: .omo/evidence/task-12-emulators-ready.txt

  Scenario: Secret 누출 방지 (negative)
    Tool: Bash
    Preconditions: T12 완료
    Steps:
      1. grep -rn "sk-" functions/ firebase.json .env.local.example
      2. cat .gitignore | grep -E "functions/\.env|functions/lib"
    Expected Result: sk- 패턴 0건, .gitignore에 functions/.env 포함
    Evidence: .omo/evidence/task-12-no-secrets.txt
  ```

  **Commit**: YES
  - Message: `setup(functions): scaffold Cloud Functions project with emulator config`
  - Files: `functions/package.json`, `functions/tsconfig.json`, `functions/src/index.ts`, `firebase.json`, `.firebaserc`, `.gitignore`
  - Pre-commit: `cd functions && npx tsc --noEmit`

- [x] 13. 이미지 압축 + EXIF strip 유틸리티

  **What to do**:
  - `lib/image/compress.ts`: `compressImage(file: File): Promise<Blob>`
    - `browser-image-compression` 사용: maxSizeMB=2, maxWidthOrHeight=1920, useWebWorker=true
  - `lib/image/stripExif.ts`: `stripExif(blob: Blob): Promise<Blob>`
    - Canvas 재인코딩 패턴: image → canvas → toBlob (EXIF 자동 제거)
  - `lib/image/process.ts`: `processForUpload(file: File): Promise<Blob>` — 압축 + EXIF strip 통합
  - 5MB 초과 파일 거부 (압축 전 사전 검증)
  - HEIC/HEIF 입력 시 JPEG 변환 시도 (iOS Safari 대응)

  **Must NOT do**:
  - EXIF 정보 유지 옵션 제공 금지
  - 5MB 초과 파일 무시하고 업로드 시도 금지
  - 압축 실패 시 원본 업로드 fallback 금지 (반드시 압축/strip 성공해야 업로드)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high` — 브라우저 이미지 처리, EXIF, 모바일 호환성
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 2
  - **Blocks**: T19 (사진 업로드)
  - **Blocked By**: T1 (browser-image-compression 설치)

  **References**:

  **External References**:
  - browser-image-compression: https://github.com/Donaldcwl/browser-image-compression
  - Canvas EXIF strip 패턴: image → canvas.drawImage → canvas.toBlob (메타데이터 보존 안 됨)
  - HEIC 브라우저 지원: 거의 없음, Safari iOS만 → 변환 또는 거부 안내

  **WHY**:
  - browser-image-compression이 자체 EXIF 제거를 제공하지만, 명시적 canvas 재인코딩으로 확실성 강화
  - Canvas는 EXIF/IPTC/XMP 모두 제거하는 것이 표준 동작

  **Acceptance Criteria**:
  - [ ] `processForUpload(testImage)` 호출 시 결과 크기 ≤ 2MB
  - [ ] EXIF GPS 정보 제거 검증 (테스트 이미지 사용)
  - [ ] 5MB 초과 파일 → throw `FileTooLargeError`

  **QA Scenarios**:

  ```
  Scenario: 압축 + EXIF 제거 (happy path)
    Tool: Bash (node + jsdom)
    Preconditions: T13 완료, `.omo/test-fixtures/photo-with-gps.jpg` 준비 (EXIF GPS 포함 테스트 이미지)
    Steps:
      1. node -e "(async () => { const fs = require('fs'); const { processForUpload } = require('./lib/image/process'); const buf = fs.readFileSync('.omo/test-fixtures/photo-with-gps.jpg'); const file = new File([buf], 'test.jpg', { type: 'image/jpeg' }); const result = await processForUpload(file); fs.writeFileSync('.omo/evidence/task-13-processed.jpg', Buffer.from(await result.arrayBuffer())); console.log('size:', result.size); })()"
      2. exiftool .omo/evidence/task-13-processed.jpg 또는 npm 모듈로 EXIF 확인
      3. expect: GPS 필드 없음, 크기 ≤ 2MB
    Expected Result: EXIF 제거 + 압축 성공
    Evidence: .omo/evidence/task-13-processed.jpg + EXIF dump

  Scenario: 5MB 초과 파일 거부 (negative)
    Tool: Bash (node)
    Preconditions: T13 완료, 6MB 더미 이미지 준비
    Steps:
      1. node -e "(async () => { const { processForUpload } = require('./lib/image/process'); try { await processForUpload(largeFile); console.log('FAIL: should throw'); } catch (e) { console.log(e.message.includes('too large') ? 'PASS' : 'FAIL'); } })()"
    Expected Result: "PASS" (예외 throw)
    Evidence: .omo/evidence/task-13-too-large-rejected.txt
  ```

  **Commit**: YES
  - Message: `feat(image): add compression and EXIF strip utilities`
  - Files: `lib/image/*.ts`
  - Pre-commit: `npx tsc --noEmit`

- [x] 14. 그룹 생성 흐름 (트랜잭션)

  **What to do**:
  - `app/[locale]/(app)/groups/new/page.tsx`: 그룹 생성 폼 (name, timezone)
  - `lib/groups/createGroup.ts`: Firestore 트랜잭션으로 그룹 생성
    - 검증: 사용자의 `createdGroupCount < 5`
    - 생성: `groups/{newId}` doc, `memberUids: [creatorUid]`, `memberCount: 1`, `adminUid`, `inviteCode` (6자 영숫자 무작위, 고유)
    - 동일 트랜잭션에서 user doc `createdGroupCount` 증가
    - 익명 사용자는 즉시 거부
  - 초대코드 생성: nanoid 같은 라이브러리 또는 자체 (충돌 시 재시도)
  - timezone 선택 UI: 사용자 디바이스 timezone 기본값, 변경 가능 (IANA list)

  **Must NOT do**:
  - `createdGroupCount` 갱신을 별도 read-write로 처리 금지 (트랜잭션 필수)
  - 익명 사용자에게 그룹 생성 허용 금지
  - 6명 이상 생성 시도 허용 금지 (5개 제한)

  **Recommended Agent Profile**:
  - **Category**: `deep` — 트랜잭션 + 동시성 + 한도 검증
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3 (T15-T19와 동시)
  - **Blocks**: T15 (invite code 활용), T16 (settings page), T17 (group list), T20 (theme generation)
  - **Blocked By**: T2, T3, T4, T7, T10

  **References**:

  **Pattern References**:
  - `types/db.ts:GroupDoc` (T3)
  - `schemas/group.ts:groupCreateSchema` (T4)
  - `hooks/useAuth.ts` (T10)

  **External References**:
  - Firestore 트랜잭션: https://firebase.google.com/docs/firestore/manage-data/transactions
  - nanoid: https://github.com/ai/nanoid (URL-safe random ID)

  **WHY**:
  - 5개 한도 위반 race condition: 동시 4개 생성 → 둘 다 통과 → 6개됨. 트랜잭션 필수.
  - 초대 코드 충돌 확률: 6자 영숫자 = 56B, MVP에서 충돌 거의 없음. 재시도 1회로 충분.

  **Acceptance Criteria**:
  - [ ] 그룹 생성 성공 → `groups/{id}` 존재, `memberUids`, `memberCount: 1`, `inviteCode` 6자
  - [ ] 동일 user의 6번째 그룹 생성 시도 → 거부
  - [ ] 익명 사용자 시도 → 거부 (UI에서 차단 + 서버 검증)
  - [ ] 초대 코드 unique index 또는 충돌 시 재시도 동작

  **QA Scenarios**:

  ```
  Scenario: 그룹 생성 성공 (happy path)
    Tool: Playwright + Emulator
    Preconditions: 로그인 상태, createdGroupCount = 0
    Steps:
      1. page.goto('/ko/groups/new')
      2. page.fill('[data-testid="group-name"]', '우리 모임')
      3. page.selectOption('[data-testid="timezone"]', 'Asia/Seoul')
      4. page.click('[data-testid="create-group"]')
      5. expect: URL이 `/ko/groups/{id}`로 변경
      6. Admin SDK: groups/{id} 존재, user doc createdGroupCount === 1
      7. screenshot: .omo/evidence/task-14-group-created.png
    Expected Result: 그룹 생성 + 카운터 증가 트랜잭션 성공
    Evidence: .omo/evidence/task-14-group-created.png + Firestore dump

  Scenario: 5개 한도 초과 거부 (negative)
    Tool: Bash + Playwright
    Preconditions: user의 createdGroupCount = 5
    Steps:
      1. page.goto('/ko/groups/new')
      2. 폼 작성 후 제출
      3. expect: 에러 토스트/메시지 "최대 5개 그룹 생성 가능"
      4. Admin SDK: 새 그룹 미생성 확인
    Expected Result: 거부 + 카운터 변경 없음
    Evidence: .omo/evidence/task-14-limit-exceeded.png
  ```

  **Commit**: YES
  - Message: `feat(groups): add group creation with transaction and 5-group limit`
  - Files: `app/[locale]/(app)/groups/new/*`, `lib/groups/createGroup.ts`
  - Pre-commit: `npx tsc --noEmit`

- [x] 15. 그룹 가입 (초대코드 + 링크, capacity 트랜잭션)

  **What to do**:
  - `app/[locale]/(app)/groups/join/page.tsx`: 초대코드 입력 폼
  - `app/[locale]/(app)/join/[code]/page.tsx`: 초대 링크 진입점 (auto-fill + 확인)
  - `lib/groups/joinGroup.ts`: 트랜잭션 가입
    - 검증: `inviteCode`로 그룹 찾기 → memberCount < 10 → user not already member
    - 추가: `memberUids` 배열에 push, `memberCount` increment
    - 동일 트랜잭션
  - 비로그인 사용자가 링크 클릭 → 로그인 페이지 → 가입 페이지로 복귀
  - 익명 사용자 시도 시 안내 모달

  **Must NOT do**:
  - 11명 이상 그룹 허용 금지 (트랜잭션 capacity check)
  - 이미 멤버인데 중복 추가 금지
  - 익명 사용자 가입 허용 금지

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: T16 (멤버 관리), T17 (목록)
  - **Blocked By**: T14 (그룹 모델), T9, T10

  **References**:

  **Pattern References**:
  - `lib/groups/createGroup.ts` (T14) — 트랜잭션 패턴 재사용
  - `schemas/group.ts:groupJoinSchema` (T4)

  **External References**:
  - Firestore arrayUnion: https://firebase.google.com/docs/firestore/manage-data/add-data#update_elements_in_an_array

  **WHY**:
  - 동시 가입 9→11 위반 막기 위해 트랜잭션 필수
  - 링크 진입 시 로그인 후 복귀: `?next=` 쿼리 또는 cookie로 처리

  **Acceptance Criteria**:
  - [ ] 정상 가입 → `memberUids` 포함, `memberCount` +1
  - [ ] 10명 그룹에 11번째 시도 → 거부
  - [ ] 이미 멤버 → "이미 가입됨" 안내
  - [ ] 비로그인 링크 클릭 → 로그인 후 자동 가입 프롬프트

  **QA Scenarios**:

  ```
  Scenario: 초대코드 가입 (happy path)
    Tool: Playwright + Emulator
    Preconditions: 로그인 상태, 다른 사용자의 그룹 (memberCount=1) 존재
    Steps:
      1. page.goto('/ko/groups/join')
      2. page.fill('[data-testid="invite-code"]', '{알려진 6자 코드}')
      3. page.click('[data-testid="join"]')
      4. expect: URL이 `/ko/groups/{id}`로
      5. Admin SDK: memberCount === 2, memberUids 포함
      6. screenshot: .omo/evidence/task-15-join-by-code.png
    Expected Result: 가입 성공
    Evidence: .omo/evidence/task-15-join-by-code.png

  Scenario: 10명 한도 초과 (negative)
    Tool: Playwright
    Preconditions: 그룹이 memberCount=10 상태
    Steps:
      1. 11번째 사용자로 로그인
      2. 초대 링크 진입 또는 코드 입력
      3. expect: 에러 "그룹이 가득 찼습니다 (최대 10명)"
      4. Admin SDK: memberCount === 10 (변화 없음)
    Expected Result: 거부, 카운터 불변
    Evidence: .omo/evidence/task-15-full-group.png
  ```

  **Commit**: YES
  - Message: `feat(groups): add invite code/link join with capacity transaction`
  - Files: `app/[locale]/(app)/groups/join/*`, `app/[locale]/(app)/join/[code]/*`, `lib/groups/joinGroup.ts`
  - Pre-commit: `npx tsc --noEmit`

- [x] 16. 그룹 설정 페이지 (theme toggle, kick, transfer, leave + last-admin block)

  **What to do**:
  - `app/[locale]/(app)/groups/[id]/settings/page.tsx`: 관리자 전용 페이지
  - 기능 (관리자만):
    - 그룹 이름 변경
    - 타임존 변경 (기존 days/{date}에는 영향 없음 — 미래만)
    - 멤버 강퇴 (`lib/groups/kickMember.ts`: 트랜잭션, memberUids에서 제거 + memberCount -1)
    - 관리자 양도 (`lib/groups/transferAdmin.ts`: adminUid 변경, 자신은 일반 멤버)
  - 기능 (모든 멤버):
    - 자진 탈퇴 (`lib/groups/leaveGroup.ts`: 본인 = 유일한 관리자면 차단 → "양도 후 탈퇴")
  - 멤버 목록 표시 (displayName + isAdmin 배지)
  - **그룹 삭제는 MVP 제외** (인터뷰에서 미확정 — 추후 별도 플랜)

  **Must NOT do**:
  - 관리자가 아닌 사용자가 강퇴/양도 시도 시 허용 금지
  - 마지막 관리자 탈퇴 허용 금지 → UI 비활성화 + 서버 거부
  - **그룹 삭제 기능 구현 금지 (MVP에 없음)**
  - 댓글/좋아요 관련 설정 추가 금지

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: T18 (rules 일부 검증)
  - **Blocked By**: T14, T15

  **References**:

  **Pattern References**:
  - `lib/groups/createGroup.ts` (T14) — 트랜잭션 패턴
  - `lib/groups/joinGroup.ts` (T15)

  **WHY**:
  - 마지막 관리자 탈퇴 차단은 그룹 orphan 방지

  **Acceptance Criteria**:
  - [ ] 관리자만 설정 페이지 접근 가능 (비관리자 → 403/redirect)
  - [ ] 강퇴 → 대상 user의 memberUids 제거, memberCount -1
  - [ ] 양도 → adminUid 변경, 양도자는 일반 멤버
  - [ ] 자진 탈퇴: 일반 멤버는 가능, 유일 관리자는 차단
  - [ ] 그룹 삭제 UI/API 부재 (`grep -r "deleteGroup" lib/ app/` 결과 0건)

  **QA Scenarios**:

  ```
  Scenario: 관리자 양도 (happy path)
    Tool: Playwright
    Preconditions: 2명 그룹, 자신이 관리자
    Steps:
      1. /ko/groups/{id}/settings 이동
      2. 다른 멤버 옆 "관리자 양도" 클릭
      3. 확인 모달 → 승인
      4. expect: 자신은 일반 멤버 표시, 상대가 관리자 배지
      5. Admin SDK: adminUid === 상대 uid
      6. screenshot: .omo/evidence/task-16-transfer-admin.png
    Expected Result: 관리자 변경 성공
    Evidence: .omo/evidence/task-16-transfer-admin.png

  Scenario: 마지막 관리자 탈퇴 차단 (negative)
    Tool: Playwright
    Preconditions: 자신이 유일 관리자
    Steps:
      1. 설정에서 "그룹 탈퇴" 클릭
      2. expect: 에러 "관리자 양도 후 탈퇴 가능" 또는 버튼 비활성화
      3. Admin SDK: memberUids에 자신 여전히 존재
    Expected Result: 탈퇴 차단
    Evidence: .omo/evidence/task-16-last-admin-block.png
  ```

  **Commit**: YES
  - Message: `feat(groups): add settings page with admin transfer, kick, and last-admin block`
  - Files: `app/[locale]/(app)/groups/[id]/settings/*`, `lib/groups/{kickMember,transferAdmin,leaveGroup}.ts`
  - Pre-commit: `npx tsc --noEmit`

- [x] 17. 그룹 목록 + 네비게이션

  **What to do**:
  - `app/[locale]/(app)/groups/page.tsx`: 사용자의 모든 그룹 카드 그리드
    - Firestore query: `where("memberUids", "array-contains", currentUid)`
    - 각 카드: 그룹 이름, 멤버 수, 오늘의 활동 요약 (예: "오늘 N/M 명 업로드")
    - "새 그룹 만들기" + "코드로 가입" CTA
  - `app/[locale]/(app)/layout.tsx`: 인증된 사용자용 레이아웃 (헤더 + 언어 스위처 + 로그아웃)
  - 비로그인 시 `/login`으로 redirect

  **Must NOT do**:
  - 전체 그룹 fetch 금지 (자신이 멤버인 것만)
  - 자신의 멤버십 정보로 무효 query 금지

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: `frontend-ui-ux`

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: 없음 (UI)
  - **Blocked By**: T7, T10, T14, T15

  **References**:

  **Pattern References**:
  - `components/ui/Card.tsx` (T7)

  **External References**:
  - Firestore `array-contains` query: https://firebase.google.com/docs/firestore/query-data/queries#array_membership

  **WHY**:
  - `array-contains` query에는 Firestore 인덱스 자동 생성됨
  - 그룹 카드의 "오늘의 활동"은 daily doc 1회 fetch로 표시 — 카드별로 listener 분리 권장

  **Acceptance Criteria**:
  - [ ] 자신이 멤버인 그룹만 표시
  - [ ] 카드 클릭 → `/ko/groups/{id}` (오늘 화면)
  - [ ] 빈 상태 (그룹 0개) → "새 그룹 만들기" 안내

  **QA Scenarios**:

  ```
  Scenario: 멤버십 필터 (happy path)
    Tool: Playwright
    Preconditions: 사용자가 2개 그룹 멤버, 본인이 멤버가 아닌 다른 그룹 5개도 존재
    Steps:
      1. page.goto('/ko/groups')
      2. expect: 카드가 정확히 2개
      3. 각 카드의 그룹 이름이 본인의 그룹과 일치
      4. screenshot: .omo/evidence/task-17-group-list.png
    Expected Result: 본인 그룹만 표시
    Evidence: .omo/evidence/task-17-group-list.png

  Scenario: 빈 상태 (negative for missing CTA)
    Tool: Playwright
    Preconditions: 그룹 0개 사용자
    Steps:
      1. page.goto('/ko/groups')
      2. expect: 빈 상태 메시지 + "새 그룹 만들기" CTA 보임
    Expected Result: CTA 노출
    Evidence: .omo/evidence/task-17-empty-state.png
  ```

  **Commit**: YES
  - Message: `feat(groups): add group list and authenticated layout`
  - Files: `app/[locale]/(app)/groups/page.tsx`, `app/[locale]/(app)/layout.tsx`
  - Pre-commit: `npx tsc --noEmit`

- [x] 18. Firestore 보안 규칙: users/, groups/

  **What to do**:
  - `firestore.rules` 작성 (users/, groups/ 두 컬렉션)
  - 규칙:
    - `users/{uid}` read: 본인만. write: 본인만, displayName/locale만 갱신 (createdGroupCount는 server만 트랜잭션으로)
    - `groups/{groupId}` read: memberUids에 포함된 user만
    - `groups/{groupId}` create: 인증된 비익명 user, 본인이 adminUid, memberUids=[본인], memberCount=1
    - `groups/{groupId}` update: 관리자만, 또는 memberUids/memberCount는 Cloud Function admin SDK만 (request.auth == null → resource.data 외부 변경 차단)
    - `groups/{groupId}` delete: 관리자만 (실제 삭제는 Cloud Function)
  - Storage rules도 `storage.rules` 기본값에 user 인증만 추가

  **Must NOT do**:
  - `allow read, write: if true` 같은 와일드카드 금지
  - 비익명 검증 누락 금지 (`!isAnonymous` 체크)
  - 클라이언트에서 memberCount 직접 변경 허용 금지

  **Recommended Agent Profile**:
  - **Category**: `deep` — 보안 규칙은 정확성 중요
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: T32 (보안 규칙 테스트)
  - **Blocked By**: T2, T3, T14-T16

  **References**:

  **Pattern References**:
  - `types/db.ts:UserDoc, GroupDoc` (T3) — 필드 검증 기준

  **External References**:
  - Firestore Security Rules: https://firebase.google.com/docs/firestore/security/get-started
  - Rules + Auth: https://firebase.google.com/docs/firestore/security/rules-conditions

  **WHY**:
  - `get()` 호출 최소화: groups 멤버 체크는 group doc 자체에 array로 저장하므로 추가 get() 불필요
  - 익명 사용자 차단은 `request.auth.token.firebase.sign_in_provider != 'anonymous'` 패턴

  **Acceptance Criteria**:
  - [ ] `firestore.rules` 파일 존재, deny-all 기본 + 명시적 allow만
  - [ ] 본인 user doc만 read/write 가능
  - [ ] 비멤버는 group doc read 불가
  - [ ] 익명 사용자는 그룹 생성/가입 불가
  - [ ] 멤버 외부에서 memberCount 직접 변경 불가

  **QA Scenarios**:

  ```
  Scenario: 정상 권한 검증 (happy path)
    Tool: Bash + @firebase/rules-unit-testing
    Preconditions: T18 완료, Firestore Emulator
    Steps:
      1. testEnv.authenticatedContext('user1').firestore().doc('users/user1').get() → allow
      2. testEnv.authenticatedContext('user1').firestore().doc('users/user2').get() → deny
      3. testEnv.authenticatedContext('user1').firestore().doc('groups/grp1').get() → user1이 멤버면 allow
    Expected Result: 모든 케이스 정확
    Evidence: .omo/evidence/task-18-rules-positive.txt

  Scenario: 익명 사용자 차단 (negative)
    Tool: Bash + rules-unit-testing
    Preconditions: T18 완료
    Steps:
      1. testEnv.authenticatedContext('anon1', { firebase: { sign_in_provider: 'anonymous' } }).firestore().collection('groups').add({...}) → deny
    Expected Result: 익명 그룹 생성 거부
    Evidence: .omo/evidence/task-18-rules-anonymous-block.txt
  ```

  **Commit**: YES
  - Message: `feat(rules): add Firestore security rules for users and groups`
  - Files: `firestore.rules`, `storage.rules`
  - Pre-commit: `firebase emulators:exec --only firestore "echo rules-loaded"`

- [x] 19. 사진 업로드 컴포넌트 (resumable + EXIF + 압축 통합)

  **What to do**:
  - `components/PhotoUpload.tsx`: 파일 선택 + 미리보기 + 진행률 + 재시도
  - 흐름:
    1. 파일 선택 (capture 속성으로 모바일 카메라 직접 호출)
    2. T13의 `processForUpload(file)` 호출 (압축 + EXIF strip)
    3. `uploadBytesResumable(storageRef, blob)` 호출
    4. 진행률 표시 (0-100%), 일시정지/재시도 UI
    5. 완료 시 `photos/{userId}` 문서 생성 (storageURL, uploadedAt, replaceCount: 0)
  - 5MB 초과 사전 거부 + 안내
  - 네트워크 중단 시 재시도 버튼 (resumable이 자동 재시도)
  - 캡션 입력 필드 (최대 200자, T4 스키마)

  **Must NOT do**:
  - `uploadBytes` 사용 금지 (resumable만)
  - 압축/EXIF strip 우회 금지
  - 진행률 UI 없이 무한 로딩만 표시 금지

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high` — 파일 처리 + 비동기 진행률 + 재시도
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 3
  - **Blocks**: T23 (사진 라이프사이클), T31 (Playwright 업로드 E2E)
  - **Blocked By**: T13 (이미지 처리), T7 (UI), T10 (인증)

  **References**:

  **Pattern References**:
  - `lib/image/process.ts` (T13)
  - `types/db.ts:PhotoDoc` (T3)

  **External References**:
  - `uploadBytesResumable`: https://firebase.google.com/docs/storage/web/upload-files#upload_files
  - File input capture: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/file#capture

  **WHY**:
  - 모바일 네트워크 불안정 → resumable이 표준
  - capture 속성으로 갤러리/카메라 즉시 선택 (UX)

  **Acceptance Criteria**:
  - [ ] 컴포넌트 마운트 → 파일 선택 가능
  - [ ] 업로드 진행률 0→100% 표시
  - [ ] 완료 후 photos/{userId} 문서 존재
  - [ ] 5MB 초과 시 에러 토스트

  **QA Scenarios**:

  ```
  Scenario: 사진 업로드 전체 흐름 (happy path)
    Tool: Playwright + Storage Emulator
    Preconditions: T19 완료, 그룹 멤버 로그인 상태, 그룹 페이지
    Steps:
      1. page.locator('[data-testid="photo-input"]').setInputFiles('.omo/test-fixtures/sample-3mb.jpg')
      2. page.waitForSelector('[data-testid="upload-progress"]', { timeout: 5000 })
      3. await page.locator('[data-testid="upload-progress"]').textContent() → "100%" 30초 내
      4. Admin SDK: photos/{uid} doc 존재
      5. screenshot: .omo/evidence/task-19-upload-success.png
    Expected Result: 업로드 완료, 문서 생성
    Evidence: .omo/evidence/task-19-upload-success.png

  Scenario: 네트워크 중단 → 재시도 (negative)
    Tool: Playwright (route abort)
    Preconditions: T19 완료
    Steps:
      1. page.route('**/storage.googleapis.com/**', route => route.abort()) (또는 emulator port)
      2. 파일 업로드 시도
      3. expect: 에러 + "재시도" 버튼
      4. page.unroute(...)
      5. 재시도 클릭 → 업로드 성공
    Expected Result: 재시도 가능, 중복 업로드 없음
    Evidence: .omo/evidence/task-19-retry-after-failure.png
  ```

  **Commit**: YES
  - Message: `feat(upload): add photo upload component with resumable, EXIF strip, and compression`
  - Files: `components/PhotoUpload.tsx`, `lib/photos/uploadPhoto.ts`
  - Pre-commit: `npx tsc --noEmit`

- [x] 20. Cloud Function: 스케줄 UTC cron + 그룹별 타임존 fan-out

  **What to do**:
  - `functions/src/scheduler.ts`:
    - `onSchedule({ schedule: "every 30 minutes", region: "asia-northeast3" }, ...)` (또는 every 1 hour)
    - 매 실행 시: 현재 UTC 시각 → 각 그룹의 timezone에서 자정인지 확인 → 자정 그룹만 처리
    - `date-fns-tz`의 `formatInTimeZone(now, group.timezone, 'HH:mm') === '00:00'` (윈도우 ±15분)
    - 자정 도달 그룹: `days/{newDate}` 문서 생성 (mode = 그룹의 기본값 또는 전날 모드 유지, uploadDeadline = 당일 23:59, voteDeadline = 익일 23:59)
    - 주제 모드인 경우 T21의 OpenAI 호출 → 실패 시 폴백 풀
  - 멱등성: 이미 존재하는 `days/{date}` 있으면 skip
  - 에러 로깅 (Cloud Logging) + 그룹별 isolation (한 그룹 실패가 다른 그룹 막지 않도록)

  **Must NOT do**:
  - UTC cron 단일 실행 시간으로 모든 타임존 처리 시도 금지
  - 같은 날짜 중복 생성 금지
  - Promise.all 단독 사용 금지 → `Promise.allSettled`로 에러 격리

  **Recommended Agent Profile**:
  - **Category**: `ultrabrain` — 타임존 + DST + 스케줄 + 멱등성 + fan-out 동시 고려
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4
  - **Blocks**: T22 (오늘 화면이 days/{date} doc 의존)
  - **Blocked By**: T12 (Functions 설정), T14 (그룹 모델)

  **References**:

  **Pattern References**:
  - `types/db.ts:GroupDoc, DayDoc` (T3)

  **External References**:
  - Cloud Functions v2 onSchedule: https://firebase.google.com/docs/functions/schedule-functions
  - date-fns-tz formatInTimeZone: https://github.com/marnusw/date-fns-tz
  - DST 안전성: IANA tz를 항상 변환에 사용

  **WHY**:
  - 30분 단위 스케줄: 15분 윈도우로 자정 감지 → 15분 늦어도 작동
  - `Promise.allSettled`: 한 그룹의 OpenAI 실패가 다른 그룹 막지 않음

  **Acceptance Criteria**:
  - [ ] Cloud Function 배포 성공 (`firebase deploy --only functions` emulator)
  - [ ] 임의 그룹의 timezone에서 자정 시뮬레이션 → days/{date} 생성
  - [ ] 동일 date 중복 호출 → 두 번째는 skip
  - [ ] DST 전환일에도 정확히 1회 실행 (테스트 필요)

  **QA Scenarios**:

  ```
  Scenario: 자정 트리거 (happy path)
    Tool: Bash + Functions Emulator + Firestore Emulator
    Preconditions: T20 완료, 그룹 timezone="Asia/Seoul" 존재, 모의 시간 조작
    Steps:
      1. Emulator에서 `firebase functions:shell` 또는 직접 호출
      2. 함수 invoke (혹은 모의 trigger)
      3. Admin SDK: groups/{id}/days/{today_in_seoul} 존재 확인
      4. expect: uploadDeadline === today 23:59 in Seoul, voteDeadline === tomorrow 23:59
    Expected Result: 정확한 deadlines로 day doc 생성
    Evidence: .omo/evidence/task-20-day-doc-created.json

  Scenario: 멱등성 (negative for duplicate)
    Tool: Bash
    Preconditions: 동일 date의 day doc 이미 존재
    Steps:
      1. 함수 재호출
      2. Admin SDK: day doc 불변 (createdAt timestamp 같음)
    Expected Result: skip, 변경 없음
    Evidence: .omo/evidence/task-20-idempotent.json
  ```

  **Commit**: YES
  - Message: `feat(functions): add scheduled day creation with timezone fan-out`
  - Files: `functions/src/scheduler.ts`, `functions/src/index.ts`
  - Pre-commit: `cd functions && npx tsc --noEmit`

- [x] 21. OpenAI 주제 생성 (재시도 + 폴백 풀)

  **What to do**:
  - `functions/src/openai.ts`:
    - `generateThemes(dateISO: string): Promise<Record<Locale, string>>`
    - OpenAI Chat Completion 호출 (gpt-4o-mini), structured JSON output
    - 프롬프트: "Generate a single photo diary theme for today. Return JSON with keys ko, en, ja, zh-CN. Keep it light, everyday, and culturally neutral. No politics/religion."
    - 재시도: 3회 exponential backoff (1s, 2s, 4s)
    - 실패 시 `lib/themes/fallback.getFallbackTheme(dateISO)` 반환
    - 사용한 source(`'ai'` 또는 `'fallback'`) day doc에 기록
  - OpenAI API 키: Cloud Functions Secret (`OPENAI_API_KEY`)
  - 응답 검증: 4개 키 모두 존재 + 비어있지 않음, 길이 10-100자

  **Must NOT do**:
  - 클라이언트에서 OpenAI 호출 금지
  - 재시도 없이 즉시 폴백 금지 (3회 시도)
  - JSON 파싱 실패 시 raw text 사용 금지

  **Recommended Agent Profile**:
  - **Category**: `deep` — API 통합 + 재시도 + 폴백
  - **Skills**: `context7-mcp` — OpenAI SDK 최신 API

  **Parallelization**:
  - **Can Run In Parallel**: YES (T20과 직접 통합되지만 별 모듈)
  - **Parallel Group**: Wave 4
  - **Blocks**: T20 통합 (또는 동일 wave에서 동시 작업)
  - **Blocked By**: T8 (폴백 풀), T12 (Functions)

  **References**:

  **Pattern References**:
  - `lib/themes/fallback.ts` (T8)

  **External References**:
  - OpenAI Node SDK: https://github.com/openai/openai-node
  - Structured outputs: https://platform.openai.com/docs/guides/structured-outputs

  **WHY**:
  - structured output JSON schema 강제 → 응답 안정성
  - 폴백 풀로 100% 가용성 보장

  **Acceptance Criteria**:
  - [ ] `generateThemes('2026-05-25')` 호출 → 4개 언어 키 모두 존재
  - [ ] OpenAI 실패 시뮬레이션 → 폴백 풀 사용, `source: 'fallback'`
  - [ ] 키 클라이언트 번들에 없음 (T1에서 검증, 여기 재확인)

  **QA Scenarios**:

  ```
  Scenario: OpenAI 정상 호출 (happy path, 실제 API 또는 mock)
    Tool: Bash (functions 로컬 실행)
    Preconditions: T21 완료, OPENAI_API_KEY 로컬 env에 설정
    Steps:
      1. node -e "(async () => { const { generateThemes } = require('./functions/lib/openai'); const t = await generateThemes('2026-05-25'); console.log(JSON.stringify(t)); })()"
      2. expect: { ko, en, ja, 'zh-CN' } 모두 비어있지 않은 string
    Expected Result: 4개 언어 주제 생성
    Evidence: .omo/evidence/task-21-openai-response.json

  Scenario: API 실패 → 폴백 (negative)
    Tool: Bash with invalid API key
    Preconditions: T21 완료, OPENAI_API_KEY = 'invalid'
    Steps:
      1. 위 스크립트 재실행
      2. expect: 결과 객체 + day doc에 `themeSource: 'fallback'`
    Expected Result: 폴백 풀 사용, 함수 throw 안 함
    Evidence: .omo/evidence/task-21-fallback-used.json
  ```

  **Commit**: YES
  - Message: `feat(functions): add OpenAI theme generation with retry and fallback`
  - Files: `functions/src/openai.ts`
  - Pre-commit: `cd functions && npx tsc --noEmit`

- [x] 22. 오늘 화면 (주제 + 멤버 아바타 + 활동 보드)

  **What to do**:
  - `app/[locale]/(app)/groups/[id]/page.tsx`: 그룹의 "오늘" 화면 (기본 라우트)
  - 표시 요소:
    - 상단: 오늘의 주제 (현재 locale의 텍스트) + 모드 표시 (주제/자유+투표/순수공유)
    - 마감 카운트다운 (date-fns-tz로 그룹 timezone 기준)
    - 멤버 아바타 줄 (10개 슬롯, 업로드한 사람은 색상 강조)
    - 사진 그리드 (업로드된 사진들, T25 vote 컴포넌트 포함)
    - 본인이 아직 업로드 안 했으면 PhotoUpload 컴포넌트 (T19)
    - 그룹장 전용: "오늘 모드 변경" 셀렉터 (theme / free-with-vote / free-no-vote)
  - 실시간 구독: `onSnapshot`으로 photos 서브컬렉션 watch

  **Must NOT do**:
  - 모드를 다른 날짜에 영향 미치게 금지 (이 날만)
  - 비멤버에게 사진 노출 금지 (보안 규칙 + UI 양쪽)
  - 통계/히스토리 표시 금지

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: `frontend-ui-ux`

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4
  - **Blocks**: T23 (사진 라이프사이클)이 이 화면 안에서 동작
  - **Blocked By**: T17 (그룹 navigation), T19 (PhotoUpload), T20 (day doc 존재)

  **References**:

  **Pattern References**:
  - `components/ui/*` (T7)
  - `components/PhotoUpload.tsx` (T19)
  - `types/db.ts:DayDoc, PhotoDoc` (T3)

  **External References**:
  - date-fns-tz formatInTimeZone

  **WHY**:
  - 실시간 구독: 멤버가 업로드하면 즉시 모두에게 보임 (간단한 onSnapshot)
  - 모드 셀렉터: 그룹장 전용 UI 분기

  **Acceptance Criteria**:
  - [ ] 그룹 멤버만 이 페이지 접근 가능
  - [ ] 오늘의 주제 4개 언어 중 현재 locale로 표시
  - [ ] 멤버 아바타 줄: 업로드 여부에 따라 다른 시각
  - [ ] 사진 그리드 실시간 업데이트

  **QA Scenarios**:

  ```
  Scenario: 오늘 화면 정상 렌더링 (happy path)
    Tool: Playwright + Emulator
    Preconditions: 그룹 멤버, 오늘 day doc 존재 (테마 'theme' mode)
    Steps:
      1. page.goto('/ko/groups/{id}')
      2. expect: 주제 텍스트 표시
      3. expect: 멤버 아바타 10 슬롯 (가용 멤버 수만큼)
      4. screenshot: .omo/evidence/task-22-today-view.png
    Expected Result: 모든 요소 표시
    Evidence: .omo/evidence/task-22-today-view.png

  Scenario: 비멤버 접근 차단 (negative)
    Tool: Playwright
    Preconditions: 비멤버 사용자 로그인
    Steps:
      1. page.goto('/ko/groups/{somebodyElsesGroup}')
      2. expect: 403/redirect 또는 "접근 권한 없음" 표시
    Expected Result: 접근 거부
    Evidence: .omo/evidence/task-22-access-denied.png
  ```

  **Commit**: YES
  - Message: `feat(today): add today view with theme, members, and photo grid`
  - Files: `app/[locale]/(app)/groups/[id]/page.tsx`, `components/{TodayHeader,MemberStrip,PhotoGrid,ModeSelector}.tsx`
  - Pre-commit: `npx tsc --noEmit`

- [x] 23. 사진 라이프사이클 (업로드 + 캡션 + 교체-투표초기화 + 자가삭제)

  **What to do**:
  - `lib/photos/replacePhoto.ts`: 사진 교체 트랜잭션
    - 기존 Storage 파일 삭제 → 새 업로드
    - votes 서브컬렉션 전체 삭제 (배치)
    - `yesCount: 0, noCount: 0, replaceCount: increment(1)` 재설정
  - `lib/photos/deletePhoto.ts`: 본인만, 마감 전, 사진 + votes 모두 삭제
  - 캡션 인라인 편집: 마감 전까지 가능
  - 마감 시간 이후 모든 mutation 차단 (서버 측 검증 = 보안 규칙)

  **Must NOT do**:
  - 교체 시 기존 votes 유지 금지 (반드시 초기화)
  - 본인 외 사람이 자기 사진 삭제 가능 금지
  - 마감 후 변경 허용 금지

  **Recommended Agent Profile**:
  - **Category**: `deep` — 트랜잭션 + cascade 삭제 + 마감 검증
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4
  - **Blocks**: T24 (rules 이를 enforce)
  - **Blocked By**: T19 (upload), T22 (UI)

  **References**:

  **Pattern References**:
  - `components/PhotoUpload.tsx` (T19)
  - `types/db.ts:PhotoDoc, VoteDoc` (T3)

  **External References**:
  - Firestore batch deletes: https://firebase.google.com/docs/firestore/manage-data/delete-data

  **WHY**:
  - 교체 시 투표 초기화는 공정성: "먼저 올린 사진으로 표 받고 나중에 바꿔치기" 방지
  - votes 서브컬렉션이 큰 경우 Cloud Function으로 위임 가능하나 MVP에서는 클라이언트 배치 OK (10명 최대)

  **Acceptance Criteria**:
  - [ ] 교체 후 yesCount/noCount = 0, votes 서브컬렉션 비어 있음
  - [ ] 자기 사진만 삭제 가능
  - [ ] 마감 후 mutation API 호출 → 권한 거부

  **QA Scenarios**:

  ```
  Scenario: 사진 교체 → 투표 초기화 (happy path)
    Tool: Playwright + Admin SDK 검증
    Preconditions: 사진 업로드 + 3명이 Yes 투표 완료 상태
    Steps:
      1. UI에서 "사진 교체" 클릭, 새 파일 업로드
      2. Admin SDK: photos/{uid} doc → yesCount === 0, noCount === 0, replaceCount === 1
      3. Admin SDK: votes 서브컬렉션 → 0 documents
      4. screenshot: .omo/evidence/task-23-replace-resets-votes.png
    Expected Result: 투표 모두 초기화
    Evidence: .omo/evidence/task-23-replace-resets-votes.png

  Scenario: 타인 사진 삭제 시도 (negative)
    Tool: Playwright + Bash
    Preconditions: 본인 사진 + 다른 사람 사진 모두 존재
    Steps:
      1. UI에서 타인 사진에는 삭제 버튼 없음 확인
      2. Admin SDK 직접 호출 시뮬레이션: 비소유자가 다른 사람 photos doc delete 시도
      3. expect: permission-denied
    Expected Result: 권한 거부
    Evidence: .omo/evidence/task-23-cross-user-delete-blocked.txt
  ```

  **Commit**: YES
  - Message: `feat(photos): add photo replace (votes reset) and self-delete lifecycle`
  - Files: `lib/photos/{replacePhoto,deletePhoto}.ts`, UI 통합
  - Pre-commit: `npx tsc --noEmit`

- [x] 24. Firestore 보안 규칙: days/, photos/

  **What to do**:
  - `firestore.rules` 확장:
    - `groups/{groupId}/days/{date}` read: 그룹 멤버만. write: 관리자만 (모드 변경) + Cloud Functions admin (day doc 생성)
    - `groups/{groupId}/days/{date}/photos/{userId}` read: 그룹 멤버만
    - photos create: 본인 doc만 (userId === request.auth.uid), 마감 전 (request.time < day.uploadDeadline)
    - photos update: 본인만, 마감 전 (캡션 편집, replaceCount 증가)
    - photos delete: 본인만, 마감 전
  - `storage.rules`: `/groups/{groupId}/{date}/{userId}.{ext}` 경로 패턴
    - read: 그룹 멤버 (Firestore에 cross-reference 어려움 → Storage Rules는 인증 + uid 일치만)
    - write: 본인만, 5MB 이하, content-type image/*

  **Must NOT do**:
  - 마감 후 write 허용 금지
  - 그룹 멤버 검증 누락 금지
  - Storage 경로의 userId 위조 허용 금지

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 4
  - **Blocks**: T32 (테스트)
  - **Blocked By**: T18 (rules 기본), T22, T23

  **References**:

  **Pattern References**:
  - `firestore.rules` (T18)
  - `types/db.ts` (T3)

  **External References**:
  - Firestore rules 시간 비교: `request.time < resource.data.uploadDeadline`
  - Storage rules: https://firebase.google.com/docs/storage/security/rules-conditions

  **WHY**:
  - 마감 시간 비교를 서버 측에서 enforce → 클라이언트 시계 조작 방어
  - Storage cross-group 검증은 비싸므로 Firestore에서 1차 enforce, Storage는 인증/uid만

  **Acceptance Criteria**:
  - [ ] 그룹 멤버만 photos 읽기 가능
  - [ ] 본인 외 photos 쓰기 거부
  - [ ] 마감 후 쓰기 거부
  - [ ] Storage 5MB 초과 업로드 거부

  **QA Scenarios**:

  ```
  Scenario: 정상 권한 (happy path)
    Tool: Bash + rules-unit-testing
    Preconditions: T24 완료, Emulator
    Steps:
      1. 멤버 user1: photos/user1 create with current time → allow
      2. 비멤버 user2: photos read → deny
    Expected Result: 정확
    Evidence: .omo/evidence/task-24-rules-photos.txt

  Scenario: 마감 후 쓰기 차단 (negative)
    Tool: Bash + rules-unit-testing
    Preconditions: day의 uploadDeadline가 과거
    Steps:
      1. 멤버가 photos/own create 시도 → deny
    Expected Result: 거부
    Evidence: .omo/evidence/task-24-deadline-block.txt
  ```

  **Commit**: YES
  - Message: `feat(rules): add Firestore and Storage rules for days, photos with deadline enforcement`
  - Files: `firestore.rules`, `storage.rules`
  - Pre-commit: `firebase emulators:exec --only firestore "echo rules-ok"`

- [ ] 25. 투표 컴포넌트 (Yes/No + 변경 + 자기투표 차단)

  **What to do**:
  - `components/VoteButtons.tsx`: 각 사진 카드 하단에 Yes/No 두 버튼
    - 본인 사진 → 버튼 비활성화 + "자기 사진은 투표 불가" 툴팁
    - 본인이 오늘 미업로드 → 버튼 비활성화 + "사진 업로드 후 투표 가능"
    - 마감 후 → 결과 라벨로 대체 (T27)
  - `lib/votes/castVote.ts`:
    - `votes/{voterId}` doc set (or update existing): { value, votedAt }
    - 즉시 UI 반영 (낙관적 업데이트)
  - `lib/votes/changeVote.ts`: 동일 voter가 다른 값으로 변경 (server에서 카운터 증감)
  - 실시간 반영: `onSnapshot`으로 본인 표 상태 watch

  **Must NOT do**:
  - 자기 사진에 투표 허용 금지 (UI + 서버 모두)
  - 미업로드 멤버 투표 허용 금지
  - 마감 후 투표 허용 금지

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 5
  - **Blocks**: T26 (카운터 트리거), T27 (결과 표시)
  - **Blocked By**: T22 (UI 컨텍스트), T23

  **References**:

  **Pattern References**:
  - `types/db.ts:VoteDoc` (T3)
  - `schemas/vote.ts` (T4)

  **External References**:
  - Firestore onSnapshot

  **WHY**:
  - 미업로드자 투표 차단: "내가 안 했으면 평가 못한다" 원칙 (사용자 결정)
  - 자기 사진 투표 차단은 보안 규칙(T28)에서 enforce, UI는 UX

  **Acceptance Criteria**:
  - [ ] 자기 사진 버튼 비활성화
  - [ ] 미업로드 시 버튼 비활성화 + 안내
  - [ ] 투표 후 즉시 토글 가능 (Yes ↔ No)
  - [ ] 마감 후 버튼 사라지고 결과 표시

  **QA Scenarios**:

  ```
  Scenario: 정상 투표 + 변경 (happy path)
    Tool: Playwright
    Preconditions: 멤버 A 사진 업로드, 멤버 B도 사진 업로드 후 멤버 B로 로그인
    Steps:
      1. 멤버 A 사진 카드의 Yes 클릭 → 활성 상태
      2. Admin SDK: photos/{A.uid}/votes/{B.uid} doc value === 'yes'
      3. No 클릭 → 변경됨, votes doc value === 'no'
      4. screenshot: .omo/evidence/task-25-vote-toggle.png
    Expected Result: 투표 및 변경 작동
    Evidence: .omo/evidence/task-25-vote-toggle.png

  Scenario: 자기 사진 투표 차단 (negative)
    Tool: Playwright + Bash
    Preconditions: 본인 사진 카드
    Steps:
      1. UI: Yes/No 버튼 disabled, 툴팁 보임
      2. Admin SDK 직접 호출 시도 (votes/{self uid} create) → permission-denied
    Expected Result: 차단
    Evidence: .omo/evidence/task-25-self-vote-blocked.png
  ```

  **Commit**: YES
  - Message: `feat(vote): add Yes/No vote component with self/non-uploader blocks`
  - Files: `components/VoteButtons.tsx`, `lib/votes/{castVote,changeVote}.ts`
  - Pre-commit: `npx tsc --noEmit`

- [ ] 26. Cloud Function: 투표 카운터 denormalization 트리거

  **What to do**:
  - `functions/src/voteCounter.ts`:
    - Firestore trigger: `onDocumentWritten('groups/{gid}/days/{date}/photos/{uid}/votes/{voterId}')`
    - 케이스:
      - create (yes): `photos/{uid}.yesCount += 1`
      - create (no): `noCount += 1`
      - update (yes→no): `yesCount -= 1, noCount += 1`
      - update (no→yes): `noCount -= 1, yesCount += 1`
      - delete: 해당 값 -1
    - 모두 `FieldValue.increment()` 사용 (atomic)
  - 멱등성: 동일 이벤트 재실행 시 부작용 없도록 추적 (event ID 또는 idempotent 패턴)
  - 에러 시 자동 재시도 (Cloud Functions 기본)

  **Must NOT do**:
  - Read-modify-write 패턴 금지 (race condition)
  - 클라이언트에서 yesCount/noCount 직접 변경 금지 (보안 규칙으로 차단)

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 5
  - **Blocks**: T27 (결과 표시는 yesCount/noCount 읽음)
  - **Blocked By**: T12, T24 (rules에서 votes 정의), T25

  **References**:

  **External References**:
  - Firestore trigger v2: https://firebase.google.com/docs/functions/firestore-events
  - FieldValue.increment

  **WHY**:
  - 트리거 + increment: 동시 투표 100% 정확
  - 결과 라벨은 yesCount/noCount denormalized 값으로 즉시 계산

  **Acceptance Criteria**:
  - [ ] 투표 1회 → 카운터 +1 (≤2초)
  - [ ] 변경 → 한쪽 -1 + 한쪽 +1
  - [ ] 삭제 → -1
  - [ ] 동시 10 투표 → 정확히 10 증가 (race-free)

  **QA Scenarios**:

  ```
  Scenario: 카운터 증가 (happy path)
    Tool: Bash + Emulator + Admin SDK
    Preconditions: 사진 doc 존재 (yesCount: 0)
    Steps:
      1. Admin SDK로 votes 서브컬렉션에 3개 yes vote 추가 (각기 다른 voter)
      2. 5초 후 photos doc 조회
      3. expect: yesCount === 3, noCount === 0
    Expected Result: 정확히 3
    Evidence: .omo/evidence/task-26-counter-increment.json

  Scenario: 동시성 (negative for race condition)
    Tool: Bash
    Preconditions: 사진 doc, 10명 voter
    Steps:
      1. Promise.all로 10명 동시 vote 'yes'
      2. 5초 후 photos doc 조회
      3. expect: yesCount === 10 (정확히)
    Expected Result: 정확
    Evidence: .omo/evidence/task-26-concurrent-votes.json
  ```

  **Commit**: YES
  - Message: `feat(functions): add vote counter denormalization trigger`
  - Files: `functions/src/voteCounter.ts`, `functions/src/index.ts`
  - Pre-commit: `cd functions && npx tsc --noEmit`

- [ ] 27. 결과 표시 (마감 후 인증/실패 라벨)

  **What to do**:
  - `components/ResultBadge.tsx`: 사진 카드 하단 결과 라벨
    - 투표 마감 전: VoteButtons (T25)
    - 마감 후:
      - 모드 `'theme'` 또는 `'free-with-vote'`: 결과 계산
        - Yes > No → "✅ 인증 성공" (green)
        - Yes < No → "❌ 인증 실패" (red)
        - Yes === No (동점 또는 0/0) → "❌ 실패 (동점)"
      - 모드 `'free-no-vote'`: 라벨 없음
  - 페이지: `app/[locale]/(app)/groups/[id]/page.tsx`가 voteDeadline 비교 후 분기
  - 결과 표시는 현재 locale로 메시지

  **Must NOT do**:
  - 마감 전에 결과 표시 금지
  - "no-vote" 모드에 결과 표시 금지
  - Yes/No 비율(%) 표시 금지 (단순 binary만 — Metis 가드레일)

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 5
  - **Blocks**: 없음 (UI)
  - **Blocked By**: T25, T26

  **References**:

  **Pattern References**:
  - `types/db.ts:PhotoDoc` (T3) — yesCount, noCount 사용
  - `messages/*.json` (T5) — 라벨 번역

  **WHY**:
  - 분모는 `Yes + No` (실제 투표자), 동점=실패 — 사용자 결정과 정확히 일치
  - %는 가드레일에서 제외

  **Acceptance Criteria**:
  - [ ] yesCount > noCount → 성공 라벨
  - [ ] yesCount === noCount → 실패 (동점)
  - [ ] yesCount < noCount → 실패
  - [ ] no-vote 모드 → 라벨 없음
  - [ ] 마감 전 → VoteButtons만 표시

  **QA Scenarios**:

  ```
  Scenario: 결과 라벨 매트릭스 (happy path)
    Tool: Bash (Vitest unit test, T29에서 정식 작성) + Playwright
    Preconditions: T27 완료
    Steps:
      1. (Mocked) photos doc with yesCount=3, noCount=1 → "인증 성공" 라벨
      2. yesCount=1, noCount=3 → "인증 실패"
      3. yesCount=2, noCount=2 → "실패 (동점)"
      4. yesCount=0, noCount=0 → "실패 (동점)" 또는 별도
      5. Playwright로 실제 페이지에서 4가지 케이스 시각 확인
      6. screenshots: .omo/evidence/task-27-result-{success,fail,tie,zero}.png
    Expected Result: 라벨 정확
    Evidence: .omo/evidence/task-27-result-*.png

  Scenario: 마감 전 결과 누출 (negative)
    Tool: Playwright
    Preconditions: 마감 전 상태
    Steps:
      1. page.goto today view
      2. expect: ResultBadge 없음, VoteButtons만 보임
    Expected Result: 결과 미표시
    Evidence: .omo/evidence/task-27-no-result-before-deadline.png
  ```

  **Commit**: YES
  - Message: `feat(vote): add result badge with majority/tie logic`
  - Files: `components/ResultBadge.tsx`, today view 통합
  - Pre-commit: `npx tsc --noEmit`

- [ ] 28. Firestore 보안 규칙: votes/

  **What to do**:
  - `firestore.rules` 확장:
    - `groups/{gid}/days/{date}/photos/{uid}/votes/{voterId}`:
      - read: 그룹 멤버만 (멤버 검증은 group doc memberUids로)
      - create/update: voterId === request.auth.uid (자신만), uid !== voterId (자기 사진 투표 차단), request.time < day.voteDeadline (마감 전), 본인이 오늘 photos/{voterUid} 업로드함 (참여 검증)
      - delete: voterId === request.auth.uid, 마감 전
    - **NOTE**: 본인이 오늘 업로드했는지 검증은 `exists(/databases/.../photos/$(request.auth.uid))` get 호출 — 추가 read 비용 1회

  **Must NOT do**:
  - 미업로드 멤버 투표 허용 금지
  - 자기 사진 투표 허용 금지
  - 마감 후 투표 허용 금지

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 5
  - **Blocks**: T32 (테스트)
  - **Blocked By**: T24 (rules 기반)

  **References**:

  **Pattern References**:
  - `firestore.rules` (T18, T24)

  **External References**:
  - Firestore rules `exists()`, `get()`: https://firebase.google.com/docs/firestore/security/rules-conditions#access_other_documents

  **WHY**:
  - `exists()` 호출은 1회만, 카운트 1 read — 비용 미미
  - 보안 규칙으로 강제하므로 UI bypass 시도(curl 등) 차단

  **Acceptance Criteria**:
  - [ ] 정상 멤버 투표 → 허용
  - [ ] 자기 사진 투표 → 거부
  - [ ] 미업로드 멤버 투표 → 거부
  - [ ] 마감 후 투표 → 거부
  - [ ] 타인 명의 투표 → 거부

  **QA Scenarios**:

  ```
  Scenario: 정상 투표 시나리오 (happy path)
    Tool: Bash + rules-unit-testing
    Preconditions: T28 완료
    Steps:
      1. user1, user2 그룹 멤버, 모두 오늘 photos 업로드
      2. user1이 user2 사진에 vote create → allow
    Expected Result: 허용
    Evidence: .omo/evidence/task-28-rules-vote-positive.txt

  Scenario: 미업로드 멤버 투표 거부 (negative)
    Tool: Bash + rules-unit-testing
    Preconditions: user1 멤버이지만 photos/{user1} 없음
    Steps:
      1. user1이 user2 사진에 vote create → deny
    Expected Result: 거부
    Evidence: .omo/evidence/task-28-rules-non-uploader-block.txt
  ```

  **Commit**: YES
  - Message: `feat(rules): add Firestore rules for votes with eligibility and deadline checks`
  - Files: `firestore.rules`
  - Pre-commit: `firebase emulators:exec --only firestore "echo rules-ok"`

- [ ] 29. Vitest 설정 + 핵심 유닛 테스트 (투표 로직 / 타임존 / 폴백 풀)

  **What to do**:
  - `vitest.config.ts`: jsdom 환경, alias 설정, coverage 옵션
  - `tests/setup.ts`: 글로벌 setup (jsdom 추가 폴리필 필요시)
  - `package.json` 스크립트 추가: `"test": "vitest run"`, `"test:watch": "vitest"`
  - 핵심 유닛 테스트 작성:
    - `tests/vote-outcome.test.ts`: 결과 계산 함수 (yesCount, noCount → 'success' | 'fail-tie' | 'fail-lose'), 6+ 케이스 (all-yes, all-no, exact-tie, 0/0, single-voter, mixed)
    - `tests/timezone-reset.test.ts`: 그룹 timezone 기준 자정 감지 로직, DST 경계 포함
    - `tests/fallback-theme.test.ts`: 동일 dateISO → 동일 결과 (idempotent), 다른 dateISO → 대개 다름, 4개 언어 모두 존재
    - `tests/zod-schemas.test.ts`: T4 스키마들의 reject/accept 케이스

  **Must NOT do**:
  - 실제 Firebase에 의존하는 테스트 금지 (별도 T32에서)
  - 단순 snapshot 테스트만으로 채우기 금지
  - 통계 테스트 추가 금지 (MVP에 통계 없음)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 6
  - **Blocks**: 없음
  - **Blocked By**: T1, T4, T8, T20, T27 (대상 모듈)

  **References**:

  **Pattern References**:
  - `lib/themes/fallback.ts` (T8)
  - `components/ResultBadge.tsx` 결과 계산 로직 (T27) → 별도 함수로 추출 권장
  - `functions/src/scheduler.ts` 타임존 로직 (T20) → 별도 헬퍼

  **External References**:
  - Vitest: https://vitest.dev
  - Next.js + Vitest: https://nextjs.org/docs/app/building-your-application/testing/vitest

  **WHY**:
  - 결과 계산을 pure function으로 추출하면 100% 유닛 커버리지 가능
  - DST 테스트는 실제 발생하는 날 (예: 2026-03-08 미국, 2026-10-25 EU)로 검증

  **Acceptance Criteria**:
  - [ ] `npx vitest run` exit 0
  - [ ] 4개 테스트 파일 모두 존재
  - [ ] 각 파일 5+ 테스트 케이스
  - [ ] coverage report 생성 (코어 로직 ≥80%)

  **QA Scenarios**:

  ```
  Scenario: 모든 유닛 테스트 통과 (happy path)
    Tool: Bash
    Preconditions: T29 완료
    Steps:
      1. npx vitest run --reporter=verbose
    Expected Result: exit 0, 모든 테스트 PASS
    Evidence: .omo/evidence/task-29-vitest-output.txt

  Scenario: 결과 계산 동점 케이스 검증 (negative — 동점에 성공 라벨 잘못 부여하면 실패)
    Tool: Bash
    Preconditions: T29 완료
    Steps:
      1. npx vitest run tests/vote-outcome.test.ts --reporter=verbose
      2. 출력에 "tie -> fail" 검증 케이스 PASS 확인
    Expected Result: 동점=실패 케이스 통과
    Evidence: .omo/evidence/task-29-tie-fail-verified.txt
  ```

  **Commit**: YES
  - Message: `test(unit): add Vitest setup with vote outcome, timezone, fallback theme, zod tests`
  - Files: `vitest.config.ts`, `tests/setup.ts`, `tests/*.test.ts`, `package.json`
  - Pre-commit: `npx vitest run`

- [ ] 30. Playwright 설정 + 인증/그룹 E2E

  **What to do**:
  - `playwright.config.ts`: baseURL=http://localhost:3000, projects (chromium, mobile chromium)
  - `package.json` 스크립트: `"e2e": "playwright test"`, `"e2e:ui": "playwright test --ui"`
  - `e2e/auth.spec.ts`: 회원가입 (email+displayName) → 자동 로그인 → 로그아웃 → 재로그인
  - `e2e/groups.spec.ts`: 그룹 생성 → 초대코드 표시 → 다른 user로 가입 → 멤버 목록 확인 → 자진 탈퇴
  - Firebase Auth Emulator + Firestore Emulator 자동 시작 (test fixture)

  **Must NOT do**:
  - 프로덕션 Firebase에 테스트 데이터 작성 금지 (에뮬레이터 강제)
  - 테스트 격리 누락 금지 (각 테스트가 새 Firestore 상태로 시작)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: `playwright`

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 6
  - **Blocks**: 없음
  - **Blocked By**: T9-T17 (UI 완료)

  **References**:

  **External References**:
  - Playwright config: https://playwright.dev/docs/test-configuration
  - Firebase Emulator + Playwright 통합 (서치 권장)

  **WHY**:
  - 모바일 프로젝트 추가: PWA 컨텍스트 검증
  - Emulator fixture: 격리된 테스트 환경

  **Acceptance Criteria**:
  - [ ] `playwright.config.ts` 존재
  - [ ] 2개 spec 파일, 각 3+ 테스트
  - [ ] `npx playwright test` exit 0
  - [ ] Emulator 자동 시작 fixture 작동

  **QA Scenarios**:

  ```
  Scenario: 전체 E2E 통과 (happy path)
    Tool: Bash
    Preconditions: T30 완료, Emulator 부팅 가능
    Steps:
      1. npx playwright test e2e/auth.spec.ts e2e/groups.spec.ts
    Expected Result: exit 0
    Evidence: .omo/evidence/task-30-playwright-output.txt + playwright-report/

  Scenario: 모바일 viewport 테스트 (negative — desktop만 작동하면 실패)
    Tool: Bash
    Preconditions: T30 완료
    Steps:
      1. npx playwright test --project="Mobile Chrome"
    Expected Result: 동일 테스트 모바일에서도 PASS
    Evidence: .omo/evidence/task-30-mobile-pass.txt
  ```

  **Commit**: YES
  - Message: `test(e2e): add Playwright setup with auth and groups E2E`
  - Files: `playwright.config.ts`, `e2e/{auth,groups}.spec.ts`, `e2e/fixtures.ts`, `package.json`
  - Pre-commit: `npx playwright test`

- [ ] 31. Playwright E2E: 사진 업로드 + 투표 통합

  **What to do**:
  - `e2e/upload-vote.spec.ts`: 전체 흐름 시나리오
    - 2명 사용자 로그인 (브라우저 컨텍스트 2개)
    - 그룹 생성 (user1), user2 가입
    - user1 사진 업로드 (test fixture 이미지)
    - user2 사진 업로드
    - user1이 user2 사진에 Yes 투표 (user2는 user1에 Yes)
    - 사진 교체 시나리오: user1 사진 교체 → user2의 투표 사라짐 확인
    - 결과 확인 (마감 시간 시뮬레이션 또는 직접 voteDeadline 조작)
  - 모바일 viewport에서도 동일 테스트
  - test fixtures: `e2e/fixtures/sample-photo.jpg`, EXIF 포함된 sample

  **Must NOT do**:
  - 실제 OpenAI API 호출 금지 (mock 또는 폴백 풀 강제)
  - 실시간 시간 의존 금지 (시간 조작 가능하게)

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: `playwright`

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 6
  - **Blocks**: 없음
  - **Blocked By**: T19, T22, T23, T25, T27, T30

  **References**:

  **Pattern References**:
  - `e2e/groups.spec.ts` (T30) — 2 user fixture 패턴

  **External References**:
  - Playwright multiple contexts: https://playwright.dev/docs/auth#multiple-signed-in-roles
  - Playwright clock mocking: https://playwright.dev/docs/clock

  **WHY**:
  - 2 user 동시: 그룹 + 투표 시나리오는 다중 사용자 필수
  - clock mock: voteDeadline 지나면 ResultBadge 검증

  **Acceptance Criteria**:
  - [ ] `e2e/upload-vote.spec.ts` 존재
  - [ ] 전체 시나리오 PASS
  - [ ] 모바일 viewport에서도 PASS

  **QA Scenarios**:

  ```
  Scenario: 업로드+투표+교체 흐름 (happy path)
    Tool: Bash
    Preconditions: T31 완료
    Steps:
      1. npx playwright test e2e/upload-vote.spec.ts
    Expected Result: 모든 단계 PASS
    Evidence: .omo/evidence/task-31-playwright-flow.txt + playwright-report

  Scenario: 사진 교체 → 투표 초기화 검증 (negative — 투표 유지되면 실패)
    Tool: Bash
    Preconditions: T31 완료
    Steps:
      1. 특정 테스트 case 격리 실행: `npx playwright test -g "replace resets votes"`
    Expected Result: PASS
    Evidence: .omo/evidence/task-31-replace-resets-votes.txt
  ```

  **Commit**: YES
  - Message: `test(e2e): add upload, vote, and replace integration E2E`
  - Files: `e2e/upload-vote.spec.ts`, `e2e/fixtures/*`
  - Pre-commit: `npx playwright test e2e/upload-vote.spec.ts`

- [ ] 32. Firebase Emulator 보안 규칙 테스트

  **What to do**:
  - `tests/rules/firestore.test.ts`: `@firebase/rules-unit-testing` 사용
    - users/, groups/, days/, photos/, votes/ 모든 컬렉션의 권한 매트릭스 테스트
    - 익명 vs 인증 vs 그룹 멤버 vs 관리자 vs 외부인 5가지 페르소나
    - 마감 시간 enforcement
    - 자기 사진 투표 차단
    - 미업로드 멤버 투표 차단
  - `tests/rules/storage.test.ts`: Storage 권한 (5MB 한도, 인증, uid 일치)
  - `package.json` 스크립트: `"test:rules": "firebase emulators:exec --only firestore,storage,auth 'npx vitest run tests/rules'"`

  **Must NOT do**:
  - 프로덕션에서 테스트 금지
  - 실패 시 deny 표시가 아니라 권한 우회 발견 시 알아채지 못하게 하기 금지 — assertFails 명시 사용

  **Recommended Agent Profile**:
  - **Category**: `deep` — 보안 규칙 매트릭스 정확성
  - **Skills**: 없음

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 6
  - **Blocks**: 없음
  - **Blocked By**: T18, T24, T28

  **References**:

  **External References**:
  - `@firebase/rules-unit-testing`: https://firebase.google.com/docs/rules/unit-tests
  - assertSucceeds / assertFails 패턴

  **WHY**:
  - 보안 규칙은 매트릭스가 크므로 자동화 필수
  - 각 변경마다 회귀 방지

  **Acceptance Criteria**:
  - [ ] 50+ 권한 매트릭스 테스트 케이스
  - [ ] `npm run test:rules` exit 0
  - [ ] 모든 deny 케이스가 `assertFails`로 검증

  **QA Scenarios**:

  ```
  Scenario: 전체 매트릭스 통과 (happy path)
    Tool: Bash
    Preconditions: T32 완료, Emulator 가능
    Steps:
      1. npm run test:rules
    Expected Result: exit 0
    Evidence: .omo/evidence/task-32-rules-tests.txt

  Scenario: 보안 우회 시도 차단 (negative)
    Tool: Bash
    Preconditions: T32 완료
    Steps:
      1. 특정 테스트: 비멤버가 group doc read 시도
      2. expect: assertFails 통과
    Expected Result: 모든 우회 시도 차단
    Evidence: .omo/evidence/task-32-bypass-blocked.txt
  ```

  **Commit**: YES
  - Message: `test(rules): add Firebase security rules tests for all collections`
  - Files: `tests/rules/*.test.ts`, `package.json`
  - Pre-commit: `npm run test:rules`

- [ ] 33. Error boundaries + empty states + loading states

  **What to do**:
  - `app/[locale]/error.tsx`: 전역 에러 바운더리 (Next.js App Router)
  - `app/[locale]/(app)/groups/[id]/error.tsx`: 그룹 페이지 에러
  - `app/[locale]/(app)/groups/[id]/loading.tsx`: 그룹 페이지 로딩
  - `app/[locale]/(app)/groups/[id]/not-found.tsx`: 그룹 없음
  - 빈 상태 UI:
    - 그룹 0개 → T17의 CTA (이미 처리)
    - 오늘 사진 0개 → "아직 아무도 업로드하지 않았어요" + 본인 업로드 CTA
    - 4가지 언어 모두 텍스트 추가
  - 네트워크 오프라인 감지 → 상단 배너 (서비스 워커 활용)

  **Must NOT do**:
  - 빈 catch 블록 금지
  - 사용자에게 raw error stack 노출 금지
  - 로딩 시 빈 화면만 표시 금지

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: `frontend-ui-ux`

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 6
  - **Blocks**: 없음
  - **Blocked By**: T7, T11, T17, T22

  **References**:

  **External References**:
  - Next.js App Router error.tsx / loading.tsx / not-found.tsx
  - 오프라인 감지: `navigator.onLine` + 이벤트 리스너

  **WHY**:
  - error.tsx는 React Server Components에서도 자동 catch
  - PWA 모바일 사용성: 오프라인 안내 중요

  **Acceptance Criteria**:
  - [ ] `npm run build` 빌드에 에러/로딩/not-found 페이지 포함
  - [ ] 강제 에러 throw 시 error.tsx 렌더링
  - [ ] 존재하지 않는 그룹 ID → not-found.tsx
  - [ ] 4개 언어 모두 메시지 번역

  **QA Scenarios**:

  ```
  Scenario: 404 그룹 (happy path for not-found)
    Tool: Playwright
    Preconditions: T33 완료
    Steps:
      1. page.goto('/ko/groups/nonexistent-id')
      2. expect: not-found.tsx 콘텐츠 표시 + 4개 언어 텍스트
      3. screenshot: .omo/evidence/task-33-not-found.png
    Expected Result: 친절한 404
    Evidence: .omo/evidence/task-33-not-found.png

  Scenario: 강제 에러 처리 (negative)
    Tool: Playwright + 강제 에러 주입
    Preconditions: T33 완료
    Steps:
      1. 에러를 일으키는 dev-only route로 이동
      2. expect: error.tsx 표시, "다시 시도" 버튼, 에러 stack 없음
      3. screenshot: .omo/evidence/task-33-error-boundary.png
    Expected Result: 안전한 에러 UI
    Evidence: .omo/evidence/task-33-error-boundary.png
  ```

  **Commit**: YES
  - Message: `feat(ux): add error boundaries, loading states, and empty states with i18n`
  - Files: `app/[locale]/**/{error,loading,not-found}.tsx`, `components/*EmptyState.tsx`, `messages/*.json` 업데이트
  - Pre-commit: `npx tsc --noEmit && npm run build`

---

## Final Verification Wave (MANDATORY — after ALL implementation tasks)

> 4개 리뷰 에이전트가 PARALLEL로 실행. 모두 APPROVE 되어야 함. 결과를 사용자에게 종합 보고하고 명시적 "okay"를 받은 후에만 완료 처리.
>
> **검증 후 자동 진행 금지. 사용자 명시적 승인 대기.**
> **F1-F4는 사용자 okay 전까지 절대 체크하지 말 것.** 거부/사용자 피드백 시 → 수정 → 재실행 → 재보고 → okay 대기.

- [ ] F1. **플랜 준수 감사** — `oracle`
  플랜을 처음부터 끝까지 읽음. 각 "Must Have"에 대해: 구현 존재 확인 (파일 읽기, curl 엔드포인트, 명령 실행). 각 "Must NOT Have"에 대해: 코드베이스에서 금지 패턴 검색 — 발견 시 file:line으로 거부. `.omo/evidence/` 의 evidence 파일 존재 확인. 산출물을 플랜과 비교.

  **Acceptance Criteria**:
  - [ ] 모든 "Must Have" 13개 항목에 대해 implementation 확인 완료 (각 항목별로 파일/명령 evidence)
  - [ ] 모든 "Must NOT Have" 15개 항목에 대해 코드베이스 grep 결과 0건 (각 항목별 검색 명령 실행)
  - [ ] `.omo/evidence/` 디렉토리에 최소 60개 evidence 파일 존재 (각 태스크 happy + negative 시나리오)
  - [ ] 33개 implementation 태스크의 산출물 파일 모두 git에 존재
  - [ ] Output 형식: `Must Have [N/13] | Must NOT Have [N/15] | Tasks [33/33] | VERDICT: APPROVE/REJECT`

- [ ] F2. **코드 품질 리뷰** — `unspecified-high`
  `npx tsc --noEmit` + `npm run lint` + `npx vitest run` 실행. 모든 변경 파일 검토: `as any`/`@ts-ignore`, 빈 catch, 프로덕션 console.log, 주석처리된 코드, 사용되지 않는 import. AI slop 체크: 과도한 주석, 과도한 추상화, 일반적 이름(data/result/item/temp).

  **Acceptance Criteria**:
  - [ ] `npx tsc --noEmit` exit 0
  - [ ] `npm run lint` exit 0
  - [ ] `npx vitest run` 모든 테스트 통과
  - [ ] `npm run build` 성공
  - [ ] `grep -rnE "(as any|@ts-ignore|@ts-nocheck)" app/ lib/ components/ functions/src/ hooks/` 결과 0건
  - [ ] `grep -rnE "catch\s*\([^)]*\)\s*\{\s*\}" app/ lib/ components/ functions/src/` (빈 catch) 결과 0건
  - [ ] `grep -rnE "console\.(log|debug|info)" app/ lib/ components/ functions/src/` 결과 0건 (단, console.error는 허용)
  - [ ] Output 형식: `Build [PASS/FAIL] | Lint [PASS/FAIL] | Tests [N pass/0 fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **실제 수동 QA** — `unspecified-high` (+ `playwright` skill)
  깨끗한 상태에서 시작. 모든 태스크의 모든 QA 시나리오 실행 — 정확한 단계 수행, evidence 캡처. 크로스 태스크 통합 테스트 (격리가 아닌 함께 작동). 엣지 케이스: 빈 상태, 잘못된 입력, 빠른 액션. `.omo/evidence/final-qa/` 저장.

  **Acceptance Criteria**:
  - [ ] 모든 33개 태스크의 happy-path QA 시나리오 실행 + evidence 저장
  - [ ] 모든 33개 태스크의 negative QA 시나리오 실행 + evidence 저장
  - [ ] 통합 시나리오 최소 5개 실행 (예: signup → group create → invite → join → upload → vote → result)
  - [ ] 4개 언어 모두에서 UI 전환 시나리오 실행
  - [ ] 모바일 viewport (375x812)와 데스크톱 viewport에서 모두 검증
  - [ ] Firebase Emulator Suite 사용 (프로덕션 미사용)
  - [ ] Output 형식: `Scenarios [N/66+ pass] | Integration [N/5+] | Locales [4/4] | Viewports [2/2] | VERDICT`

- [ ] F4. **범위 충실도 점검** — `deep`
  각 태스크: "What to do" 읽고, 실제 diff (git log/diff) 읽음. 1:1 확인 — 스펙에 있는 모든 것이 구현됨 (빠진 것 없음), 스펙을 벗어난 것이 구현되지 않음 (creep 없음). "Must NOT do" 준수 확인. 크로스 태스크 오염 탐지: Task N이 Task M의 파일 건드림. 미설명 변경 사항 플래그.

  **Acceptance Criteria**:
  - [ ] 33개 태스크의 "What to do" 항목별로 1:1 구현 매핑 표 작성
  - [ ] 누락된 deliverable 0건
  - [ ] 스펙 외 추가된 파일/기능 0건 (있다면 "unaccounted" 플래그)
  - [ ] 각 태스크의 "Must NOT do" 항목별로 위반 검사 결과 0건
  - [ ] 크로스 태스크 오염: 각 태스크의 Commit 명시된 Files 외 변경 없음 (git log per-commit 검증)
  - [ ] Output 형식: `Tasks [33/33 compliant] | Contamination [CLEAN/N issues] | Unaccounted [CLEAN/N files] | Must-NOT violations [0/N] | VERDICT`

---

## Commit Strategy

플랜 진행 중 각 태스크 단위로 커밋 (단, Wave 1의 설정 태스크는 그룹 커밋 허용). 메시지 컨벤션:
- `setup(deps): install firebase, next-intl, zod, ...`
- `feat(auth): add Firebase Auth providers and login/signup pages`
- `feat(groups): add group create flow with transaction`
- `feat(theme): add Cloud Function for daily theme generation`
- `feat(vote): add voting component with self-vote block`
- `test(rules): add Firestore security rules tests`
- `chore(i18n): add ko/en/ja/zh-CN message files`

각 커밋 전 pre-commit 명령: `npx tsc --noEmit && npm run lint`

---

## Success Criteria

### Verification Commands
```bash
npx tsc --noEmit                                  # Expected: exit 0, no errors
npm run lint                                      # Expected: exit 0
npm run build                                     # Expected: build succeeds
npx vitest run                                    # Expected: all unit tests pass
npx playwright test                               # Expected: all E2E tests pass
firebase emulators:exec "npx vitest run tests/rules"  # Expected: rules tests pass
curl -sI http://localhost:3000/ko | grep "200"    # Expected: 200 OK
curl -sI http://localhost:3000/en | grep "200"
curl -sI http://localhost:3000/ja | grep "200"
curl -sI http://localhost:3000/zh-CN | grep "200"
ls .omo/evidence/ | wc -l                         # Expected: ≥ 60 (시나리오마다 evidence)
```

### Final Checklist
- [ ] 모든 "Must Have" 존재 확인
- [ ] 모든 "Must NOT Have" 부재 확인
- [ ] 모든 유닛/통합/E2E/보안규칙 테스트 통과
- [ ] 4개 언어 페이지 모두 200 응답
- [ ] PWA 설치 가능 (Chrome DevTools Application 탭 검증)
- [ ] OpenAI 키 클라이언트 번들에 노출 없음 (grep으로 확인)
- [ ] F1-F4 모두 APPROVE
- [ ] 사용자 명시적 "okay"
</content>
</invoke>
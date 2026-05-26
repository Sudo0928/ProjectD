# Group Photo Diary App

다국어(한국어/영어/일본어/중국어) 그룹 사진 일기 앱입니다. Next.js 16 + React 19 + Firebase + OpenAI GPT-4o-mini 기반으로 구축되어 있습니다.

---

## 목차

1. [기술 스택](#기술-스택)
2. [사전 준비](#사전-준비)
3. [저장소 클론 및 의존성 설치](#저장소-클론-및-의존성-설치)
4. [Firebase 프로젝트 생성](#firebase-프로젝트-생성)
5. [Firebase 콘솔 설정](#firebase-콘솔-설정)
6. [환경 변수 설정](#환경-변수-설정)
7. [Firebase CLI 설정](#firebase-cli-설정)
8. [Cloud Functions 설정](#cloud-functions-설정)
9. [로컬 에뮬레이터 실행](#로컬-에뮬레이터-실행)
10. [로컬 개발 서버 실행](#로컬-개발-서버-실행)
11. [테스트](#테스트)
12. [빌드 및 배포](#빌드-및-배포)
13. [첫 실행 체크리스트](#첫-실행-체크리스트)
14. [배포 전 체크리스트](#배포-전-체크리스트)
15. [트러블슈팅](#트러블슈팅)
16. [보안 주의사항](#보안-주의사항)

---

## 기술 스택

| 영역 | 기술 |
|------|------|
| 프레임워크 | Next.js 16.2 (App Router) |
| UI | React 19, Tailwind CSS v4 |
| 언어 | TypeScript |
| 백엔드/DB | Firebase (Firestore, Storage, Auth, Functions) |
| AI | OpenAI GPT-4o-mini |
| 국제화 | next-intl (ko / en / ja / zh-CN) |
| 테스트 | Vitest, Playwright, Firebase Emulator |

---

## 사전 준비

로컬 개발을 시작하기 전에 아래 항목이 모두 준비되어 있어야 합니다.

### 필수 소프트웨어

- **Node.js 20 이상** ([nodejs.org](https://nodejs.org) 에서 LTS 버전 설치)
- **npm** (Node.js 설치 시 자동 포함)
- **Java 11 이상** (Firebase 에뮬레이터 실행에 필요)
  - `java -version` 으로 확인. 없으면 [Adoptium](https://adoptium.net) 에서 설치

### Firebase CLI 설치

```bash
npm install -g firebase-tools
```

설치 후 버전 확인:

```bash
firebase --version
```

### Firebase 계정 로그인

```bash
firebase login
```

브라우저가 열리면 Google 계정으로 로그인합니다. 이미 로그인되어 있다면 이 단계는 건너뜁니다.

### OpenAI API 키

[platform.openai.com](https://platform.openai.com/api-keys) 에서 API 키를 발급받아 둡니다. Cloud Functions에서 AI 캡션 생성에 사용됩니다.

---

## 저장소 클론 및 의존성 설치

```bash
# 저장소 클론
git clone <저장소-URL>
cd <프로젝트-폴더>

# 프론트엔드 의존성 설치
npm install

# Cloud Functions 의존성 설치
cd functions
npm install
cd ..
```

---

## Firebase 프로젝트 생성

Firebase 콘솔에서 새 프로젝트를 만들어야 합니다. 기존 프로젝트가 있다면 이 단계를 건너뜁니다.

1. [Firebase 콘솔](https://console.firebase.google.com) 접속
2. **프로젝트 추가** 클릭
3. 프로젝트 이름 입력 (예: `group-photo-diary`)
4. Google Analytics 사용 여부 선택 후 **프로젝트 만들기** 클릭
5. 프로젝트 생성 완료까지 대기

> **요금제 안내**: Cloud Functions와 Cloud Scheduler를 사용하려면 **Blaze(종량제)** 요금제가 필요합니다. Firebase 콘솔 좌측 하단의 **업그레이드** 버튼으로 변경할 수 있습니다. 무료 할당량 내에서는 비용이 발생하지 않습니다.

---

## Firebase 콘솔 설정

### 1. 웹 앱 추가

프로젝트 개요 페이지에서 웹 앱을 등록해야 SDK 설정값을 얻을 수 있습니다.

1. 프로젝트 개요 페이지에서 **웹** 아이콘(`</>`) 클릭
2. 앱 닉네임 입력 (예: `group-diary-web`)
3. Firebase Hosting 설정은 선택 사항이므로 체크 해제 후 **앱 등록** 클릭
4. 표시되는 `firebaseConfig` 객체의 값들을 복사해 둡니다:

```js
// 이런 형태로 표시됩니다. 값을 복사해 두세요.
const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

### 2. Authentication 설정

사용자 로그인 방식을 활성화합니다.

1. 좌측 메뉴에서 **Authentication** 클릭
2. **시작하기** 클릭 (처음 접근 시)
3. **Sign-in method** 탭 선택
4. 아래 제공업체를 각각 활성화:

| 제공업체 | 설정 방법 |
|----------|-----------|
| **Google** | 사용 설정 토글 ON, 프로젝트 지원 이메일 선택 후 저장 |
| **Apple** | 사용 설정 토글 ON — **Apple Developer 계정 및 Services ID, 키 설정이 완료되어야 실제로 동작합니다.** 로컬 개발 단계에서는 건너뛰어도 됩니다 |
| **이메일/비밀번호** | 사용 설정 토글 ON 후 저장 |
| **익명** | 사용 설정 토글 ON 후 저장 (읽기 전용 게스트용) |

### 승인된 도메인 설정

Firebase Authentication은 팝업/리디렉션 로그인을 허용할 도메인을 명시적으로 등록해야 합니다.

1. **Authentication > Settings** 탭 선택
2. **승인된 도메인** 섹션에서 아래 도메인을 추가합니다:
   - `localhost` (로컬 개발용, 기본 포함되어 있음)
   - 프로덕션 도메인 (예: `your-app.vercel.app` 또는 커스텀 도메인)

> 프로덕션 배포 후 로그인이 작동하지 않는다면 이 목록에 도메인이 누락된 경우가 많습니다.

### 3. Firestore 데이터베이스 생성

그룹, 사진, 투표 데이터를 저장하는 메인 데이터베이스입니다.

1. 좌측 메뉴에서 **Firestore Database** 클릭
2. **데이터베이스 만들기** 클릭
3. **Native 모드** 선택 (Datastore 모드가 아닌 Native 모드여야 합니다)
4. 위치(리전) 선택. 한국 사용자 기준으로는 `asia-northeast3` (서울) 권장
5. **완료** 클릭

> Firestore 규칙은 `firestore.rules` 파일로 관리됩니다. CLI 배포 단계에서 자동으로 적용됩니다.

### 4. Storage 버킷 생성

사진 파일을 저장하는 공간입니다.

1. 좌측 메뉴에서 **Storage** 클릭
2. **시작하기** 클릭
3. 보안 규칙은 기본값으로 두고 **다음** 클릭 (나중에 CLI로 배포됩니다)
4. 위치는 Firestore와 동일한 리전 선택 후 **완료** 클릭

### 5. 서비스 계정 키 발급

서버 사이드(Next.js Server Actions, API Routes)에서 Firebase Admin SDK를 사용하기 위해 필요합니다.

1. 프로젝트 설정(톱니바퀴 아이콘) 클릭
2. **서비스 계정** 탭 선택
3. **새 비공개 키 생성** 클릭
4. 다운로드된 JSON 파일을 안전한 곳에 보관합니다
5. JSON 파일에서 아래 값을 복사해 둡니다:
   - `project_id`
   - `client_email`
   - `private_key`

> **중요**: 이 JSON 파일은 절대 저장소에 커밋하지 마세요. `.gitignore`에 이미 포함되어 있어야 합니다.

---

## 환경 변수 설정

`.env.local.example` 파일을 복사해서 `.env.local` 파일을 만듭니다.

```bash
# Windows
copy .env.local.example .env.local

# macOS / Linux
cp .env.local.example .env.local
```

`.env.local` 파일을 열고 각 변수를 채웁니다:

```env
# Firebase 웹 앱 SDK 설정 (Firebase 콘솔 > 프로젝트 설정 > 내 앱 > SDK 설정)
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abc123...

# Firebase Admin SDK 설정 (서비스 계정 JSON 파일에서 복사)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIE...\n-----END PRIVATE KEY-----\n"

# OpenAI API 키 (로컬 및 에뮬레이터 전용 — 프로덕션은 functions/.env 또는 Secret Manager 사용, 아래 Cloud Functions 설정 참고)
OPENAI_API_KEY=sk-...
```

### 변수별 설명

| 변수명 | 출처 | 설명 |
|--------|------|------|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase 콘솔 > 웹 앱 SDK 설정 | 클라이언트 SDK 인증 키 |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase 콘솔 > 웹 앱 SDK 설정 | Auth 리디렉션 도메인 |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase 콘솔 > 웹 앱 SDK 설정 | Firebase 프로젝트 ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase 콘솔 > 웹 앱 SDK 설정 | Storage 버킷 주소 |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | Firebase 콘솔 > 웹 앱 SDK 설정 | FCM 발신자 ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase 콘솔 > 웹 앱 SDK 설정 | 웹 앱 고유 ID |
| `FIREBASE_PROJECT_ID` | 서비스 계정 JSON > `project_id` | Admin SDK용 프로젝트 ID |
| `FIREBASE_CLIENT_EMAIL` | 서비스 계정 JSON > `client_email` | Admin SDK 서비스 계정 이메일 |
| `FIREBASE_PRIVATE_KEY` | 서비스 계정 JSON > `private_key` | Admin SDK 비공개 키 (줄바꿈 `\n` 포함) |
| `OPENAI_API_KEY` | OpenAI 플랫폼 | AI 캡션 생성용 API 키 |

> `FIREBASE_PRIVATE_KEY` 값은 큰따옴표로 감싸야 합니다. JSON 파일의 `\n`이 그대로 유지되어야 합니다.

> `NEXT_PUBLIC_` 접두사가 붙은 변수는 브라우저에 노출됩니다. `OPENAI_API_KEY`는 절대 `NEXT_PUBLIC_`을 붙이지 마세요.

---

## Firebase CLI 설정

### 프로젝트 연결

로컬 저장소를 Firebase 프로젝트와 연결합니다.

```bash
firebase use --add
```

프롬프트에서 Firebase 프로젝트를 선택하고 별칭(alias)을 입력합니다. 예: `default`

연결 확인:

```bash
firebase projects:list
```

### Firestore 규칙 및 인덱스, Storage 규칙 배포

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

이 명령은 `firestore.rules`, `firestore.indexes.json`, `storage.rules` 파일을 Firebase에 적용합니다. 앱을 처음 배포하기 전에 반드시 실행해야 합니다.

---

## Cloud Functions 설정

### Functions 빌드

```bash
cd functions
npm run build
cd ..
```

TypeScript 소스를 `functions/lib/` 폴더로 컴파일합니다.

### 프로덕션 OpenAI 키 설정

현재 코드(`functions/src/openai.ts`)는 `process.env.OPENAI_API_KEY`로 키를 읽습니다. 로컬 에뮬레이터에서는 `.env.local`의 값이 자동으로 사용됩니다.

프로덕션 배포 시에는 아래 두 가지 방법 중 하나를 선택합니다.

#### 방법 A: Firebase Functions dotenv 파일 (현재 코드와 호환, 간단)

`functions/` 폴더 안에 `.env` 파일을 만들고 키를 입력합니다:

```
OPENAI_API_KEY=sk-...
```

그런 다음 배포합니다:

```bash
firebase deploy --only functions
```

Firebase CLI가 `functions/.env` 파일을 읽어 Functions 런타임 환경 변수로 주입합니다.

> **⚠️ 보안 경고**: `functions/.env` 파일은 절대 Git에 커밋하지 마세요. `.gitignore`에 `functions/.env`를 추가해야 합니다.

#### 방법 B: Firebase Secret Manager (권장 강화 방법, 코드 수정 필요)

Secret Manager를 사용하면 키가 환경 변수 파일에도 저장되지 않아 더 안전합니다. 단, **현재 코드는 Secret Manager와 연동되어 있지 않으므로** 아래 단계를 모두 수행해야 합니다.

1. Secret 등록:

```bash
firebase functions:secrets:set OPENAI_API_KEY
```

2. `functions/src/scheduler.ts`의 `onSchedule` 옵션에 `secrets: ["OPENAI_API_KEY"]`를 추가하고, 키를 사용하는 모든 함수에 동일하게 선언해야 합니다. 이 작업 없이는 배포된 Functions에서 키를 읽을 수 없습니다.

현재 단계에서 코드 수정 없이 빠르게 배포하려면 방법 A를 사용하세요.

### Functions 배포

```bash
firebase deploy --only functions
```

> Blaze 요금제가 활성화되어 있어야 합니다.

---

## 로컬 에뮬레이터 실행

에뮬레이터를 사용하면 실제 Firebase 프로젝트에 영향을 주지 않고 로컬에서 개발할 수 있습니다.

```bash
firebase emulators:start
```

에뮬레이터가 시작되면 아래 포트에서 각 서비스가 실행됩니다:

| 서비스 | 포트 | URL |
|--------|------|-----|
| Emulator UI | 4000 | http://localhost:4000 |
| Authentication | 9099 | http://localhost:9099 |
| Firestore | 8080 | http://localhost:8080 |
| Storage | 9199 | http://localhost:9199 |
| Functions | 5001 | http://localhost:5001 |

Emulator UI(`http://localhost:4000`)에서 Firestore 데이터, Auth 사용자, Storage 파일을 시각적으로 확인하고 관리할 수 있습니다.

Functions만 별도로 에뮬레이터와 함께 실행하려면:

```bash
cd functions
npm run serve
cd ..
```

---

## 로컬 개발 서버 실행

에뮬레이터를 실행한 상태에서 별도 터미널을 열고:

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 으로 접속합니다.

### 주요 스크립트

| 명령 | 설명 |
|------|------|
| `npm run dev` | 개발 서버 시작 (핫 리로드 포함) |
| `npm run build` | 프로덕션 빌드 생성 |
| `npm run start` | 프로덕션 빌드 로컬 실행 |
| `npm run lint` | ESLint 코드 검사 |
| `npm test` | 전체 테스트 1회 실행 |
| `npm run test:watch` | 테스트 감시 모드 |
| `npm run test:rules` | Firestore/Storage 규칙 테스트만 실행 |

---

## 테스트

### 단위 테스트 및 규칙 테스트

Vitest 기반 테스트를 실행합니다. Firebase 에뮬레이터가 실행 중이어야 규칙 테스트가 정상 동작합니다.

```bash
# 전체 테스트 실행
npm test

# 규칙 테스트만 실행
npm run test:rules

# 감시 모드 (파일 변경 시 자동 재실행)
npm run test:watch
```

### E2E 테스트

Playwright 기반 E2E 테스트는 개발 서버와 에뮬레이터가 모두 실행 중인 상태에서 실행합니다.

```bash
npx playwright test
```

---

## 빌드 및 배포

### 프로덕션 빌드 확인

배포 전에 로컬에서 빌드가 성공하는지 확인합니다.

```bash
npm run build
```

### Firebase 전체 배포

```bash
# Firestore 규칙/인덱스 + Storage 규칙 + Functions 한 번에 배포
firebase deploy --only firestore:rules,firestore:indexes,storage,functions
```

Next.js 앱 자체는 Vercel 또는 다른 호스팅 플랫폼에 별도로 배포합니다.

### Vercel 배포 시 환경 변수

Vercel 대시보드의 **Settings > Environment Variables** 에서 `.env.local`의 모든 변수를 동일하게 추가합니다. `FIREBASE_PRIVATE_KEY`는 줄바꿈이 포함된 전체 값을 그대로 붙여넣습니다.

---

## 첫 실행 체크리스트

처음 개발 환경을 구성할 때 순서대로 확인하세요.

- [ ] Node.js 20+ 설치 확인 (`node -v`)
- [ ] Java 11+ 설치 확인 (`java -version`)
- [ ] Firebase CLI 설치 확인 (`firebase --version`)
- [ ] `firebase login` 완료
- [ ] Firebase 콘솔에서 프로젝트 생성
- [ ] Firebase 콘솔에서 웹 앱 등록 및 SDK 설정값 복사
- [ ] Authentication 제공업체 활성화 (Google, 이메일/비밀번호, 익명)
- [ ] Firestore Native 모드 데이터베이스 생성
- [ ] Storage 버킷 생성
- [ ] 서비스 계정 키 JSON 발급
- [ ] `.env.local.example` 복사해서 `.env.local` 생성 및 값 입력
- [ ] `npm install` 완료
- [ ] `cd functions && npm install && npm run build && cd ..` 완료
- [ ] `firebase use --add` 로 프로젝트 연결
- [ ] `firebase deploy --only firestore:rules,firestore:indexes,storage` 완료
- [ ] `firebase emulators:start` 로 에뮬레이터 정상 실행 확인
- [ ] `npm run dev` 로 개발 서버 정상 실행 확인

---

## 배포 전 체크리스트

프로덕션 배포 전에 반드시 확인하세요.

- [ ] `npm run build` 빌드 오류 없음
- [ ] `npm run lint` 린트 오류 없음
- [ ] `npm test` 전체 테스트 통과
- [ ] `npm run test:rules` 규칙 테스트 통과
- [ ] Firestore 규칙이 최신 상태로 배포됨
- [ ] Storage 규칙이 최신 상태로 배포됨
- [ ] 프로덕션 OpenAI 키 설정 완료 (방법 A: `functions/.env` 파일 생성 후 `.gitignore` 추가, 또는 방법 B: Secret Manager + 코드 수정)
- [ ] Vercel(또는 호스팅 플랫폼) 환경 변수 전체 설정됨
- [ ] `.env.local` 및 서비스 계정 JSON 파일이 `.gitignore`에 포함됨
- [ ] 실제 Firebase 프로젝트에서 Authentication, Firestore, Storage 정상 동작 확인

---

## 트러블슈팅

### 에뮬레이터가 시작되지 않는 경우

**증상**: `firebase emulators:start` 실행 시 오류 발생

**원인 및 해결**:
- Java가 설치되지 않았거나 버전이 낮습니다. `java -version` 으로 확인 후 Java 11 이상 설치
- 포트가 이미 사용 중입니다. `netstat -ano | findstr :8080` (Windows) 으로 점유 프로세스 확인 후 종료

### `FIREBASE_PRIVATE_KEY` 관련 오류

**증상**: `Error: Failed to parse private key` 또는 Admin SDK 초기화 실패

**원인 및 해결**:
- `.env.local`에서 `FIREBASE_PRIVATE_KEY` 값이 큰따옴표로 감싸져 있는지 확인
- 값 안의 `\n`이 실제 줄바꿈으로 변환되지 않았는지 확인. 코드에서 `process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')` 처리가 필요할 수 있습니다

### `next build` 실패: 모듈을 찾을 수 없는 경우

**증상**: `Module not found: Can't resolve '...'`

**원인 및 해결**:
- `npm install` 을 다시 실행합니다
- `node_modules` 폴더를 삭제하고 `npm install` 재실행: `rm -rf node_modules && npm install`

### Firestore 권한 오류

**증상**: `Missing or insufficient permissions`

**원인 및 해결**:
- 에뮬레이터 사용 중이라면 앱이 에뮬레이터에 연결되어 있는지 확인합니다. `NEXT_PUBLIC_FIREBASE_PROJECT_ID`가 에뮬레이터 프로젝트 ID와 일치해야 합니다
- 프로덕션이라면 `firebase deploy --only firestore:rules` 로 최신 규칙을 배포합니다
- 로그인 상태를 확인합니다. 익명 사용자는 읽기 전용입니다

### Google 로그인이 작동하지 않는 경우

**증상**: Google 로그인 팝업이 열리지 않거나 오류 발생

**원인 및 해결**:
- Firebase 콘솔 > Authentication > Sign-in method 에서 Google 제공업체가 활성화되어 있는지 확인
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` 값이 정확한지 확인
- 에뮬레이터 환경에서는 Google 로그인 대신 이메일/비밀번호 또는 익명 로그인을 사용하는 것이 더 간편합니다

### Functions 배포 실패

**증상**: `Error: HTTP Error: 400, Billing account for project is not found`

**원인 및 해결**:
- Firebase 프로젝트가 Blaze(종량제) 요금제가 아닙니다. Firebase 콘솔 좌측 하단에서 요금제를 업그레이드합니다

### `npm run test:rules` 실패

**증상**: 규칙 테스트 실행 시 연결 오류

**원인 및 해결**:
- Firebase 에뮬레이터가 실행 중이어야 합니다. `firebase emulators:start` 를 먼저 실행하세요

---

## 보안 주의사항

**아래 파일들은 절대 Git 저장소에 커밋하지 마세요.**

- `.env.local` (Firebase SDK 설정, Admin SDK 키, OpenAI API 키 포함)
- Firebase 서비스 계정 JSON 파일 (예: `serviceAccountKey.json`)
- `*.local` 패턴의 모든 파일

이 파일들은 `.gitignore`에 이미 포함되어 있어야 합니다. 커밋 전에 `git status` 로 반드시 확인하세요.

`NEXT_PUBLIC_` 접두사가 붙은 변수는 브라우저 번들에 포함되어 누구나 볼 수 있습니다. Firebase 웹 SDK 설정값은 공개되어도 괜찮지만, `OPENAI_API_KEY`나 `FIREBASE_PRIVATE_KEY` 같은 서버 전용 키는 절대 `NEXT_PUBLIC_`을 붙이지 마세요.

프로덕션 환경의 OpenAI API 키는 `.env.local`에 넣지 않습니다. 현재 코드(`functions/src/openai.ts`)는 `process.env.OPENAI_API_KEY`를 읽으므로, 배포된 Functions에는 `functions/.env` 파일로 키를 주입하세요 (절대 Git에 커밋 금지). 더 강한 보안이 필요하다면 Firebase Secret Manager로 마이그레이션할 수 있지만, 이 경우 Functions 코드에서 `secrets` 옵션 선언이 추가로 필요합니다. 자세한 내용은 [Cloud Functions 설정](#cloud-functions-설정) 섹션을 참고하세요.

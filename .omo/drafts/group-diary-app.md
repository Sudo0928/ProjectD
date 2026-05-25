# Draft: 그룹 다이어리 앱 (Group Photo Diary)

## App Concept
- 매일 AI가 자동 생성한 주제(theme)로 그룹 멤버가 사진 1장을 찍어 업로드
- 그룹 내 Yes/No 투표로 과반수(>50%) 넘으면 인증 성공, 동점(=50%)은 실패
- 그룹별 주제 기능 On/Off 가능 (Off 시 그룹장이 자유주제+투표 모드 또는 순수 공유 모드 선택)
- 4개국어 지원 (ko/en/ja/zh-CN)

## Technical Stack (확정)
- **Frontend**: Next.js 16.2 (App Router) + React 19
- **Styling**: Tailwind CSS v4
- **Language**: TypeScript
- **Backend**: Firebase
  - **DB**: Firestore (Native mode)
  - **Storage**: Cloud Storage for Firebase
  - **Auth**: Firebase Auth (Google + Email/Password + Apple + Anonymous)
- **AI**: OpenAI GPT-4o-mini (주제 생성)
- **i18n**: next-intl (Next.js 16 App Router 호환)
- **Test**: Vitest (유닛/통합) + Playwright (E2E, 구현 후 테스트)
- **Deploy**: PWA (next-pwa 또는 직접 manifest+service worker)

## Confirmed Decisions (전체)

### 1. 인증 (Auth)
- Google 소셜 로그인
- 이메일 + 비밀번호
- Apple 소셜 로그인
- 익명 로그인 (읽기·개인 연습 전용, 그룹 생성·가입 불가)

### 2. 그룹 관리
- 그룹 생성자 = 관리자 (다른 멤버에게 양도 가능)
- 그룹 최대 인원: **10명** (소규모 친밀 그룹)
- 1인당 최대 그룹 수: **5개**
- 가입 방식: 초대코드 + 초대링크 (둘 다 허용)
- 멤버 강퇴 가능 (관리자만)
- 멤버 자진 탈퇴 가능

### 3. 주제 (Theme)
- 출제: OpenAI GPT-4o-mini 자동 생성
- 생성 시점: 그룹 타임존 기준 매일 00:00
- 다국어 동시 생성 (ko/en/ja/zh-CN 4개 버전 1회 호출로)
- 주제 기능 ON/OFF: 그룹별 + 날짜별 설정 (그룹장만 변경)
- OFF 모드 분기 (그룹장이 선택, 매일 변경 가능):
  - **자유주제 + 투표 유지**: 자유 사진 1장 + Yes/No 투표 시스템 유지
  - **순수 공유**: 자유 사진, 투표 개념 없음

### 4. 사진 (Photo)
- 인당 1장만 업로드
- 업로드 즉시 그룹 멤버에게 공개
- 마감 전까지 수정/교체 가능
- 자기 업로드 사진 마감 전 삭제 가능
- 캡션/설명 텍스트 허용 (선택적)
- 파일 크기 제한: 5MB (Firebase 비용 + 모바일 업로드 속도 고려, 자동 압축)

### 5. 투표 (Vote)
- Yes/No 찬반 투표
- 자기 사진에 투표 불가
- 투표 변경 허용 (마감 전까지)
- 마감 후 결과 공개 (Yes > No → 인증 성공, 동점/Yes < No → 실패)
- 미참여 멤버는 투표 권한 없음 ("내가 안했으면 남 것도 평가 못한다" 원칙)

### 6. 시간 정책
- 그룹 타임존 기준 매일 00:00 주제 갱신
- 업로드 마감: 당일 23:59
- 투표 마감: 익일(다음날) 23:59
- 그룹 생성 시 타임존 선택 (기본값: 사용자 디바이스 타임존)

### 7. 미참여 처리 (MVP 단순화 — 표시 없음)
- 미참여 멤버는 해당 일자 투표 권한 없음 (권한 차단만, 별도 표시 UI 없음)
- "미참여" 표시는 MVP에서 제거 — 데이터 저장도 안 함 (Metis 권고)

### 8. 다국어 (i18n)
- 지원 언어: 한국어(ko), 영어(en), 일본어(ja), 중국어 간체(zh-CN)
- 기본값: 디바이스 언어 자동 감지 → 미지원 시 영어 fallback
- 사용자가 수동 변경 가능 (설정에 저장)
- AI 주제도 4개 언어 동시 생성/저장

## Scope (MVP)

### INCLUDE (코어)
- 회원가입/로그인 (4가지 Auth)
- 그룹 생성/가입/탈퇴/관리
- AI 일일 주제 생성 (4개국어)
- 주제 On/Off 토글 (그룹장)
- 사진 업로드 (1장, 캡션 포함)
- Yes/No 투표
- 인증 결과 표시 (성공/실패)
- 다국어 UI (4개국어)
- PWA 설치 가능

### EXCLUDE (MVP 제외, 추후 검토)
- 댓글 / 좋아요 / 리액션
- 통계 / 히스토리 / 캘린더 뷰
- 프로필 상세 (이름/아바타 기본만)
- 푸시 알림 (FCM)
- 검색 기능
- 신고/차단 기능
- 결제 / 프리미엄
- 다크 모드 (MVP 절대 제외 — Tailwind 라이트 톤 고정)

## Technical Decisions (Metis 검증 후 확정)

### Firestore 데이터 모델
- `users/{uid}` — 표시명, 이메일, 언어 설정, 생성 그룹 수
- `groups/{groupId}` — 이름, 관리자UID, 멤버UID[], 타임존(IANA), themeEnabled(bool), 초대코드, memberCount
- `groups/{groupId}/days/{date}` — 주제(다국어 4개), `mode: 'theme' | 'free-with-vote' | 'free-no-vote'`, uploadDeadline, voteDeadline
- `groups/{groupId}/days/{date}/photos/{userId}` — storageURL, caption, yesCount(denormalized), noCount(denormalized), uploadedAt, replaceCount
- `groups/{groupId}/days/{date}/photos/{userId}/votes/{voterId}` — value: 'yes' | 'no', votedAt

### 핵심 규칙 (Metis 가드레일 반영)
- **투표 분모**: `Yes / (Yes + No)` — 실제 투표 참여자 기준. 동점(50%) = 실패.
- **OFF 모드 단위**: 날짜별 설정. `days/{date}.mode` 필드로 매일 변경 가능 (그룹장만)
- **미참여 표시**: MVP 제외 (데이터 저장 안 함)
- **사진 EXIF**: 클라이언트에서 자동 제거 (canvas 재인코딩)
- **사진 교체**: 기존 투표 초기화 (yesCount/noCount 리셋, votes 서브컬렉션 삭제)
- **마지막 관리자 탈퇴**: 차단 (양도 강제). UI에 "관리자 양도 후 탈퇴 가능" 안내
- **그룹 타임존**: IANA 문자열 저장 (`Asia/Seoul`, DST 자동 처리)
- **AI 실패 폴백**: 언어별 약 20개 정적 주제 풀, 무작위 선택
- **이메일 가입**: displayName 입력 강제 (Google/Apple은 자동)
- **자기 사진 투표 불가**: Firestore 보안 규칙 + 클라이언트 검증 이중
- **투표 카운터**: `FieldValue.increment()` 원자적 업데이트 (race condition 방지)
- **그룹 가입 동시성**: Firestore 트랜잭션으로 10명 한도 초과 방지
- **사진 업로드**: `uploadBytesResumable` (재시도 + 진행률)
- **사진 압축**: 클라이언트 측 5MB 이하 + EXIF strip (browser-image-compression)

### 아키텍처 가드레일
- Firebase Client SDK는 `"use client"` 컴포넌트/훅에서만 사용
- Firebase Admin SDK는 Cloud Functions / Server Actions에서만
- `lib/firebase/client.ts` 싱글톤 + `lib/firebase/admin.ts` 분리
- OpenAI API 키는 Cloud Functions 환경에만 (Secret Manager), 절대 NEXT_PUBLIC_ 금지
- next-intl 미들웨어가 Firebase 세션 쿠키 검증보다 먼저 실행 (locale 우선)
- Cloud Functions v2 `onSchedule`는 UTC만 지원 → 단일 UTC cron + 그룹별 타임존 분기 fan-out
- Firestore 보안 규칙은 각 기능과 동일 태스크에 작성 (지연 금지)
- 보안 규칙 `get()` 호출 최소화 (멤버십 denormalization)

### 알려진 MVP 제한 (Metis 경고, 수용)
- **알림 없음**: 푸시도 브라우저 알림도 없음 → "매일 앱 열기" 사용자 능동성 필요. 3일 후 참여율 급감 위험 인지함
- **관리자 모더레이션 제한**: 관리자는 자기 사진만 삭제 가능 (타인 사진 삭제 권한 없음). 부적절 콘텐츠 발생 시 멤버 강퇴로 대응
- **다크모드 처리**: 시스템 다크모드 대응 안 함 → Tailwind 기본값 라이트 톤 유지

### 컴포넌트/도구
- 상태관리: React hooks + Firebase 실시간 구독 (`onSnapshot`). Zustand/Redux 불필요
- 폼: react-hook-form + Zod
- 이미지 압축: browser-image-compression
- 타임존: date-fns-tz (IANA 변환)
- PWA: 직접 manifest.json + 최소 service worker (next-pwa는 App Router 호환 이슈 있음)

## Research Findings
- Next.js 16 App Router는 `node_modules/next/dist/docs/` 참조 필수 (AGENTS.md 지시사항)
- next-intl이 App Router에서 가장 권장됨
- Firebase v10+ modular SDK 사용 (tree-shaking)
- Firestore Security Rules로 권한 분리 (관리자 작업, 그룹 멤버십 검증)

## Test Strategy Decision
- **Infrastructure exists**: NO (설정 필요)
- **Automated tests**: YES (구현 후 테스트)
- **Setup**: Vitest (유닛) + Playwright (E2E)
- **Agent-Executed QA**: ALWAYS (모든 태스크 mandatory)
</content>
</invoke>
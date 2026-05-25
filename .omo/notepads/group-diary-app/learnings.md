# Learnings: group-diary-app

## Stack
- Next.js 16.2 (App Router) + React 19 + Tailwind v4 + TypeScript
- Firebase (Firestore + Storage + Auth) + OpenAI GPT-4o-mini
- next-intl for i18n (ko/en/ja/zh-CN)
- Vitest + Playwright + Firebase Emulator

## Key Conventions
- Firebase Client SDK: "use client" ONLY
- Firebase Admin SDK: Cloud Functions / Server Actions ONLY
- All counters: FieldValue.increment() - never read-modify-write
- Photo uploads: uploadBytesResumable only (not uploadBytes)
- Timezones: IANA string (Asia/Seoul), never UTC offset
- No dark mode: color-scheme: light fixed
- No next-pwa: direct manifest.json + sw.js
- OpenAI key: Cloud Functions Secret Manager only (never NEXT_PUBLIC_)

## Architecture
- lib/firebase/client.ts singleton (getApps check)
- lib/firebase/admin.ts singleton (Admin SDK)
- Firestore: users/{uid}, groups/{id}, groups/{id}/days/{date}, .../photos/{userId}, .../votes/{voterId}
- vote denominator: Yes / (Yes + No) - actual voters only
- Tie = FAIL (50/50 is not majority)

## Wave 1 T1 Notes
- Next.js 16 image config should use images.remotePatterns with firebasestorage.googleapis.com and a specific pathname like /v0/b/**.
- Keep OPENAI_API_KEY server-only in .env.local.example; do not add any NEXT_PUBLIC_OPENAI_* key.

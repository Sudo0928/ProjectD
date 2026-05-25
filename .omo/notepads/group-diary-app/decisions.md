# Decisions: group-diary-app

## Confirmed Decisions
- Backend: Firebase (Firestore + Storage + Auth)
- AI: OpenAI GPT-4o-mini (4 languages per call)
- Languages: ko, en, ja, zh-CN
- Auth: Google + Email/Password + Apple + Anonymous (read-only)
- Groups: max 10 members, max 5 groups per user
- Join: invite code + invite link (both)
- Timezone: per-group IANA, daily 00:00 reset
- Upload deadline: same day 23:59
- Vote deadline: next day 23:59
- Photo: 1 per user per day, 5MB, EXIF strip, caption optional
- Vote: Yes/No, no self-vote, denominator=voters, tie=fail
- OFF mode: per-day choice by admin (free+vote OR pure-share)
- Non-participation: MVP excluded (no display)
- Test strategy: tests-after (Vitest + Playwright)
- Group deletion: MVP excluded (not confirmed in interview)

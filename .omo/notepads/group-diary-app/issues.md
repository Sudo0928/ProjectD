# Issues: group-diary-app

## Known Limitations (Accepted)
- No push/browser notifications -> daily ritual requires user habit
- No third-party photo moderation -> admin can only kick members
- No dark mode -> light scheme forced
- Group deletion excluded -> orphaned groups possible (post-MVP)

## Technical Risks (Mitigated)
- Firebase Client SDK in Server Components -> enforced "use client" rule
- next-intl + Firebase Auth middleware composition -> locale-first, auth client-side
- Cloud Functions UTC-only cron -> fan-out pattern with timezone check
- Firestore security rules get() cost -> membership denormalized to arrays

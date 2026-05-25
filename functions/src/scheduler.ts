import { onSchedule } from "firebase-functions/v2/scheduler"
import { getFirestore, Timestamp } from "firebase-admin/firestore"
import { addDays, endOfDay, startOfDay } from "date-fns"
import { formatInTimeZone, fromZonedTime } from "date-fns-tz"

/**
 * dailyThemeScheduler - 30분마다 전체 그룹을 순회하며 각 그룹의 현지 자정에 day 문서를 생성
 */
export const dailyThemeScheduler = onSchedule(
  { schedule: "every 30 minutes", region: "asia-northeast3" },
  async () => {
    const db = getFirestore()
    const now = new Date()

    const groupsSnap = await db.collection("groups").get()

    await Promise.allSettled(
      groupsSnap.docs.map(async (groupDoc) => {
        const group = groupDoc.data()
        const timezone = (group.timezone as string) || "UTC"

        const localTime = formatInTimeZone(now, timezone, "HH:mm")
        const [localHour, localMin] = localTime.split(":").map(Number)

        if (localHour !== 0 || localMin > 29) return

        const todayStr = formatInTimeZone(now, timezone, "yyyy-MM-dd")
        const dayRef = db.doc(`groups/${groupDoc.id}/days/${todayStr}`)

        const daySnap = await dayRef.get()
        if (daySnap.exists) return

        const todayLocal = startOfDay(
          new Date(formatInTimeZone(now, timezone, "yyyy-MM-dd'T'00:00:00")),
        )
        const uploadDeadline = fromZonedTime(endOfDay(todayLocal), timezone)
        const voteDeadline = fromZonedTime(endOfDay(addDays(todayLocal, 1)), timezone)
        const mode = group.themeEnabledDefault ? "theme" : "free-with-vote"

        await dayRef.set({
          date: todayStr,
          mode,
          themes: null,
          themeSource: null,
          uploadDeadline: Timestamp.fromDate(uploadDeadline),
          voteDeadline: Timestamp.fromDate(voteDeadline),
        })
      }),
    )
  },
)

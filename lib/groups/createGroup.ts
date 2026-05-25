import { doc, runTransaction, serverTimestamp } from "firebase/firestore"
import { groupPath, userPath } from "@/lib/db/paths"
import { db } from "@/lib/firebase/client"
import type { GroupDoc } from "@/types/db"

/**
 * generateInviteCode - 그룹 참여에 사용할 6자리 초대 코드를 생성
 */
function generateInviteCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  return Array.from(
    { length: 6 },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join("")
}

/**
 * createGroup - 사용자 그룹 생성 횟수 검증과 그룹 생성을 Firestore 트랜잭션으로 처리
 */
export async function createGroup(
  uid: string,
  name: string,
  timezone: string,
): Promise<string> {
  const newGroupRef = doc(db, groupPath(crypto.randomUUID()))
  const userRef = doc(db, userPath(uid))

  return runTransaction(db, async (tx) => {
    const userSnap = await tx.get(userRef)
    if (!userSnap.exists()) throw new Error("User not found")

    const userData = userSnap.data()
    const createdGroupCount = userData.createdGroupCount ?? 0

    if (createdGroupCount >= 5) {
      throw new Error("MAX_GROUPS_REACHED")
    }

    const inviteCode = generateInviteCode()
    const groupData: Omit<GroupDoc, "id"> = {
      name,
      adminUid: uid,
      memberUids: [uid],
      memberCount: 1,
      timezone,
      themeEnabledDefault: true,
      inviteCode,
      createdAt: serverTimestamp() as GroupDoc["createdAt"],
    }

    tx.set(newGroupRef, groupData)
    tx.update(userRef, { createdGroupCount: createdGroupCount + 1 })

    return newGroupRef.id
  })
}

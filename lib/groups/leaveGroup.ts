import { db } from "@/lib/firebase/client"
import { doc, runTransaction } from "firebase/firestore"
import { groupPath } from "@/lib/db/paths"

/**
 * leaveGroup - 자진 탈퇴
 * - 마지막 관리자는 탈퇴 불가 (양도 후 탈퇴해야 함)
 * - 트랜잭션으로 동시성 보장
 */
export async function leaveGroup(uid: string, groupId: string) {
  const groupRef = doc(db, groupPath(groupId))
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(groupRef)
    if (!snap.exists()) throw new Error('GROUP_NOT_FOUND')
    const data = snap.data()
    if (data.adminUid === uid) throw new Error('LAST_ADMIN_CANNOT_LEAVE')
    const newMembers = (data.memberUids as string[]).filter(u => u !== uid)
    tx.update(groupRef, { memberUids: newMembers, memberCount: newMembers.length })
  })
}

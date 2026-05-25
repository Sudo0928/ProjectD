import { db } from "@/lib/firebase/client"
import { doc, runTransaction } from "firebase/firestore"
import { groupPath } from "@/lib/db/paths"

/**
 * kickMember - 관리자가 멤버를 강퇴
 * - 관리자만 호출 가능 (adminUid 검증)
 * - 자기 자신 강퇴 불가
 * - 트랜잭션으로 동시성 보장
 */
export async function kickMember(adminUid: string, groupId: string, targetUid: string) {
  const groupRef = doc(db, groupPath(groupId))
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(groupRef)
    if (!snap.exists()) throw new Error('GROUP_NOT_FOUND')
    const data = snap.data()
    if (data.adminUid !== adminUid) throw new Error('NOT_ADMIN')
    if (targetUid === adminUid) throw new Error('CANNOT_KICK_SELF')
    const newMembers = (data.memberUids as string[]).filter(u => u !== targetUid)
    tx.update(groupRef, { memberUids: newMembers, memberCount: newMembers.length })
  })
}

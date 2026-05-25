import { db } from "@/lib/firebase/client"
import { doc, runTransaction } from "firebase/firestore"
import { groupPath } from "@/lib/db/paths"

/**
 * transferAdmin - 관리자 권한 양도
 * - 현재 관리자만 호출 가능
 * - 신규 관리자는 반드시 기존 멤버여야 함
 * - 트랜잭션으로 동시성 보장
 */
export async function transferAdmin(currentAdminUid: string, groupId: string, newAdminUid: string) {
  const groupRef = doc(db, groupPath(groupId))
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(groupRef)
    if (!snap.exists()) throw new Error('GROUP_NOT_FOUND')
    const data = snap.data()
    if (data.adminUid !== currentAdminUid) throw new Error('NOT_ADMIN')
    if (!(data.memberUids as string[]).includes(newAdminUid)) throw new Error('NOT_MEMBER')
    tx.update(groupRef, { adminUid: newAdminUid })
  })
}

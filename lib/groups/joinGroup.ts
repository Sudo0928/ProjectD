import { db } from "@/lib/firebase/client"
import {
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  where,
} from "firebase/firestore"
import { groupPath, userPath } from "@/lib/db/paths"

/**
 * joinGroup - 초대 코드로 그룹을 찾고 트랜잭션 안에서 정원/중복 가입을 검증합니다.
 */
export async function joinGroup(uid: string, inviteCode: string): Promise<string> {
  const normalizedCode = inviteCode.toUpperCase()
  const groupsRef = collection(db, "groups")
  const q = query(groupsRef, where("inviteCode", "==", normalizedCode))
  const snap = await getDocs(q)

  if (snap.empty) throw new Error("INVALID_CODE")

  const groupDoc = snap.docs[0]
  const groupRef = doc(db, groupPath(groupDoc.id))
  void userPath(uid)

  return runTransaction(db, async (tx) => {
    const groupSnap = await tx.get(groupRef)
    if (!groupSnap.exists()) throw new Error("GROUP_NOT_FOUND")

    const data = groupSnap.data()
    const memberUids: string[] = data.memberUids ?? []

    if (memberUids.includes(uid)) throw new Error("ALREADY_MEMBER")
    if (data.memberCount >= 10) throw new Error("GROUP_FULL")

    tx.update(groupRef, {
      memberUids: [...memberUids, uid],
      memberCount: data.memberCount + 1,
    })

    return groupDoc.id
  })
}

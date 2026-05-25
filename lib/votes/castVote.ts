import { db } from "@/lib/firebase/client"
import { doc, setDoc, serverTimestamp } from "firebase/firestore"
import { votePath } from "@/lib/db/paths"

/**
 * castVote - 특정 사진에 대해 투표를 생성하거나 변경
 * - 자기 사진에는 투표 불가 (CANNOT_VOTE_OWN 에러)
 * - setDoc으로 upsert: 이미 투표했으면 값 변경
 */
export async function castVote(
  groupId: string,
  date: string,
  photoUserId: string,
  voterId: string,
  value: 'yes' | 'no'
): Promise<void> {
  if (photoUserId === voterId) throw new Error('CANNOT_VOTE_OWN')
  const voteRef = doc(db, votePath(groupId, date, photoUserId, voterId))
  await setDoc(voteRef, { voterId, value, votedAt: serverTimestamp() })
}

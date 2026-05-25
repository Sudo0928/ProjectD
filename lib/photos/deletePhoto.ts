import { dayPath, photoPath } from "@/lib/db/paths"
import { db, storage } from "@/lib/firebase/client"
import { collection, deleteDoc, doc, getDoc, getDocs, writeBatch } from "firebase/firestore"
import { deleteObject, ref } from "firebase/storage"

export async function deletePhoto(groupId: string, date: string, userId: string): Promise<void> {
  const photoRef = doc(db, photoPath(groupId, date, userId))
  const dayRef = doc(db, dayPath(groupId, date))
  const [photoSnap, daySnap] = await Promise.all([getDoc(photoRef), getDoc(dayRef)])

  if (!photoSnap.exists()) throw new Error("PHOTO_NOT_FOUND")
  if (photoSnap.data().userId !== userId) throw new Error("NOT_OWNER")
  if (!daySnap.exists()) throw new Error("DAY_NOT_FOUND")
  if (daySnap.data().uploadDeadline.toMillis() <= Date.now()) throw new Error("UPLOAD_DEADLINE_PASSED")

  const votesRef = collection(db, `${photoPath(groupId, date, userId)}/votes`)
  const votesSnap = await getDocs(votesRef)
  if (votesSnap.size > 0) {
    const batch = writeBatch(db)
    votesSnap.docs.forEach((voteDoc) => batch.delete(voteDoc.ref))
    await batch.commit()
  }

  try {
    await deleteObject(ref(storage, `groups/${groupId}/${date}/${userId}.jpg`))
  } catch {
  }

  await deleteDoc(photoRef)
}

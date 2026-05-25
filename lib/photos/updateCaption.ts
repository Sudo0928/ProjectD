import { dayPath, photoPath } from "@/lib/db/paths"
import { db } from "@/lib/firebase/client"
import { doc, getDoc, updateDoc } from "firebase/firestore"

export async function updateCaption(groupId: string, date: string, userId: string, caption: string): Promise<void> {
  if (caption.length > 200) throw new Error("CAPTION_TOO_LONG")

  const photoRef = doc(db, photoPath(groupId, date, userId))
  const dayRef = doc(db, dayPath(groupId, date))
  const [photoSnap, daySnap] = await Promise.all([getDoc(photoRef), getDoc(dayRef)])

  if (!photoSnap.exists()) throw new Error("PHOTO_NOT_FOUND")
  if (photoSnap.data().userId !== userId) throw new Error("NOT_OWNER")
  if (!daySnap.exists()) throw new Error("DAY_NOT_FOUND")
  if (daySnap.data().uploadDeadline.toMillis() <= Date.now()) throw new Error("UPLOAD_DEADLINE_PASSED")

  await updateDoc(photoRef, { caption: caption.trim() || null })
}

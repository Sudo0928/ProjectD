import { photoPath, dayPath } from "@/lib/db/paths"
import { db, storage } from "@/lib/firebase/client"
import { processForUpload } from "@/lib/image/process"
import { collection, doc, getDocs, increment, runTransaction, serverTimestamp, writeBatch } from "firebase/firestore"
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage"

export async function replacePhoto(
  groupId: string,
  date: string,
  userId: string,
  newFile: File,
  caption: string | null,
  onProgress?: (pct: number) => void
): Promise<string> {
  const blob = await processForUpload(newFile)
  const storageRef = ref(storage, `groups/${groupId}/${date}/${userId}.jpg`)

  const url = await new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, blob, { contentType: "image/jpeg" })

    task.on(
      "state_changed",
      (snapshot) => {
        const pct = (snapshot.bytesTransferred / snapshot.totalBytes) * 100
        onProgress?.(Math.round(pct))
      },
      reject,
      async () => {
        try {
          resolve(await getDownloadURL(task.snapshot.ref))
        } catch (err) {
          reject(err)
        }
      }
    )
  })

  const photoRef = doc(db, photoPath(groupId, date, userId))
  const votesRef = collection(db, `${photoPath(groupId, date, userId)}/votes`)
  const dayRef = doc(db, dayPath(groupId, date))

  const votesSnap = await getDocs(votesRef)
  if (votesSnap.size > 0) {
    const batch = writeBatch(db)
    votesSnap.docs.forEach((voteDoc) => batch.delete(voteDoc.ref))
    await batch.commit()
  }

  await new Promise((resolve) => setTimeout(resolve, 500))

  await runTransaction(db, async (tx) => {
    const [photoSnap, daySnap] = await Promise.all([tx.get(photoRef), tx.get(dayRef)])

    if (!photoSnap.exists()) throw new Error("PHOTO_NOT_FOUND")
    if (photoSnap.data().userId !== userId) throw new Error("NOT_OWNER")
    if (!daySnap.exists()) throw new Error("DAY_NOT_FOUND")
    if (daySnap.data().uploadDeadline.toMillis() <= Date.now()) throw new Error("UPLOAD_DEADLINE_PASSED")

    tx.update(photoRef, {
      storageURL: url,
      caption: caption?.trim() || null,
      yesCount: 0,
      noCount: 0,
      replaceCount: increment(1),
      uploadedAt: serverTimestamp(),
    })
  })

  return url
}

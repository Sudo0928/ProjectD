import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage"
import { doc, setDoc, serverTimestamp } from "firebase/firestore"
import { storage, db } from "@/lib/firebase/client"
import { photoPath } from "@/lib/db/paths"

/**
 * Firebase Storage에 사진을 업로드하고 Firestore photos doc을 생성한다.
 * - uploadBytesResumable: 네트워크 중단 시 재개 가능
 * - 진행률 콜백(onProgress): 0~100 정수
 * - 완료 후 groups/{groupId}/days/{date}/photos/{userId} doc 생성
 */
export function uploadPhoto(
  groupId: string,
  date: string, // YYYY-MM-DD
  userId: string,
  blob: Blob,
  caption: string | null,
  onProgress?: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    const storageRef = ref(storage, `groups/${groupId}/${date}/${userId}.jpg`)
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
          const url = await getDownloadURL(task.snapshot.ref)
          const photoRef = doc(db, photoPath(groupId, date, userId))
          await setDoc(photoRef, {
            userId,
            storageURL: url,
            caption: caption ?? null,
            yesCount: 0,
            noCount: 0,
            uploadedAt: serverTimestamp(),
            replaceCount: 0,
          })
          resolve(url)
        } catch (err) {
          reject(err)
        }
      }
    )
  })
}

import { onDocumentWritten } from "firebase-functions/v2/firestore";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

/**
 * Maintains denormalized yes/no vote counters on a photo document.
 */
export const onVoteWrite = onDocumentWritten(
  "groups/{groupId}/days/{date}/photos/{userId}/votes/{voterId}",
  async (event) => {
    const db = getFirestore();
    const { groupId, date, userId } = event.params;
    const photoRef = db.doc(`groups/${groupId}/days/${date}/photos/${userId}`);

    const before = event.data?.before?.data() as { value?: string } | undefined;
    const after = event.data?.after?.data() as { value?: string } | undefined;

    const beforeValue = before?.value;
    const afterValue = after?.value;

    const yesCountDelta =
      (afterValue === "yes" ? 1 : 0) - (beforeValue === "yes" ? 1 : 0);
    const noCountDelta =
      (afterValue === "no" ? 1 : 0) - (beforeValue === "no" ? 1 : 0);

    if (yesCountDelta === 0 && noCountDelta === 0) {
      return;
    }

    const update: Record<string, FirebaseFirestore.FieldValue> = {};
    if (yesCountDelta !== 0) {
      update.yesCount = FieldValue.increment(yesCountDelta);
    }
    if (noCountDelta !== 0) {
      update.noCount = FieldValue.increment(noCountDelta);
    }

    await photoRef.update(update);
  }
);

import type { User } from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { userPath } from "@/lib/db/paths";
import { db } from "@/lib/firebase/client";
import { DEFAULT_LOCALE, type Locale } from "@/types/locale";

export async function syncUserDoc(user: User, locale?: Locale) {
	const ref = doc(db, userPath(user.uid));

	await setDoc(
		ref,
		{
			uid: user.uid,
			displayName: user.displayName ?? "",
			email: user.email,
			locale: locale ?? DEFAULT_LOCALE,
			isAnonymous: user.isAnonymous,
			createdGroupCount: 0,
			createdAt: serverTimestamp(),
		},
		{ merge: true },
	);
}

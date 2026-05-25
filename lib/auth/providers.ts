"use client"

import {
  GoogleAuthProvider,
  OAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously as firebaseSignInAnonymously,
  signOut as firebaseSignOut,
  updateProfile,
} from "firebase/auth"
import { auth } from "@/lib/firebase/client"

/** Google 소셜 로그인 */
export async function signInWithGoogle() {
  const provider = new GoogleAuthProvider()
  return signInWithPopup(auth, provider)
}

/** Apple 소셜 로그인 */
export async function signInWithApple() {
  const provider = new OAuthProvider("apple.com")
  return signInWithPopup(auth, provider)
}

/** 이메일+비밀번호 회원가입 (displayName 필수) */
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string
) {
  const cred = await createUserWithEmailAndPassword(auth, email, password)
  await updateProfile(cred.user, { displayName })
  return cred
}

/** 이메일+비밀번호 로그인 */
export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password)
}

/** 익명 로그인 */
export async function signInAnon() {
  return firebaseSignInAnonymously(auth)
}

/** 로그아웃 */
export async function signOut() {
  return firebaseSignOut(auth)
}

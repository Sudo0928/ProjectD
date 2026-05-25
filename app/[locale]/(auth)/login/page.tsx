"use client"

import { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import {
  signInWithGoogle,
  signInWithApple,
  signInWithEmail,
  signInAnon,
} from "@/lib/auth/providers"

export default function LoginPage() {
  const t = useTranslations("auth")
  const tCommon = useTranslations("common")
  const router = useRouter()
  const params = useParams()
  const locale = params.locale as string

  const [showEmailForm, setShowEmailForm] = useState(false)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const redirectToGroups = () => router.push(`/${locale}/groups`)

  const handleGoogle = async () => {
    setLoading(true)
    setError(null)
    try {
      await signInWithGoogle()
      redirectToGroups()
    } catch (e) {
      setError(e instanceof Error ? e.message : tCommon("error"))
    } finally {
      setLoading(false)
    }
  }

  const handleApple = async () => {
    setLoading(true)
    setError(null)
    try {
      await signInWithApple()
      redirectToGroups()
    } catch (e) {
      setError(e instanceof Error ? e.message : tCommon("error"))
    } finally {
      setLoading(false)
    }
  }

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await signInWithEmail(email, password)
      redirectToGroups()
    } catch (e) {
      setError(e instanceof Error ? e.message : tCommon("error"))
    } finally {
      setLoading(false)
    }
  }

  const handleAnonymous = async () => {
    setLoading(true)
    setError(null)
    try {
      await signInAnon()
      redirectToGroups()
    } catch (e) {
      setError(e instanceof Error ? e.message : tCommon("error"))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-center">{tCommon("signIn")}</h1>

      {error && (
        <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger text-center">
          {error}
        </p>
      )}

      <Button
        data-testid="signin-google"
        onClick={handleGoogle}
        loading={loading}
        className="w-full"
      >
        {t("signInWithGoogle")}
      </Button>

      <Button
        data-testid="signin-apple"
        onClick={handleApple}
        loading={loading}
        variant="secondary"
        className="w-full"
      >
        {t("signInWithApple")}
      </Button>

      <Button
        data-testid="signin-email"
        onClick={() => setShowEmailForm((prev) => !prev)}
        variant="secondary"
        className="w-full"
      >
        {t("signInWithEmail")}
      </Button>

      {showEmailForm && (
        <form onSubmit={handleEmailSubmit} className="flex flex-col gap-3">
          <Input
            label={t("email")}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          <Input
            label={t("password")}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <Button type="submit" loading={loading} className="w-full">
            {t("signInWithEmail")}
          </Button>
        </form>
      )}

      <Button
        data-testid="signin-anonymous"
        onClick={handleAnonymous}
        loading={loading}
        variant="ghost"
        className="w-full"
      >
        {t("continueAnonymously")}
      </Button>

      <p className="text-center text-sm text-text-muted">
        <Link
          href={`/${locale}/signup`}
          className="text-primary hover:underline"
        >
          {t("signUp")}
        </Link>
      </p>
    </div>
  )
}

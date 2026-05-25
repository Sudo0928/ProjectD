"use client"

import { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { signUpWithEmail } from "@/lib/auth/providers"
import { signUpSchema, type SignUpInput } from "@/schemas/auth"

export default function SignUpPage() {
  const t = useTranslations("auth")
  const tCommon = useTranslations("common")
  const router = useRouter()
  const params = useParams()
  const locale = params.locale as string

  const [firebaseError, setFirebaseError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
  })

  const onSubmit = async (data: SignUpInput) => {
    setFirebaseError(null)
    try {
      await signUpWithEmail(data.email, data.password, data.displayName)
      router.push(`/${locale}/groups`)
    } catch (e) {
      setFirebaseError(e instanceof Error ? e.message : tCommon("error"))
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-center">{t("signUp")}</h1>

      {firebaseError && (
        <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger text-center">
          {firebaseError}
        </p>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Input
          id="email"
          data-testid="email"
          label={t("email")}
          type="email"
          autoComplete="email"
          error={errors.email?.message}
          {...register("email")}
        />

        <Input
          id="password"
          data-testid="password"
          label={t("password")}
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />

        <Input
          id="displayName"
          data-testid="displayName"
          label={t("displayName")}
          error={errors.displayName ? t("displayNameRequired") : undefined}
          {...register("displayName")}
        />

        <Button
          data-testid="submit"
          type="submit"
          loading={isSubmitting}
          className="w-full"
        >
          {t("signUp")}
        </Button>
      </form>

      <p className="text-center text-sm text-text-muted">
        {t("alreadyHaveAccount")}{" "}
        <Link href={`/${locale}/login`} className="text-primary hover:underline">
          {tCommon("signIn")}
        </Link>
      </p>
    </div>
  )
}

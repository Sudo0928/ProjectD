"use client"

import { useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { useAuth } from "@/hooks/useAuth"
import { Button } from "@/components/ui/Button"

interface AnonGuardProps {
  children: React.ReactNode
  onAction?: () => void
}

/**
 * AnonGuard - 익명 사용자의 그룹 생성/가입 시도 시 계정 안내 모달을 표시
 * - isAnonymous 사용자: 모달 표시
 * - 로그인 사용자: onAction 바로 호출
 */
export function AnonGuard({ children, onAction }: AnonGuardProps) {
  const { user } = useAuth()
  const t = useTranslations("auth")
  const tCommon = useTranslations("common")
  const router = useRouter()
  const params = useParams()
  const locale = (params?.locale as string) ?? "en"

  const [open, setOpen] = useState(false)

  const handleClick = () => {
    if (user?.isAnonymous) {
      setOpen(true)
    } else {
      onAction?.()
    }
  }

  return (
    <>
      <div onClick={handleClick}>{children}</div>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
        >
          <div className="mx-4 w-full max-w-sm rounded-2xl bg-surface-elevated p-6 shadow-xl">
            <h2 className="mb-2 text-lg font-semibold">{t("requiresAccount")}</h2>
            <p className="mb-5 text-sm text-text-muted">{t("requiresAccountDesc")}</p>
            <div className="flex gap-2">
              <Button
                variant="primary"
                className="flex-1"
                onClick={() => router.push(`/${locale}/signup`)}
              >
                {t("signUp")}
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => router.push(`/${locale}/login`)}
              >
                {tCommon("signIn")}
              </Button>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {tCommon("cancel")}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

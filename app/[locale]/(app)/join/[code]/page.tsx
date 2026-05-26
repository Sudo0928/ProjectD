"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { useAuth } from "@/hooks/useAuth"
import { joinGroup } from "@/lib/groups/joinGroup"

const joinErrorMessages: Record<string, string> = {
  INVALID_CODE: "유효하지 않은 초대 코드입니다",
  ALREADY_MEMBER: "이미 가입된 그룹입니다",
  GROUP_FULL: "그룹이 가득 찼습니다",
  GROUP_NOT_FOUND: "유효하지 않은 초대 코드입니다",
}

/**
 * InviteLinkPage - 초대 링크 진입 시 인증 상태를 확인한 뒤 자동으로 그룹 가입을 실행합니다.
 */
export default function InviteLinkPage() {
  const router = useRouter()
  const params = useParams()
  const locale = params.locale as string
  const code = params.code as string
  const { user, loading } = useAuth()
  const attemptedRef = useRef(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (loading || attemptedRef.current) return

    if (!user) {
      router.replace(`/${locale}/login?next=/join/${code}`)
      return
    }

    if (user.isAnonymous) {
      void Promise.resolve().then(() => setError("계정이 필요합니다"))
      return
    }

    attemptedRef.current = true

    void joinGroup(user.uid, code)
      .then((groupId) => router.push(`/${locale}/groups/${groupId}`))
      .catch((joinError) => {
        const message = joinError instanceof Error ? joinError.message : "UNKNOWN"
        setError(joinErrorMessages[message] ?? "오류가 발생했습니다")
      })
  }, [code, loading, locale, router, user])

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md p-6 text-center">
        <h1 className="mb-2 text-2xl font-semibold">그룹 참여</h1>
        {error ? (
          <div className="space-y-4">
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
            <Button onClick={() => router.push(`/${locale}/groups/join`)} className="w-full">
              초대 코드 다시 입력
            </Button>
          </div>
        ) : (
          <p className="text-sm text-text-muted">초대 코드로 그룹에 참여하는 중입니다...</p>
        )}
      </Card>
    </main>
  )
}

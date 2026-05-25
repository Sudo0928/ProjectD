"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { AnonGuard } from "@/components/auth/AnonGuard"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { useAuth } from "@/hooks/useAuth"
import { joinGroup } from "@/lib/groups/joinGroup"
import { groupJoinSchema, type GroupJoinInput } from "@/schemas/group"

const joinErrorMessages: Record<string, string> = {
  INVALID_CODE: "유효하지 않은 초대 코드입니다",
  ALREADY_MEMBER: "이미 가입된 그룹입니다",
  GROUP_FULL: "그룹이 가득 찼습니다",
  GROUP_NOT_FOUND: "유효하지 않은 초대 코드입니다",
}

/**
 * JoinGroupPage - 초대 코드 입력으로 인증된 사용자만 그룹에 가입시킵니다.
 */
export default function JoinGroupPage() {
  const router = useRouter()
  const params = useParams()
  const locale = params.locale as string
  const { user, loading } = useAuth()
  const [joinError, setJoinError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GroupJoinInput>({
    resolver: zodResolver(groupJoinSchema),
  })

  const onSubmit = async (data: GroupJoinInput) => {
    setJoinError(null)

    if (loading) return

    if (!user) {
      router.push(`/${locale}/login?next=/groups/join`)
      return
    }

    if (user.isAnonymous) {
      setJoinError("계정이 필요합니다")
      return
    }

    try {
      const groupId = await joinGroup(user.uid, data.inviteCode)
      router.push(`/${locale}/groups/${groupId}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : "UNKNOWN"
      setJoinError(joinErrorMessages[message] ?? "오류가 발생했습니다")
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <Card className="w-full max-w-md p-6">
        <div className="mb-6 space-y-2 text-center">
          <h1 className="text-2xl font-semibold">그룹 참여</h1>
          <p className="text-sm text-text-muted">초대 코드를 입력해 그룹에 참여하세요.</p>
        </div>

        {joinError && (
          <p className="mb-4 rounded-md bg-danger/10 px-3 py-2 text-center text-sm text-danger">
            {joinError}
          </p>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Input
            id="invite-code"
            data-testid="invite-code"
            label="초대 코드"
            autoComplete="off"
            inputMode="text"
            error={errors.inviteCode?.message}
            {...register("inviteCode")}
          />

          <AnonGuard onAction={handleSubmit(onSubmit)}>
            <Button
              data-testid="join"
              type="button"
              loading={isSubmitting || loading}
              className="w-full"
            >
              그룹 참여
            </Button>
          </AnonGuard>
        </form>
      </Card>
    </main>
  )
}

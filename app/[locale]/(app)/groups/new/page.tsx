"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useParams, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { AnonGuard } from "@/components/auth/AnonGuard"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { useAuth } from "@/hooks/useAuth"
import { createGroup } from "@/lib/groups/createGroup"
import { groupCreateSchema, type GroupCreateInput } from "@/schemas/group"

/**
 * NewGroupPage - 이름과 시간대를 입력받아 새 그룹을 생성
 */
export default function NewGroupPage() {
  const router = useRouter()
  const params = useParams()
  const locale = (params.locale as string) ?? "ko"
  const tCommon = useTranslations("common")
  const tAuth = useTranslations("auth")
  const tGroups = useTranslations("groups")
  const { user, loading: authLoading } = useAuth()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const timezoneOptions = useMemo(() => Intl.supportedValuesOf("timeZone"), [])
  const defaultTimezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    [],
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GroupCreateInput>({
    resolver: zodResolver(groupCreateSchema),
    defaultValues: {
      name: "",
      timezone: defaultTimezone,
    },
  })

  /**
   * submitGroup - 인증 사용자 검증 후 createGroup 트랜잭션을 호출
   */
  const submitGroup = handleSubmit(async (values) => {
    setSubmitError(null)

    if (!user || user.isAnonymous) {
      setSubmitError(tAuth("requiresAccount"))
      return
    }

    try {
      const newGroupId = await createGroup(user.uid, values.name, values.timezone)
      router.push(`/${locale}/groups/${newGroupId}`)
    } catch (error) {
      if (error instanceof Error && error.message === "MAX_GROUPS_REACHED") {
        setSubmitError("최대 5개 그룹까지 생성 가능합니다")
        return
      }

      setSubmitError(error instanceof Error ? error.message : tCommon("error"))
    }
  })

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6">
      <div className="space-y-2 text-center">
        <p className="text-sm font-medium text-text-muted">{tGroups("myGroups")}</p>
        <h1 className="text-2xl font-semibold text-text">{tGroups("createGroup")}</h1>
      </div>

      <Card className="p-5">
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => event.preventDefault()}
        >
          <Input
            data-testid="group-name"
            label={tGroups("groupName")}
            placeholder={tGroups("groupName")}
            error={errors.name?.message}
            autoComplete="off"
            {...register("name")}
          />

          <label className="flex flex-col gap-1 text-sm font-medium text-text">
            {tGroups("timezone")}
            <select
              data-testid="timezone"
              className="h-10 w-full rounded-input border border-border bg-surface px-3 text-sm text-text focus:outline-none focus:ring-2 focus:ring-primary"
              aria-invalid={errors.timezone ? true : undefined}
              {...register("timezone")}
            >
              {timezoneOptions.map((timezone) => (
                <option key={timezone} value={timezone}>
                  {timezone}
                </option>
              ))}
            </select>
          </label>
          {errors.timezone?.message && (
            <p className="text-xs text-danger">{errors.timezone.message}</p>
          )}

          {submitError && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
              {submitError}
            </p>
          )}

          <AnonGuard onAction={submitGroup}>
            <Button
              data-testid="create-group"
              type="button"
              loading={isSubmitting || authLoading}
              className="w-full"
            >
              {tCommon("create")}
            </Button>
          </AnonGuard>
        </form>
      </Card>
    </main>
  )
}

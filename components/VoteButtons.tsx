"use client"
import { useState } from "react"
import { castVote } from "@/lib/votes/castVote"
import { Button } from "@/components/ui/Button"
import { useTranslations } from "next-intl"

interface VoteButtonsProps {
  groupId: string
  date: string
  photoUserId: string
  currentUserId: string
  /** 현재 사용자가 오늘 사진을 업로드했는지 여부 */
  hasUploaded: boolean
  /** 현재 사용자의 기존 투표 값 */
  currentVote: 'yes' | 'no' | null
  /** 투표 마감 여부 - true면 버튼 숨김 (ResultBadge로 대체) */
  isDeadlinePassed: boolean
}

/**
 * VoteButtons - Yes/No 투표 버튼 컴포넌트
 * - 자기 사진: 버튼 비활성화 + 안내 문구
 * - 미업로드 멤버: 버튼 비활성화 + 안내 문구
 * - 마감 후: 버튼 숨김 (null 반환, ResultBadge가 대체)
 * - 낙관적 업데이트: 즉시 UI 반영, 오류 시 롤백
 */
export function VoteButtons({
  groupId,
  date,
  photoUserId,
  currentUserId,
  hasUploaded,
  currentVote,
  isDeadlinePassed,
}: VoteButtonsProps) {
  const t = useTranslations("today")
  const [optimisticVote, setOptimisticVote] = useState<'yes' | 'no' | null>(currentVote)
  const [loading, setLoading] = useState(false)

  const isSelf = photoUserId === currentUserId
  const canVote = !isSelf && hasUploaded && !isDeadlinePassed

  /**
   * handleVote - 투표 처리 (낙관적 업데이트 + 오류 시 롤백)
   */
  async function handleVote(value: 'yes' | 'no') {
    if (!canVote || loading) return
    setLoading(true)
    setOptimisticVote(value) // 낙관적 업데이트: 즉시 UI 반영
    try {
      await castVote(groupId, date, photoUserId, currentUserId, value)
    } catch {
      setOptimisticVote(currentVote) // 오류 시 이전 상태로 롤백
    } finally {
      setLoading(false)
    }
  }

  // 마감 후: 버튼 숨김 (T27 ResultBadge가 결과 표시)
  if (isDeadlinePassed) return null

  return (
    <div className="flex gap-2 p-2">
      {isSelf ? (
        <p className="text-xs text-[--color-text-muted]">{t("ownPhoto")}</p>
      ) : !hasUploaded ? (
        <p className="text-xs text-[--color-text-muted]">{t("uploadFirst")}</p>
      ) : (
        <>
          <Button
            variant={optimisticVote === 'yes' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => handleVote('yes')}
            disabled={loading}
            data-testid="vote-yes"
          >
            👍 {t("voteYes")}
          </Button>
          <Button
            variant={optimisticVote === 'no' ? 'danger' : 'secondary'}
            size="sm"
            onClick={() => handleVote('no')}
            disabled={loading}
            data-testid="vote-no"
          >
            👎 {t("voteNo")}
          </Button>
        </>
      )}
    </div>
  )
}

import { useTranslations } from "next-intl";
import { computeResult } from "@/lib/votes/computeResult";
import type { DayMode } from "@/types/db";

interface ResultBadgeProps {
  yesCount: number;
  noCount: number;
  mode: DayMode;
  isDeadlinePassed: boolean;
}

/**
 * ResultBadge - 마감 후 인증 결과 라벨 (성공/실패)
 *  - isDeadlinePassed=false → null (VoteButtons 영역이 대신 표시)
 *  - mode === 'free-no-vote' → null (투표 없는 모드는 라벨 없음)
 *  - yes > no → ✅ 인증 성공 (success 색)
 *  - yes === no → ❌ 동점 - 실패 (danger 색)
 *  - yes < no → ❌ 실패 (danger 색)
 *
 *  비율(%) 표시는 의도적으로 제외 (binary 결과만 노출)
 */
export function ResultBadge({
  yesCount,
  noCount,
  mode,
  isDeadlinePassed,
}: ResultBadgeProps) {
  const t = useTranslations("today");

  // 마감 전: VoteButtons가 노출되어야 하므로 라벨 미표시
  if (!isDeadlinePassed) return null;

  // 투표 없는 모드: 결과 라벨 자체가 의미 없음
  if (mode === "free-no-vote") return null;

  const result = computeResult(yesCount, noCount);

  if (result === "success") {
    return (
      <div className="inline-flex items-center gap-1 px-2 py-1 rounded-button bg-success/10 text-success text-xs font-medium">
        <span aria-hidden="true">✅</span>
        <span>{t("certified")}</span>
      </div>
    );
  }

  const label = result === "fail-tie" ? t("tie") : t("failed");

  return (
    <div className="inline-flex items-center gap-1 px-2 py-1 rounded-button bg-danger/10 text-danger text-xs font-medium">
      <span aria-hidden="true">❌</span>
      <span>{label}</span>
    </div>
  );
}

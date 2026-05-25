/**
 * 투표 결과 타입
 * - success: yes > no (인증 성공)
 * - fail-lose: yes < no (반대 다수로 실패)
 * - fail-tie: yes === no (동점, 0/0 포함 → 실패 정책)
 * - no-contest: (사용처 예약) 투표 없는 모드용 placeholder
 */
export type VoteResult = "success" | "fail-lose" | "fail-tie" | "no-contest";

/**
 * computeResult - yes/no 카운트를 결과 라벨로 변환하는 순수 함수
 * @param yesCount Yes 표 수 (>= 0)
 * @param noCount No 표 수 (>= 0)
 * @returns VoteResult
 *
 * 규칙:
 *  - yes > no → success
 *  - yes === no → fail-tie (0/0 동점 포함, 사용자 정책: 동점 = 실패)
 *  - yes < no → fail-lose
 */
export function computeResult(yesCount: number, noCount: number): VoteResult {
  if (yesCount > noCount) return "success";
  if (yesCount === noCount) return "fail-tie";
  return "fail-lose";
}

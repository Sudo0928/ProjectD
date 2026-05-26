/**
 * GroupPageLoading - 그룹 상세 페이지 Suspense fallback
 * - Server Component (use client 불필요) - 정적 마크업만
 * - Next.js App Router가 페이지 진입 시 자동으로 표시
 * - aria-live="polite"로 스크린리더에 비차단 알림
 */
export default function GroupPageLoading() {
	return (
		<div
			data-testid="group-loading"
			role="status"
			aria-live="polite"
			className="flex min-h-[50vh] items-center justify-center"
		>
			<span aria-hidden="true" className="animate-spin text-4xl text-text-muted">
				⟳
			</span>
			<span className="sr-only">Loading…</span>
		</div>
	);
}

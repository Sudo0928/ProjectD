"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";

/**
 * GroupPageError - 그룹 상세 페이지 전용 에러 바운더리
 * - 전역 error.tsx보다 더 가까이서 catch → 그룹 화면만 fallback, 상단 헤더는 유지
 * - reset(): 그룹 세그먼트만 재시도 (성공 시 group page로 복귀)
 * - 그룹 접근 권한 실패/네트워크 오류 등 모든 throw를 흡수
 */
export default function GroupPageError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	const t = useTranslations("errors");

	useEffect(() => {
		if (process.env.NODE_ENV !== "production") {
			// eslint-disable-next-line no-console
			console.error("[GroupPageError]", error.digest, error.message);
		}
	}, [error]);

	return (
		<div
			data-testid="group-error"
			className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center"
		>
			<div aria-hidden="true" className="text-4xl">
				⚠️
			</div>
			<h2 className="text-lg font-semibold text-text">{t("title")}</h2>
			<p className="text-sm text-text-muted">{t("description")}</p>
			<div className="flex gap-2">
				<Button onClick={reset} variant="primary" size="md">
					{t("retry")}
				</Button>
				<Link href="/groups">
					<Button variant="secondary" size="md">
						{t("backToGroups")}
					</Button>
				</Link>
			</div>
		</div>
	);
}

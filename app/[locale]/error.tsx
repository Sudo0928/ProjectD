"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";

/**
 * GlobalError - locale 루트 전역 에러 바운더리
 * - Next.js App Router는 page/layout에서 throw된 에러를 가장 가까운 error.tsx로 위임
 * - "use client" 필수 (React error boundary는 클라이언트 컴포넌트로 동작)
 * - error.digest는 서버 측 로그 상관관계 식별자 (raw stack 노출 금지)
 * - reset(): 동일 세그먼트를 다시 렌더 시도 (재시도 버튼)
 */
export default function GlobalError({
	error,
	reset,
}: {
	error: Error & { digest?: string };
	reset: () => void;
}) {
	const t = useTranslations("errors");

	useEffect(() => {
		// 프로덕션에서는 Sentry 등 에러 리포팅 서비스로 전송 (현재는 미연동)
		// digest를 키로 서버 로그와 매칭. raw error.message는 사용자에게 노출하지 않음
		if (process.env.NODE_ENV !== "production") {
			// 개발 환경에서만 디버깅용 출력
			// eslint-disable-next-line no-console
			console.error("[GlobalError]", error.digest, error.message);
		}
	}, [error]);

	return (
		<div
			data-testid="global-error"
			className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center"
		>
			<div aria-hidden="true" className="text-4xl">
				⚠️
			</div>
			<h2 className="text-lg font-semibold text-text">{t("title")}</h2>
			<p className="text-sm text-text-muted">{t("description")}</p>
			<Button onClick={reset} variant="primary" size="md">
				{t("retry")}
			</Button>
		</div>
	);
}

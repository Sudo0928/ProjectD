import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";

/**
 * GroupNotFound - notFound() 호출 시 표시되는 fallback
 * - Next.js App Router는 notFound() 또는 404 응답을 가장 가까운 not-found.tsx에 위임
 * - Link는 @/i18n/navigation의 typed Link 사용 (현재 locale prefix 자동 유지)
 * - Server Component로 유지 (useTranslations는 서버에서 동작)
 */
export default function GroupNotFound() {
	const t = useTranslations("errors");

	return (
		<div
			data-testid="group-not-found"
			className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center"
		>
			<div aria-hidden="true" className="text-4xl">
				🔍
			</div>
			<h2 className="text-lg font-semibold text-text">{t("groupNotFound")}</h2>
			<p className="text-sm text-text-muted">{t("groupNotFoundDesc")}</p>
			<Link href="/groups">
				<Button variant="primary" size="md">
					{t("backToGroups")}
				</Button>
			</Link>
		</div>
	);
}

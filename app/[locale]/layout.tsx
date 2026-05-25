import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { AuthProvider } from "@/components/AuthProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { routing } from "@/i18n/routing";
import type { Locale } from "@/types/locale";

export function generateStaticParams() {
	return routing.locales.map((locale) => ({ locale }));
}

/**
 * LocaleLayout
 * - locale 검증 후 NextIntlClientProvider로 children 래핑
 * - 모바일 PWA 헤더(sticky)에 LanguageSwitcher 마운트
 * - locale은 server에서 받아 prop으로 내려 hydration mismatch 방지
 */
export default async function LocaleLayout({
	children,
	params,
}: Readonly<{
	children: React.ReactNode;
	params: Promise<{ locale: string }>;
}>) {
	const { locale } = await params;

	if (!hasLocale(routing.locales, locale)) {
		notFound();
	}

	setRequestLocale(locale);
	const currentLocale = locale as Locale;
	const messages = await getMessages();

	return (
		<NextIntlClientProvider locale={locale} messages={messages}>
			<AuthProvider locale={currentLocale}>
				<header
					data-testid="app-header"
					className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-surface/95 px-4 py-2 backdrop-blur"
				>
					<span className="text-sm font-semibold tracking-tight text-text">
						{messages.common?.appName ?? "Group Diary"}
					</span>
					<LanguageSwitcher currentLocale={currentLocale} />
				</header>
				{children}
			</AuthProvider>
		</NextIntlClientProvider>
	);
}

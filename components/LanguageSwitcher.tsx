"use client";

import { useEffect, useState, useTransition } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, updateDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase/client";
import { userPath } from "@/lib/db/paths";
import { LOCALES, type Locale } from "@/types/locale";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * 4개 언어 표시명 (각 언어로 자기 자신 표기 - autoglot 관례)
 */
const LOCALE_LABELS: Record<Locale, string> = {
  ko: "한국어",
  en: "English",
  ja: "日本語",
  "zh-CN": "中文",
};

interface LanguageSwitcherProps {
  currentLocale: Locale;
}

/**
 * LanguageSwitcher
 * - next-intl typed router로 locale prefix만 교체 (전체 reload 없음)
 * - 로그인 사용자(non-anonymous): users/{uid}.locale 업데이트 (best-effort)
 * - 비로그인/익명: NEXT_LOCALE cookie 저장 (1년)
 *
 * AuthProvider가 별도 존재하지 않으므로 onAuthStateChanged를 직접 구독한다.
 */
export function LanguageSwitcher({ currentLocale }: LanguageSwitcherProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [isPending, startTransition] = useTransition();

  // firebase auth 상태 추적 (T10 AuthProvider 부재 시 안전 폴백)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  /**
   * 언어 전환 핸들러
   * - 동일 locale 클릭 시 no-op
   * - 로그인(비익명) 사용자: Firestore users/{uid}.locale 업데이트 (실패해도 라우팅은 진행)
   * - 그 외: NEXT_LOCALE cookie 저장 (next-intl middleware가 다음 SSR에서 인식)
   * - router.replace로 prefix 교체 → 전체 reload 없이 메시지 재로드
   */
  async function handleLocaleChange(newLocale: Locale) {
    if (newLocale === currentLocale || isPending) return;

    if (user && !user.isAnonymous) {
      try {
        await updateDoc(doc(db, userPath(user.uid)), { locale: newLocale });
      } catch (err) {
        // DB 실패는 무시하고 클라이언트 라우팅은 진행 (UX 우선)
        console.error("[LanguageSwitcher] updateDoc failed:", err);
      }
    } else {
      document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;
    }

    startTransition(() => {
      router.replace(pathname, { locale: newLocale });
    });
  }

  return (
    <div
      data-testid="lang-switcher"
      role="group"
      aria-label="Language"
      className="inline-flex items-center gap-1 rounded-button bg-secondary p-1"
    >
      {LOCALES.map((locale) => {
        const isActive = locale === currentLocale;
        return (
          <button
            key={locale}
            type="button"
            data-testid={`lang-option-${locale}`}
            onClick={() => handleLocaleChange(locale)}
            disabled={isPending}
            aria-pressed={isActive}
            aria-current={isActive ? "true" : undefined}
            className={cn(
              "rounded-button px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:opacity-50",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-text-muted hover:bg-secondary-hover hover:text-text"
            )}
          >
            {LOCALE_LABELS[locale]}
          </button>
        );
      })}
    </div>
  );
}

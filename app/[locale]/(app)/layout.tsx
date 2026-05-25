"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useAuthContext } from "@/components/AuthProvider";
import { Button } from "@/components/ui/Button";
import { signOut } from "@/lib/auth/providers";

/**
 * AppLayout
 * - (app) route group: 인증된 사용자 전용 영역 가드
 * - loading 동안 스피너, 비로그인 시 /login redirect
 * - 상위 LocaleLayout이 이미 sticky 헤더(앱명 + LanguageSwitcher)를 제공하므로
 *   여기서는 그 헤더 아래 액션 바(로그아웃)와 메인 컨텐츠만 추가한다 (중복 방지)
 */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuthContext();
  const router = useRouter();
  const tCommon = useTranslations("common");

  // 비로그인 → /login 으로 리다이렉트 (다른 종속 효과와 분리)
  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  // 로그아웃 핸들러 - Firebase signOut 후 onAuthStateChanged가 user=null 트리거 → 위 effect가 리다이렉트 처리
  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (err) {
      console.error("[AppLayout] signOut failed:", err);
    }
  };

  if (loading) {
    return (
      <div
        data-testid="app-loading"
        className="flex min-h-[calc(100vh-3rem)] items-center justify-center text-sm text-text-muted"
      >
        {tCommon("loading")}
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-md">
      <div className="flex items-center justify-end border-b border-border bg-surface px-4 py-2">
        <Button
          data-testid="signout-button"
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
        >
          {tCommon("signOut")}
        </Button>
      </div>
      <main className="p-4">{children}</main>
    </div>
  );
}

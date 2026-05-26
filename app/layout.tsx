import type { Metadata, Viewport } from "next";
import { getLocale } from "next-intl/server";
import { ServiceWorkerRegistration } from "./sw-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "Group Diary",
  description: "Shared diary for small groups",
  applicationName: "Group Diary",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Group Diary",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#ffffff",
  colorScheme: "light",
};

/**
 * RootLayout - 모바일 우선 PWA 전역 레이아웃
 * - max-w-md (448px) 컨테이너로 데스크톱에서도 모바일 캔버스 유지
 * - 배경은 surface-elevated, 내부 컨테이너는 surface (대비 확보)
 * - 다크 모드는 사용하지 않음 (라이트 톤 고정)
 *
 * NOTE: T5에서 next-intl 도입 시 app/[locale]/layout.tsx로 옮겨가며
 *       NextIntlClientProvider로 children을 감싸는 구조로 발전 예정.
 */
export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html lang={locale} className="h-full">
      <body className="min-h-screen bg-surface-elevated text-text antialiased">
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-surface shadow-card">
          {children}
          <ServiceWorkerRegistration />
        </div>
      </body>
    </html>
  );
}

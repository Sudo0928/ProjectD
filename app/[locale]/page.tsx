import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";

export default async function LocaleHome() {
  const tCommon = await getTranslations("common");
  const tAuth = await getTranslations("auth");

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <section className="w-full max-w-xl space-y-6 rounded-3xl border border-black/10 bg-white p-8 shadow-sm">
        <div className="space-y-2">
          <p className="text-sm font-medium uppercase tracking-[0.3em] text-black/50">
            {tCommon("appName")}
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-black">
            {tCommon("appName")}
          </h1>
          <p className="text-base leading-7 text-black/70">
            {tAuth("signInWithGoogle")}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/${routing.defaultLocale}/login`}
            className="inline-flex h-12 items-center justify-center rounded-full bg-black px-5 text-sm font-medium text-white transition-colors hover:bg-black/80"
          >
            {tCommon("signIn")}
          </Link>
        </div>
      </section>
    </main>
  );
}

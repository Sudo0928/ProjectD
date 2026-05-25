import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

/**
 * next-intl typed navigation helpers
 * - Link/redirect/usePathname/useRouter는 routing.locales 기준 타입을 갖는다
 * - 클라이언트에서 locale 전환 시 next/navigation 대신 이 모듈을 사용해야 한다
 *   (전체 reload 없이 prefix만 교체)
 */
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);

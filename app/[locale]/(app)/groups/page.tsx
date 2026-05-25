"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useAuthContext } from "@/components/AuthProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { db } from "@/lib/firebase/client";
import type { GroupDoc } from "@/types/db";

/**
 * GroupsPage
 * - 현재 사용자가 memberUids에 포함된 그룹만 실시간 구독 (onSnapshot)
 * - 빈 상태 안내 + "새 그룹 만들기" / "코드로 가입" CTA 제공
 * - 그룹 카드 클릭 → /groups/[id] 상세로 이동
 */
export default function GroupsPage() {
  const { user } = useAuthContext();
  const router = useRouter();
  const tCommon = useTranslations("common");
  const tGroups = useTranslations("groups");

  const [groups, setGroups] = useState<GroupDoc[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Firestore 실시간 구독: memberUids array-contains 쿼리 (별도 index 불필요)
  useEffect(() => {
    if (!user) return;

    const groupsQuery = query(
      collection(db, "groups"),
      where("memberUids", "array-contains", user.uid),
    );

    const unsub = onSnapshot(
      groupsQuery,
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() }) as GroupDoc,
        );
        // 생성 시간 내림차순 정렬 (createdAt이 아직 serverTimestamp 대기 중일 수 있어 클라이언트 정렬)
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        });
        setGroups(list);
        setError(null);
      },
      (err) => {
        console.error("[GroupsPage] onSnapshot error:", err);
        setError(err.message);
        setGroups([]);
      },
    );

    return () => unsub();
  }, [user]);

  // 카드 클릭/Enter → 상세 페이지로 이동
  const openGroup = (groupId: string) => {
    router.push(`/groups/${groupId}`);
  };

  if (groups === null) {
    return (
      <div
        data-testid="groups-loading"
        className="py-8 text-center text-sm text-text-muted"
      >
        {tCommon("loading")}
      </div>
    );
  }

  return (
    <section data-testid="groups-page" className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-semibold tracking-tight text-text">
          {tGroups("myGroups")}
        </h1>
      </header>

      {error && (
        <p
          data-testid="groups-error"
          className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {groups.length === 0 ? (
        <Card
          data-testid="groups-empty"
          className="flex flex-col items-center gap-3 p-6 text-center"
        >
          <p className="text-base font-medium text-text">
            {tGroups("noGroups")}
          </p>
          <p className="text-sm text-text-muted">
            {tGroups("createGroup")} · {tGroups("joinGroup")}
          </p>
          <div className="mt-2 flex w-full flex-col gap-2">
            <Link href="/groups/new" className="w-full">
              <Button data-testid="groups-create-cta" className="w-full">
                {tGroups("createGroup")}
              </Button>
            </Link>
            <Link href="/groups/join" className="w-full">
              <Button
                data-testid="groups-join-cta"
                variant="secondary"
                className="w-full"
              >
                {tGroups("joinGroup")}
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <ul data-testid="groups-list" className="flex flex-col gap-3">
            {groups.map((g) => (
              <li key={g.id}>
                <Card
                  role="link"
                  tabIndex={0}
                  data-testid={`group-card-${g.id}`}
                  onClick={() => openGroup(g.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openGroup(g.id);
                    }
                  }}
                  className="cursor-pointer p-4 transition-colors hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-base font-medium text-text">
                      {g.name}
                    </span>
                    <span
                      data-testid={`group-member-count-${g.id}`}
                      className="shrink-0 rounded-button bg-secondary px-2 py-0.5 text-xs text-text-muted"
                    >
                      {g.memberCount}
                    </span>
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          <div className="mt-2 flex flex-col gap-2">
            <Link href="/groups/new" className="w-full">
              <Button data-testid="groups-create-cta" className="w-full">
                {tGroups("createGroup")}
              </Button>
            </Link>
            <Link href="/groups/join" className="w-full">
              <Button
                data-testid="groups-join-cta"
                variant="secondary"
                className="w-full"
              >
                {tGroups("joinGroup")}
              </Button>
            </Link>
          </div>
        </>
      )}
    </section>
  );
}

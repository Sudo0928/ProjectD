"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useLocale, useTranslations } from "next-intl";
import { formatInTimeZone } from "date-fns-tz";

import { db } from "@/lib/firebase/client";
import { useAuthContext } from "@/components/AuthProvider";
import { useRouter } from "@/i18n/navigation";
import { groupPath, dayPath } from "@/lib/db/paths";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PhotoUpload } from "@/components/PhotoUpload";
import { cn } from "@/lib/utils";
import type { GroupDoc, DayDoc, PhotoDoc, DayMode, UserDoc } from "@/types/db";
import type { Locale } from "@/types/locale";

/**
 * GroupTodayPage - 그룹 오늘 화면
 *
 * 책임:
 *  - 그룹 / 오늘의 day / photos 서브컬렉션을 onSnapshot으로 실시간 구독
 *  - 비멤버 접근 시 /groups 로 redirect (현재 locale 유지)
 *  - 오늘의 모드가 'theme'이면 현재 locale 기준 주제 표시
 *  - 멤버 아바타 줄: 업로드 완료 → primary ring 강조, 미업로드 → opacity-40
 *  - 본인 미업로드 + free-no-vote 외 모드면 PhotoUpload CTA 표시
 *  - 그룹장에게만 오늘의 모드 변경 셀렉터 노출 (day 문서에 setDoc merge)
 *
 * 통계/히스토리/투표 UI는 본 화면 범위 외 (T25 등에서 추가)
 */
export default function GroupTodayPage() {
  const params = useParams();
  const groupId = Array.isArray(params.id)
    ? params.id[0]
    : (params.id as string);

  const { user } = useAuthContext();
  const router = useRouter();
  const locale = useLocale() as Locale;
  const t = useTranslations("today");
  const tCommon = useTranslations("common");

  const [group, setGroup] = useState<GroupDoc | null>(null);
  const [day, setDay] = useState<DayDoc | null>(null);
  const [photos, setPhotos] = useState<PhotoDoc[]>([]);
  const [members, setMembers] = useState<Record<string, UserDoc>>({});
  const [groupLoading, setGroupLoading] = useState(true);
  const [modeUpdating, setModeUpdating] = useState<DayMode | null>(null);
  const [error, setError] = useState<string | null>(null);

  /**
   * todayStr - 그룹 timezone 기준 오늘 날짜 (YYYY-MM-DD)
   * - 그룹 로딩 전에는 null → 하위 effect들이 일찍 트리거되지 않도록 방어
   */
  const groupTimezone = group?.timezone ?? null;
  const todayStr = useMemo(() => {
    if (!groupTimezone) return null;
    return formatInTimeZone(new Date(), groupTimezone, "yyyy-MM-dd");
  }, [groupTimezone]);

  // 그룹 실시간 구독 + 멤버십 가드
  useEffect(() => {
    if (!groupId || !user) return;

    const unsub = onSnapshot(
      doc(db, groupPath(groupId)),
      (snap) => {
        if (!snap.exists()) {
          router.replace("/groups");
          return;
        }
        const data = { ...snap.data(), id: snap.id } as GroupDoc;
        if (!data.memberUids.includes(user.uid)) {
          // 비멤버 → 그룹 목록으로 (locale 유지)
          router.replace("/groups");
          return;
        }
        setGroup(data);
        setGroupLoading(false);
      },
      (err) => {
        console.error("[GroupTodayPage] group onSnapshot error:", err);
        setError(err.message);
        setGroupLoading(false);
      },
    );

    return () => unsub();
  }, [groupId, user, router]);

  // 오늘의 day 문서 실시간 구독 (없으면 null)
  useEffect(() => {
    if (!groupId || !todayStr) return;

    const unsub = onSnapshot(
      doc(db, dayPath(groupId, todayStr)),
      (snap) => {
        setDay(snap.exists() ? (snap.data() as DayDoc) : null);
      },
      (err) => {
        console.error("[GroupTodayPage] day onSnapshot error:", err);
      },
    );

    return () => unsub();
  }, [groupId, todayStr]);

  // photos 서브컬렉션 실시간 구독
  useEffect(() => {
    if (!groupId || !todayStr) return;

    const photosRef = collection(
      db,
      `groups/${groupId}/days/${todayStr}/photos`,
    );

    const unsub = onSnapshot(
      photosRef,
      (snap) => {
        setPhotos(snap.docs.map((d) => d.data() as PhotoDoc));
      },
      (err) => {
        console.error("[GroupTodayPage] photos onSnapshot error:", err);
      },
    );

    return () => unsub();
  }, [groupId, todayStr]);

  // 멤버 displayName fetch (memberUids 변경 시) - 아바타 이니셜 표시용
  useEffect(() => {
    if (!group) return;
    const missing = group.memberUids.filter((uid) => !members[uid]);
    if (missing.length === 0) return;

    let cancelled = false;
    void (async () => {
      const next: Record<string, UserDoc> = { ...members };
      const docs = await Promise.all(
        missing.map((uid) => getDoc(doc(db, `users/${uid}`))),
      );
      docs.forEach((d, i) => {
        if (d.exists()) next[missing[i]] = d.data() as UserDoc;
      });
      if (!cancelled) setMembers(next);
    })();

    return () => {
      cancelled = true;
    };
    // members는 setMembers를 부르므로 의존성에 넣지 않음 (의도된 단방향 fetch)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group]);

  /**
   * handleChangeMode - 그룹장이 오늘 모드 변경
   * - day 문서가 없으면 새로 생성 (merge:true로 안전), date 필드 보존
   * - themes/deadlines은 Cloud Function이 채우는 영역 → 여기선 mode만 패치
   */
  const handleChangeMode = async (nextMode: DayMode) => {
    if (!groupId || !todayStr || !user) return;
    if (!group || group.adminUid !== user.uid) return;
    if (day?.mode === nextMode) return;

    setModeUpdating(nextMode);
    setError(null);
    try {
      await setDoc(
        doc(db, dayPath(groupId, todayStr)),
        {
          date: todayStr,
          mode: nextMode,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } catch (e) {
      console.error("[GroupTodayPage] change mode failed:", e);
      setError(e instanceof Error ? e.message : "Failed to change mode");
    } finally {
      setModeUpdating(null);
    }
  };

  if (groupLoading) {
    return (
      <div
        data-testid="today-loading"
        className="py-8 text-center text-sm text-text-muted"
      >
        {tCommon("loading")}
      </div>
    );
  }

  if (!group || !user) return null;

  const myPhoto = photos.find((p) => p.userId === user.uid);
  const theme = day?.themes?.[locale] ?? day?.themes?.en ?? null;
  const isAdmin = group.adminUid === user.uid;
  const showUploadCta = !myPhoto && day?.mode !== "free-no-vote";

  // 사진 정렬: 본인 먼저 → 그 외는 uploadedAt 빠른 순
  const sortedPhotos = [...photos].sort((a, b) => {
    if (a.userId === user.uid) return -1;
    if (b.userId === user.uid) return 1;
    const ta = a.uploadedAt?.toMillis?.() ?? 0;
    const tb = b.uploadedAt?.toMillis?.() ?? 0;
    return ta - tb;
  });

  return (
    <section
      data-testid="today-page"
      className="flex flex-col gap-5"
    >
      {/* 헤더: 그룹명 + 오늘 날짜 */}
      <header className="flex flex-col gap-0.5">
        <h1 className="truncate text-xl font-semibold tracking-tight text-text">
          {group.name}
        </h1>
        {todayStr && (
          <time
            dateTime={todayStr}
            className="text-xs text-text-muted"
          >
            {todayStr}
          </time>
        )}
      </header>

      {error && (
        <p
          data-testid="today-error"
          className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {/* 오늘의 주제 (mode === 'theme'일 때만) */}
      {day?.mode === "theme" && theme && (
        <Card
          data-testid="today-theme"
          className="px-4 py-5 text-center"
        >
          <p className="mb-1 text-xs uppercase tracking-wide text-text-muted">
            {t("todayTheme")}
          </p>
          <p className="text-lg font-semibold leading-snug text-text">
            {theme}
          </p>
        </Card>
      )}

      {/* 그룹장 전용: 오늘 모드 변경 셀렉터 */}
      {isAdmin && (
        <Card
          data-testid="today-mode-selector"
          className="flex flex-col gap-2 p-3"
        >
          <p className="text-xs font-medium text-text-muted">
            {t("changeMode")}
          </p>
          <div className="flex gap-2">
            {(
              [
                { value: "theme", label: t("modeTheme") },
                { value: "free-with-vote", label: t("modeFreeWithVote") },
                { value: "free-no-vote", label: t("modeFreeNoVote") },
              ] as { value: DayMode; label: string }[]
            ).map((opt) => {
              const active = day?.mode === opt.value;
              return (
                <Button
                  key={opt.value}
                  size="sm"
                  variant={active ? "primary" : "secondary"}
                  loading={modeUpdating === opt.value}
                  disabled={modeUpdating !== null}
                  data-testid={`mode-${opt.value}`}
                  onClick={() => handleChangeMode(opt.value)}
                  className="flex-1"
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
        </Card>
      )}

      {/* 멤버 아바타 줄 — 업로드 여부로 시각 구분 */}
      <div>
        <p className="mb-2 text-xs font-medium text-text-muted">
          {t("members")} ({photos.length}/{group.memberCount})
        </p>
        <ul
          data-testid="today-member-strip"
          className="flex gap-2 overflow-x-auto pb-1"
        >
          {group.memberUids.map((uid) => {
            const hasPhoto = photos.some((p) => p.userId === uid);
            const displayName =
              members[uid]?.displayName || uid.slice(0, 2);
            return (
              <li
                key={uid}
                data-testid={`member-avatar-${uid}`}
                data-uploaded={hasPhoto ? "true" : "false"}
                className={cn(
                  "flex-shrink-0 rounded-full transition-all",
                  hasPhoto
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-surface-elevated"
                    : "opacity-40 grayscale",
                )}
                title={displayName}
              >
                <Avatar displayName={displayName} size="md" />
              </li>
            );
          })}
        </ul>
      </div>

      {/* 본인 미업로드 시 업로드 CTA */}
      {showUploadCta && todayStr && (
        <Card
          data-testid="today-upload-cta"
          className="p-4"
        >
          <p className="mb-3 text-sm font-medium text-text">
            {t("uploadPhoto")}
          </p>
          <PhotoUpload
            groupId={groupId}
            date={todayStr}
            userId={user.uid}
          />
        </Card>
      )}

      {/* 사진 그리드 */}
      {sortedPhotos.length === 0 ? (
        <Card
          data-testid="today-photos-empty"
          className="px-4 py-8 text-center text-sm text-text-muted"
        >
          {t("noPhotosYet")}
        </Card>
      ) : (
        <ul
          data-testid="today-photos-grid"
          className="grid grid-cols-2 gap-3"
        >
          {sortedPhotos.map((photo) => {
            const author = members[photo.userId];
            const isMe = photo.userId === user.uid;
            return (
              <li key={photo.userId}>
                <Card
                  data-testid={`photo-card-${photo.userId}`}
                  className={cn(
                    "overflow-hidden",
                    isMe && "ring-2 ring-primary",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.storageURL}
                    alt={author?.displayName ?? ""}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                  <div className="flex flex-col gap-1 p-2">
                    {author?.displayName && (
                      <p className="truncate text-xs font-medium text-text">
                        {author.displayName}
                      </p>
                    )}
                    {photo.caption && (
                      <p className="line-clamp-2 text-xs text-text-muted">
                        {photo.caption}
                      </p>
                    )}
                    {/* VoteButtons placeholder — T25에서 추가 */}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

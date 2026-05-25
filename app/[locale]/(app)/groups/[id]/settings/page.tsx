"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { doc, getDoc, onSnapshot } from "firebase/firestore"
import { db } from "@/lib/firebase/client"
import { groupPath, userPath } from "@/lib/db/paths"
import { useAuthContext } from "@/components/AuthProvider"
import { kickMember } from "@/lib/groups/kickMember"
import { transferAdmin } from "@/lib/groups/transferAdmin"
import { leaveGroup } from "@/lib/groups/leaveGroup"
import { Button } from "@/components/ui/Button"
import type { GroupDoc, UserDoc } from "@/types/db"

/**
 * GroupSettingsPage - 그룹 설정 페이지
 * - 관리자만 접근 가능 (비관리자 → /[locale]/groups/[id] redirect)
 * - 멤버 강퇴 / 관리자 양도 / 그룹 탈퇴
 * - 그룹 삭제 기능 없음 (MVP 제외)
 */
export default function GroupSettingsPage() {
  const { user, loading } = useAuthContext()
  const router = useRouter()
  const params = useParams()
  const locale = Array.isArray(params.locale) ? params.locale[0] : (params.locale as string)
  const groupId = Array.isArray(params.id) ? params.id[0] : (params.id as string)

  const [group, setGroup] = useState<GroupDoc | null>(null)
  const [members, setMembers] = useState<UserDoc[]>([])
  const [groupLoading, setGroupLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // 그룹 실시간 구독 + 관리자 여부 확인
  useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace(`/${locale}/login`)
      return
    }

    const groupRef = doc(db, groupPath(groupId))
    const unsubscribe = onSnapshot(groupRef, (snap) => {
      if (!snap.exists()) {
        router.replace(`/${locale}/groups`)
        return
      }
      const data = { ...snap.data(), id: snap.id } as GroupDoc
      setGroup(data)
      setGroupLoading(false)

      // 비관리자면 그룹 페이지로 redirect
      if (data.adminUid !== user.uid) {
        router.replace(`/${locale}/groups/${groupId}`)
      }
    })

    return unsubscribe
  }, [user, loading, groupId, locale, router])

  // 멤버 유저 문서 fetch (memberUids 변경 시)
  useEffect(() => {
    if (!group || !user || group.adminUid !== user.uid) return

    const fetchMembers = async () => {
      const docs = await Promise.all(
        group.memberUids.map((uid) => getDoc(doc(db, userPath(uid))))
      )
      setMembers(docs.filter((d) => d.exists()).map((d) => d.data() as UserDoc))
    }

    void fetchMembers()
  }, [group, user])

  /**
   * handleKick - 멤버 강퇴
   */
  const handleKick = async (targetUid: string) => {
    if (!user || !group) return
    setActionLoading(`kick-${targetUid}`)
    setError(null)
    try {
      await kickMember(user.uid, groupId, targetUid)
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류가 발생했습니다")
    } finally {
      setActionLoading(null)
    }
  }

  /**
   * handleTransfer - 관리자 양도
   */
  const handleTransfer = async (targetUid: string) => {
    if (!user || !group) return
    setActionLoading(`transfer-${targetUid}`)
    setError(null)
    try {
      await transferAdmin(user.uid, groupId, targetUid)
      router.replace(`/${locale}/groups/${groupId}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류가 발생했습니다")
    } finally {
      setActionLoading(null)
    }
  }

  /**
   * handleLeave - 그룹 탈퇴
   * 마지막 관리자는 버튼 비활성화로 진입 차단 (leaveGroup에서도 LAST_ADMIN_CANNOT_LEAVE 에러)
   */
  const handleLeave = async () => {
    if (!user || !group) return
    setActionLoading("leave")
    setError(null)
    try {
      await leaveGroup(user.uid, groupId)
      router.replace(`/${locale}/groups`)
    } catch (e) {
      const msg = e instanceof Error ? e.message : "오류가 발생했습니다"
      setError(
        msg === "LAST_ADMIN_CANNOT_LEAVE"
          ? "관리자 양도 후 탈퇴 가능합니다."
          : msg
      )
    } finally {
      setActionLoading(null)
    }
  }

  if (loading || groupLoading) {
    return (
      <div className="flex items-center justify-center p-8 text-sm text-text-muted">
        로딩 중...
      </div>
    )
  }

  if (!group || !user) return null

  const isCurrentUserAdmin = group.adminUid === user.uid

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <h1 className="mb-6 text-xl font-semibold">그룹 설정 — {group.name}</h1>

      {error && (
        <p className="mb-4 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {/* 멤버 목록 */}
      <section className="mb-8">
        <h2 className="mb-3 text-base font-medium">멤버 목록</h2>
        <ul className="space-y-2">
          {members.map((member) => {
            const isMemberAdmin = member.uid === group.adminUid
            const isMe = member.uid === user.uid
            return (
              <li
                key={member.uid}
                className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
              >
                <span className="text-sm">
                  {member.displayName}
                  {isMemberAdmin && (
                    <span className="ml-2 text-xs text-primary">관리자</span>
                  )}
                  {isMe && (
                    <span className="ml-2 text-xs text-text-muted">(나)</span>
                  )}
                </span>
                {!isMe && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={actionLoading === `transfer-${member.uid}`}
                      disabled={actionLoading !== null}
                      onClick={() => handleTransfer(member.uid)}
                    >
                      양도
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      loading={actionLoading === `kick-${member.uid}`}
                      disabled={actionLoading !== null}
                      onClick={() => handleKick(member.uid)}
                    >
                      강퇴
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {/* 그룹 탈퇴 */}
      <section>
        <Button
          variant="danger"
          className="w-full"
          loading={actionLoading === "leave"}
          disabled={isCurrentUserAdmin || actionLoading !== null}
          onClick={handleLeave}
        >
          그룹 탈퇴
        </Button>
        {isCurrentUserAdmin && (
          <p className="mt-2 text-center text-sm text-text-muted">
            관리자 양도 후 탈퇴 가능합니다.
          </p>
        )}
      </section>
    </div>
  )
}

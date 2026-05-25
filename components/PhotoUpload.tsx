"use client"

import { useRef, useState, useCallback } from "react"
import { processForUpload, FileTooLargeError } from "@/lib/image/process"
import { uploadPhoto } from "@/lib/photos/uploadPhoto"
import { Button } from "@/components/ui/Button"
import { cn } from "@/lib/utils"

interface PhotoUploadProps {
  /** 그룹 ID */
  groupId: string
  /** 날짜 (YYYY-MM-DD) */
  date: string
  /** 업로드하는 사용자 UID */
  userId: string
  /** 업로드 완료 후 호출 — storageURL 전달 */
  onComplete?: (url: string) => void
}

type UploadState = "idle" | "processing" | "uploading" | "done" | "error"

/**
 * PhotoUpload - 사진 선택 → EXIF strip + 압축 → Storage 업로드
 * - input[type=file] capture="environment": 모바일 카메라 직접 열기
 * - processForUpload(): 5MB 검사 + 압축 + EXIF 제거
 * - uploadPhoto(): uploadBytesResumable 기반 진행률 스트리밍
 * - FileTooLargeError → 에러 토스트 메시지 표시
 * - 에러 시 재시도 버튼 노출
 */
export function PhotoUpload({ groupId, date, userId, onComplete }: PhotoUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [caption, setCaption] = useState("")
  const [progress, setProgress] = useState(0)
  const [state, setState] = useState<UploadState>("idle")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null)

  /** 파일 선택 시 미리보기 생성 + 처리 시작 */
  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file) return

      // 미리보기 URL (즉시)
      const objectUrl = URL.createObjectURL(file)
      setPreviewUrl(objectUrl)
      setErrorMsg(null)
      setProgress(0)
      setState("processing")
      setPendingBlob(null)

      try {
        const blob = await processForUpload(file)
        setPendingBlob(blob)
        setState("idle") // 캡션 입력 후 제출 대기
      } catch (err) {
        if (err instanceof FileTooLargeError) {
          setErrorMsg("파일이 너무 큽니다 (최대 5MB)")
        } else {
          setErrorMsg("이미지 처리에 실패했습니다. 다시 시도해 주세요.")
        }
        setState("error")
      }
    },
    []
  )

  /** 업로드 실행 (신규 + 재시도 공용) */
  const startUpload = useCallback(
    async (blob: Blob) => {
      setState("uploading")
      setProgress(0)
      setErrorMsg(null)

      try {
        const url = await uploadPhoto(groupId, date, userId, blob, caption || null, (pct) => {
          setProgress(pct)
        })
        setState("done")
        setProgress(100)
        onComplete?.(url)
      } catch {
        setErrorMsg("업로드에 실패했습니다. 네트워크 상태를 확인해 주세요.")
        setState("error")
      }
    },
    [groupId, date, userId, caption, onComplete]
  )

  const handleSubmit = useCallback(() => {
    if (!pendingBlob) return
    startUpload(pendingBlob)
  }, [pendingBlob, startUpload])

  const handleRetry = useCallback(() => {
    if (!pendingBlob) {
      // 처리 단계 실패 → 파일 재선택
      inputRef.current?.click()
      return
    }
    startUpload(pendingBlob)
  }, [pendingBlob, startUpload])

  const handleReset = useCallback(() => {
    setState("idle")
    setPreviewUrl(null)
    setCaption("")
    setProgress(0)
    setErrorMsg(null)
    setPendingBlob(null)
    if (inputRef.current) inputRef.current.value = ""
  }, [])

  const isUploading = state === "uploading" || state === "processing"
  const canSubmit = state === "idle" && pendingBlob !== null

  return (
    <div className="flex flex-col gap-4">
      {/* 에러 토스트 */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {errorMsg}
        </div>
      )}

      {/* 파일 입력 */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        data-testid="photo-input"
        className="hidden"
        onChange={handleFileChange}
        disabled={isUploading || state === "done"}
      />

      {/* 미리보기 영역 */}
      {previewUrl ? (
        <div className="relative w-full overflow-hidden rounded-xl bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewUrl}
            alt="업로드 미리보기"
            className="mx-auto max-h-72 w-full object-contain"
          />
          {state === "done" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="text-4xl">✓</span>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cn(
            "flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-secondary text-text-muted transition-colors hover:border-primary hover:text-primary",
            isUploading && "pointer-events-none opacity-50"
          )}
        >
          <span className="text-3xl">📷</span>
          <span className="text-sm">사진 선택</span>
        </button>
      )}

      {/* 진행률 */}
      {(state === "uploading" || state === "done") && (
        <div className="flex flex-col gap-1">
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p
            data-testid="upload-progress"
            className="text-right text-xs text-text-muted"
          >
            {progress}%
          </p>
        </div>
      )}

      {/* 캡션 입력 */}
      {previewUrl && state !== "done" && (
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value.slice(0, 200))}
          maxLength={200}
          rows={3}
          placeholder="캡션 입력 (선택, 최대 200자)"
          disabled={isUploading}
          className="w-full resize-none rounded-lg border border-secondary bg-surface px-3 py-2 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none disabled:opacity-50"
        />
      )}
      {previewUrl && state !== "done" && (
        <p className="text-right text-xs text-text-muted">{caption.length}/200</p>
      )}

      {/* 액션 버튼 */}
      <div className="flex gap-2">
        {/* 사진 선택 버튼 (idle/error 상태) */}
        {(state === "idle" || state === "error") && !previewUrl && (
          <Button
            variant="primary"
            className="flex-1"
            onClick={() => inputRef.current?.click()}
          >
            사진 선택
          </Button>
        )}

        {/* 업로드 제출 버튼 */}
        {canSubmit && (
          <Button
            variant="primary"
            className="flex-1"
            onClick={handleSubmit}
          >
            업로드
          </Button>
        )}

        {/* 재시도 버튼 */}
        {state === "error" && (
          <Button variant="secondary" className="flex-1" onClick={handleRetry}>
            재시도
          </Button>
        )}

        {/* 다시 선택 버튼 */}
        {previewUrl && state !== "uploading" && state !== "processing" && (
          <Button variant="ghost" size="sm" onClick={handleReset}>
            다시 선택
          </Button>
        )}

        {/* 처리 중 스피너 */}
        {state === "processing" && (
          <Button variant="primary" className="flex-1" loading disabled>
            처리 중…
          </Button>
        )}

        {/* 업로드 중 */}
        {state === "uploading" && (
          <Button variant="primary" className="flex-1" loading disabled>
            업로드 중…
          </Button>
        )}

        {/* 완료 */}
        {state === "done" && (
          <Button variant="secondary" className="flex-1" onClick={handleReset}>
            다른 사진 업로드
          </Button>
        )}
      </div>
    </div>
  )
}

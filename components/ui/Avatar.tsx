import { cn } from "@/lib/utils";

type Size = "sm" | "md" | "lg";

interface AvatarProps {
  displayName: string;
  size?: Size;
  className?: string;
}

/**
 * Avatar - displayName 앞 두 글자를 이니셜로 표시
 * - 빈 문자열 들어오면 "?"로 폴백
 * - 한글/영문/이모지 모두 안전하게 처리하기 위해 Array.from으로 코드포인트 단위 분리
 */
export function Avatar({
  displayName,
  size = "md",
  className,
}: AvatarProps) {
  const chars = Array.from(displayName.trim());
  const initials =
    chars.length === 0
      ? "?"
      : chars.slice(0, 2).join("").toUpperCase();

  const sizes: Record<Size, string> = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-12 h-12 text-base",
  };

  return (
    <div
      aria-label={displayName || "avatar"}
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground font-medium select-none",
        sizes[size],
        className
      )}
    >
      {initials}
    </div>
  );
}

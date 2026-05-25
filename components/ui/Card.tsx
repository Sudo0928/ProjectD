import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

type CardProps = HTMLAttributes<HTMLDivElement>;

/**
 * Card - 그룹 카드, 사진 카드, 일반 패널 등에 사용되는 surface 컨테이너
 * - 색상/라운드/그림자는 모두 @theme 토큰에서 가져옴
 */
export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "bg-surface text-text border border-border rounded-card shadow-card",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

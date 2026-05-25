"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

/**
 * Button - 디자인 시스템 기본 버튼
 * - 색상/라운드/포커스 링은 모두 @theme 토큰에서 가져옴 (하드코딩 없음)
 * - loading=true 시 자동으로 disabled 처리 + 스피너 표시
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      className,
      children,
      disabled,
      type = "button",
      ...props
    },
    ref
  ) => {
    const base =
      "inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated disabled:pointer-events-none disabled:opacity-50";

    const variants: Record<Variant, string> = {
      primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
      secondary:
        "bg-secondary text-secondary-foreground hover:bg-secondary-hover",
      ghost: "bg-transparent text-text hover:bg-secondary",
      danger: "bg-danger text-white hover:opacity-90",
    };

    const sizes: Record<Size, string> = {
      sm: "h-8 px-3 text-sm rounded-button",
      md: "h-10 px-4 text-sm rounded-button",
      lg: "h-12 px-6 text-base rounded-button",
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(base, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {loading ? (
          <span aria-hidden="true" className="mr-2 inline-block animate-spin">
            ⟳
          </span>
        ) : null}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

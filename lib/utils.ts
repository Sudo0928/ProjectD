import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * className 결합 유틸리티
 * - clsx: 조건부 className 처리 (falsy 값 자동 제거)
 * - twMerge: Tailwind 클래스 충돌 시 뒤쪽 클래스가 이김 (예: "p-2 p-4" → "p-4")
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

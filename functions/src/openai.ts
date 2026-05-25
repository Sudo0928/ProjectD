import OpenAI from "openai";
import { getFirestore } from "firebase-admin/firestore";

type Locale = "ko" | "en" | "ja" | "zh-CN";
type ThemeSource = "ai" | "fallback";

const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1000;

// Static fallback pool copied from lib/themes/fallback.ts because functions is bundled separately.
const FALLBACK_POOL: Record<Locale, string[]> = {
  ko: ["오늘의 점심 식사", "내 방 창문 밖 풍경", "오늘 입은 신발", "좋아하는 머그컵", "지금 내 책상 위", "오늘 마신 음료", "하늘 사진", "내가 좋아하는 식물", "집에서 가장 편한 자리", "오늘 읽은 책이나 잡지", "내 손 사진", "오늘 본 풍경 중 아름다운 것", "현재 내 표정 (셀카 가능)", "오늘 가장 많이 쓴 물건", "내 방의 한 구석", "오늘 먹은 간식", "창밖에서 보이는 것", "지금 입고 있는 옷의 디테일", "오늘 인상 깊었던 것", "내 주변의 색깔"],
  en: ["Today's lunch", "View from my window", "Shoes I'm wearing today", "My favorite mug", "What's on my desk right now", "Today's drink", "A photo of the sky", "My favorite plant", "My most comfortable spot at home", "A book or magazine I read today", "A photo of my hands", "Something beautiful I saw today", "My current expression (selfie ok)", "The thing I used most today", "A corner of my room", "Today's snack", "What I see through the window", "A clothing detail I'm wearing", "Something that impressed me today", "Colors around me"],
  ja: ["今日のランチ", "窓の外の景色", "今日履いている靴", "お気に入りのマグカップ", "今の私のデスク", "今日飲んだもの", "空の写真", "お気に入りの植物", "家で一番くつろげる場所", "今日読んだ本や雑誌", "手の写真", "今日見た美しいもの", "今の私の表情（自撮りOK）", "今日一番使ったもの", "部屋の一角", "今日のおやつ", "窓から見えるもの", "今着ている服のディテール", "今日印象に残ったこと", "周りにある色"],
  "zh-CN": ["今天的午餐", "窗外的风景", "今天穿的鞋子", "我最喜欢的马克杯", "现在我的书桌上", "今天喝的饮料", "天空的照片", "我最喜欢的植物", "家里最舒适的地方", "今天看的书或杂志", "手的照片", "今天看到的美好事物", "此刻的表情（可以自拍）", "今天用得最多的东西", "房间的一个角落", "今天的零食", "从窗户看到的东西", "正在穿的衣服细节", "今天印象深刻的事", "周围的颜色"],
};

/**
 * Waits for the retry delay before the next OpenAI attempt.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Returns a deterministic fallback theme for a given ISO date.
 */
function getFallbackTheme(dateISO: string): Record<Locale, string> {
  let hash = 0;

  for (let i = 0; i < dateISO.length; i++) {
    const char = dateISO.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }

  const index = Math.abs(hash) % 20;

  return {
    ko: FALLBACK_POOL.ko[index],
    en: FALLBACK_POOL.en[index],
    ja: FALLBACK_POOL.ja[index],
    "zh-CN": FALLBACK_POOL["zh-CN"][index],
  };
}

/**
 * Validates and normalizes the OpenAI JSON payload into supported locales.
 */
function parseThemeResponse(content: string): Record<Locale, string> {
  const parsed = JSON.parse(content) as Record<string, unknown>;
  const ko = parsed.ko;
  const en = parsed.en;
  const ja = parsed.ja;
  const zhCN = parsed["zh-CN"];

  if (typeof ko !== "string" || typeof en !== "string" || typeof ja !== "string" || typeof zhCN !== "string") {
    throw new Error("Missing language keys");
  }

  return { ko, en, ja, "zh-CN": zhCN };
}

/**
 * Generates themes with the OpenAI Chat Completions API and exponential backoff.
 */
async function generateWithRetry(dateISO: string, maxRetries = MAX_RETRIES): Promise<Record<Locale, string>> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{
          role: "user",
          content: `Generate a single photo diary theme for ${dateISO}. Return ONLY valid JSON with keys "ko", "en", "ja", "zh-CN". Keep it light, everyday, culturally neutral. No politics or religion. Example: {"ko":"오늘의 점심","en":"Today's lunch","ja":"今日のランチ","zh-CN":"今天的午餐"}`,
        }],
        response_format: { type: "json_object" },
        max_tokens: 200,
      });

      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("Empty response");
      }

      return parseThemeResponse(content);
    } catch (err) {
      if (attempt < maxRetries - 1) {
        await sleep(Math.pow(2, attempt) * RETRY_BASE_DELAY_MS);
      }
    }
  }

  throw new Error("All retries failed");
}

/**
 * Generates themes and falls back to the static pool if all OpenAI retries fail.
 */
export async function generateThemes(dateISO: string): Promise<Record<Locale, string>> {
  try {
    return await generateWithRetry(dateISO);
  } catch {
    return getFallbackTheme(dateISO);
  }
}

/**
 * Generates the daily themes and stores them on the group's day document.
 */
export async function generateAndSaveThemes(groupId: string, dateISO: string): Promise<void> {
  const db = getFirestore();
  const dayRef = db.doc(`groups/${groupId}/days/${dateISO}`);
  let themes: Record<Locale, string>;
  let themeSource: ThemeSource;

  try {
    themes = await generateWithRetry(dateISO);
    themeSource = "ai";
  } catch {
    themes = getFallbackTheme(dateISO);
    themeSource = "fallback";
  }

  await dayRef.update({ themes, themeSource });
}

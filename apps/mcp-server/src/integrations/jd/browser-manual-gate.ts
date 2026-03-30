import readline from "node:readline/promises";
import process from "node:process";

const MANUAL_GATE_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /验证码|安全验证|请完成验证|滑动验证|行为验证/i, reason: "检测到验证码或安全验证页面" },
  {
    pattern: /请先登录|登录后继续|账号登录|短信登录|扫码登录|京东欢迎登录|欢迎登录|手机扫码安全登录/i,
    reason: "检测到登录页面，需要人工登录后继续"
  },
  { pattern: /异常访问|访问验证|网络环境异常|频繁操作|风险验证|风险校验|安全校验/i, reason: "检测到风控或访问异常提示" }
];

export type ManualGateMatch = {
  reason: string;
  matchedText: string;
  context: string;
};

export function detectManualGateMatch(text: string | null | undefined): ManualGateMatch | null {
  const normalized = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!normalized) {
    return null;
  }

  for (const entry of MANUAL_GATE_PATTERNS) {
    const matched = normalized.match(entry.pattern);
    if (!matched || !matched[0]) {
      continue;
    }

    const matchIndex = matched.index ?? 0;
    const start = Math.max(0, matchIndex - 24);
    const end = Math.min(normalized.length, matchIndex + matched[0].length + 24);

    return {
      reason: entry.reason,
      matchedText: matched[0],
      context: normalized.slice(start, end)
    };
  }

  return null;
}

export function detectManualGateReasonFromText(text: string | null | undefined) {
  return detectManualGateMatch(text)?.reason ?? null;
}

export async function waitForManualContinue(
  prompt = "检测到人工验证，请在浏览器中处理，完成后回终端按 Enter 继续。"
) {
  console.log(prompt);

  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    return;
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  try {
    await rl.question("");
  } finally {
    rl.close();
  }
}


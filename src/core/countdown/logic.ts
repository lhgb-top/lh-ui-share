import type {
  LhCountdownAriaInput,
  LhCountdownParts,
  LhCountdownState,
} from './types'

/**
 * Countdown 组件纯函数（框架无关）
 *
 * 【时钟口径】剩余时间一律由「墙钟差值」换算（startWallclock 与 now 的差），
 * 不用 setInterval 累减——后台切换 / 定时器节流都不会漂移；驱动（rAF / setInterval）
 * 是 UI 层的事，本层只管换算与格式化。
 */

/** format 默认串 */
export const LH_COUNTDOWN_FORMAT_DEFAULT = 'HH:mm:ss'

/** 令牌 → 时间量级的毫秒换算 */
const TOKEN_MS: Record<string, number> = {
  DD: 86_400_000,
  HH: 3_600_000,
  mm: 60_000,
  ss: 1_000,
  S: 1,
}

/** 剩余毫秒 → 时长拆分（负值按 0 处理；毫秒段 0-999） */
export function splitDuration(ms: number): LhCountdownParts {
  const clamped = Number.isFinite(ms) && ms > 0 ? Math.floor(ms) : 0
  return {
    days: Math.floor(clamped / TOKEN_MS.DD),
    hours: Math.floor(clamped / TOKEN_MS.HH) % 24,
    minutes: Math.floor(clamped / TOKEN_MS.mm) % 60,
    seconds: Math.floor(clamped / TOKEN_MS.ss) % 60,
    milliseconds: clamped % 1000,
  }
}

/**
 * 解析 format 串 → 片段数组（token 段与字面量段交替）。
 * 识别顺序 DD → HH → mm → ss → S（长令牌优先，避免 'm' 误切）；
 * 未识别字符并入字面量段，UI 层原样渲染。
 */
export function parseCountdownFormat(format: string): string[] {
  const tokens = ['DD', 'HH', 'mm', 'ss', 'S']
  const segments: string[] = []
  let buffer = ''
  let rest = format
  while (rest.length > 0) {
    const hit = tokens.find((t) => rest.startsWith(t))
    if (hit) {
      if (buffer) {
        segments.push(buffer)
        buffer = ''
      }
      segments.push(hit)
      rest = rest.slice(hit.length)
    } else {
      buffer += rest[0]
      rest = rest.slice(1)
    }
  }
  if (buffer) segments.push(buffer)
  return segments
}

/**
 * 按格式化串渲染剩余时间。
 * 各令牌取「总量拆分后的本位值」：DD 是整天数、HH 是 0-23、mm/ss 是 0-59、
 * S 是 0-999（三位补零）。未含 DD 时小时可超 24（如 '50:30' 由 HH 承载 ——
 * HH 值 = 总小时数不取模，见 hours 参数）。
 */
export function formatCountdown(ms: number, format: string): string {
  const clamped = Number.isFinite(ms) && ms > 0 ? Math.floor(ms) : 0
  const hasDays = format.includes('DD')
  const parts = splitDuration(clamped)
  const hoursTotal = Math.floor(clamped / TOKEN_MS.HH)
  const pad = (n: number, width = 2) => String(n).padStart(width, '0')
  const values: Record<string, string> = {
    DD: pad(parts.days),
    HH: pad(hasDays ? parts.hours : hoursTotal),
    mm: pad(parts.minutes),
    ss: pad(parts.seconds),
    S: pad(parts.milliseconds, 3),
  }
  return parseCountdownFormat(format)
    .map((seg) => values[seg] ?? seg)
    .join('')
}

/**
 * 墙钟差值换算剩余时间：`endWallclock - now`，钳制 ≥ 0。
 * UI 层在 start/refresh 时记录目标墙钟，每帧传 now 即可，后台回来不漂移。
 */
export function computeRemaining(endWallclock: number, now: number): number {
  if (!Number.isFinite(endWallclock) || !Number.isFinite(now)) return 0
  return Math.max(0, endWallclock - now)
}

/** Countdown 类名列表（BEM） */
export function getCountdownClassNames(state: Partial<LhCountdownState> = {}): string[] {
  const classes = ['lh-countdown']
  if (state.disabled) classes.push('lh-countdown--disabled')
  return classes
}

/** Countdown 无障碍属性包：role="timer" + 可达名称（label 或格式化文案） */
export function getCountdownAria(input: LhCountdownAriaInput): Record<string, string> {
  return {
    role: 'timer',
    'aria-label': input.label || input.formatted,
  }
}

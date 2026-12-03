/**
 * NoticeBar 公告栏纯逻辑（框架无关，零 DOM 依赖）
 *
 * 滚动几何全在此：多行拆分、是否需要滚动（内容溢出容器才滚）、
 * 滚动时长换算（距离 / 速率）、无缝循环的文本复制份数、
 * 首播延迟与类名、无障碍标签。渲染层只消费这些纯结果。
 */
import type { LhNoticeBarMode, LhNoticeBarProps } from './types'
import { LH_NOTICE_BAR_DEFAULTS } from './types'

export { LH_NOTICE_BAR_DEFAULTS } from './types'

/** props 默认值补齐 */
export function resolveNoticeBarProps(
  props: LhNoticeBarProps,
): Required<Pick<LhNoticeBarProps, 'mode' | 'speed' | 'delay' | 'closeable'>> &
  Pick<LhNoticeBarProps, 'text' | 'leftIcon'> {
  return {
    ...props,
    mode: props.mode ?? LH_NOTICE_BAR_DEFAULTS.mode,
    speed: props.speed ?? LH_NOTICE_BAR_DEFAULTS.speed,
    delay: props.delay ?? LH_NOTICE_BAR_DEFAULTS.delay,
    closeable: props.closeable ?? LH_NOTICE_BAR_DEFAULTS.closeable,
  }
}

/** 文案拆成播报条目：`\n` 分隔，去空行保序（空文案 → []） */
export function splitNoticeLines(text?: string): string[] {
  if (text == null) return []
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
}

/** 是否需要滚动：mode=none 或内容未溢出（如容器宽度未知按 0 处理 → 视为溢出）均不滚 */
export function shouldRollNotice(
  mode: LhNoticeBarMode,
  contentWidth: number,
  containerWidth: number,
): boolean {
  if (mode !== 'roll') return false
  if (contentWidth <= 0) return false
  if (containerWidth <= 0) return true // 容器宽度未知（MP 布局前）按溢出处理
  return contentWidth > containerWidth
}

/**
 * 滚动时长（ms）：一次无缝循环走 contentWidth + containerWidth（从右沿进、
 * 左沿出），速率 speed（px/s）。speed<=0 时回退默认速率防 0 除。
 */
export function noticeRollDurationMs(contentWidth: number, containerWidth: number, speed?: number): number {
  const pxPerSec = speed && speed > 0 ? speed : LH_NOTICE_BAR_DEFAULTS.speed
  const distance = Math.max(contentWidth + containerWidth, 1)
  return Math.ceil((distance / pxPerSec) * 1000)
}

/**
 * 无缝循环复制份数：至少 2 份（原文 + 副本），溢出时保证视口内始终有内容。
 * 返回复制后的总文本（渲染层 v-for / 拼接模板直接用）。
 */
export function noticeLoopText(text: string, contentWidth: number, containerWidth: number): string {
  if (!text) return ''
  if (containerWidth <= 0 || contentWidth >= containerWidth) return `${text}\u00A0\u00A0${text}`
  return text
}

/** 根类名：lh-notice-bar + --rollable + --closeable */
export function getNoticeBarClassNames(opts: {
  mode?: LhNoticeBarMode
  closeable?: boolean
}): string[] {
  const classes = ['lh-notice-bar']
  if (opts.mode === 'roll') classes.push('lh-notice-bar--rollable')
  if (opts.closeable) classes.push('lh-notice-bar--closeable')
  return classes
}

/** 无障碍标签：播报文案本身即读屏内容，图标按钮另行声明 */
export function getNoticeBarAria(customLabel?: string): string {
  return customLabel || 'lh-notice-bar'
}

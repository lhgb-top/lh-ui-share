/**
 * Ellipsis 组件纯函数（框架无关）
 *
 * 多行 CSS line-clamp 优先（各端 -webkit-line-clamp 口径，类名携带行数
 * CSS 变量），JS 截断兜底换算（middle 中间省略 / 需要预计算字符数的场景）
 * 为本层自持。各端只写响应式胶水，本层不持有任何框架引用。
 */
import { LH_ELLIPSIS_DEFAULTS, type LhEllipsisPosition, type LhEllipsisProps } from './types'

/** 单行省略号占位（middle 截断的分隔符） */
export const LH_ELLIPSIS_OMISSION = '…'

/** Ellipsis 默认值（对齐令牌） */
export { LH_ELLIPSIS_DEFAULTS }

/** 规范化行数：下限 1 */
export function clampEllipsisRows(rows?: number): number {
  return Math.max(1, Math.floor(rows ?? LH_ELLIPSIS_DEFAULTS.rows))
}

/** position 规范化：非 middle 一律 end */
export function normalizeEllipsisPosition(
  position?: LhEllipsisPosition | null,
): LhEllipsisPosition {
  return position === 'middle' ? 'middle' : 'end'
}

/**
 * 展开态判定：受控（expanded !== undefined）优先，否则用 internal 兜底。
 */
export function resolveEllipsisExpanded(
  expanded: boolean | undefined,
  internal: boolean,
): boolean {
  return expanded === undefined ? internal : expanded
}

/**
 * 中间省略截断（纯函数真源）：保留头 startLen + 尾 endLen 字符，
 * 中间替换省略号；长度不足时原样返回。
 */
export function truncateMiddle(
  text: string,
  startLen: number,
  endLen: number,
  omission: string = LH_ELLIPSIS_OMISSION,
): string {
  const content = text ?? ''
  if (content.length <= startLen + endLen + omission.length) return content
  if (startLen < 0 || endLen < 0) return content
  const head = content.slice(0, startLen)
  const tail = content.slice(content.length - endLen)
  return `${head}${omission}${tail}`
}

/** 尾部省略截断（JS 兜底；多行场景各端用 CSS line-clamp） */
export function truncateEnd(
  text: string,
  maxLen: number,
  omission: string = LH_ELLIPSIS_OMISSION,
): string {
  const content = text ?? ''
  if (content.length <= maxLen) return content
  if (maxLen <= omission.length) return omission
  return `${content.slice(0, maxLen - omission.length)}${omission}`
}

/**
 * 是否需要 action：可展开且（受控时恒真；非受控时由展开态判定）——
 * action 渲染条件统一为 expandable &&（始终渲染，点击切换），
 * 由端侧按展开态切换文案。
 */
export function shouldRenderEllipsisAction(props: LhEllipsisProps): boolean {
  return Boolean(props.expandable)
}

/** 根类名：lh-ellipsis + 展开修饰 + 位置修饰 */
export function getEllipsisClassNames(opts: {
  position?: LhEllipsisPosition
  expanded?: boolean
}): string[] {
  const position = normalizeEllipsisPosition(opts.position)
  const classes = ['lh-ellipsis']
  if (position === 'middle') classes.push('lh-ellipsis--middle')
  if (opts.expanded) classes.push('lh-ellipsis--expanded')
  return classes
}

/**
 * line-clamp 容器内联样式：end 位置 + rows>0 时按 --lh-ellipsis-rows
 * CSS 变量驱动各端 line-clamp（单行 middle 场景不设）。
 */
export function getEllipsisClampStyle(opts: {
  position?: LhEllipsisPosition
  rows?: number
}): Record<string, string> {
  if (normalizeEllipsisPosition(opts.position) === 'middle') return {}
  const rows = clampEllipsisRows(opts.rows)
  return { '--lh-ellipsis-rows': String(rows) }
}

/** 无障碍标签兜底：自定义优先，否则取内容前 40 字符摘要 */
export function getEllipsisAria(label: string | undefined, content: string | undefined): string {
  if (label) return label
  return (content ?? '').slice(0, 40)
}

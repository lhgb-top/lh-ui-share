/**
 * Tabbar 底部标签栏纯逻辑（框架无关，零 DOM 依赖）
 *
 * 激活态换算（越界钳制）、角标格式化（溢出 / 圆点）、占位与安全区判定、
 * 类名与无障碍标签换算。切换语义由各端渲染层抛 select / update:modelValue，
 * 本模块不含路由（DEV-F1 先例）。
 */
import type { LhTabbarItem, LhTabbarProps } from './types'
import { LH_TABBAR_DEFAULTS } from './types'

export { LH_TABBAR_DEFAULTS } from './types'

/** props 默认值补齐 */
export function resolveTabbarProps(
  props: LhTabbarProps,
): Required<Pick<LhTabbarProps, 'fixed' | 'placeholder' | 'safeAreaInsetBottom'>> &
  Pick<LhTabbarProps, 'modelValue' | 'items'> {
  return {
    ...props,
    fixed: props.fixed ?? LH_TABBAR_DEFAULTS.fixed,
    placeholder: props.placeholder ?? LH_TABBAR_DEFAULTS.placeholder,
    safeAreaInsetBottom: props.safeAreaInsetBottom ?? LH_TABBAR_DEFAULTS.safeAreaInsetBottom,
  }
}

/** items 安全获取（空列表 → []） */
export function normalizeTabbarItems(items: LhTabbarItem[] | undefined): LhTabbarItem[] {
  return items ? items.filter((it) => it != null) : []
}

/** 激活下标钳制（越界 / 负值 / 非整数归零；空列表归零） */
export function clampTabbarIndex(index: number | undefined, total: number): number {
  if (total <= 0) return 0
  if (index == null || Number.isNaN(index)) return 0
  const n = Math.trunc(index)
  if (n < 0) return 0
  if (n >= total) return total - 1
  return n
}

/**
 * 角标格式化：
 * - badge === true → 'dot' 标记（渲染层画圆点，不显示数字）
 * - 数字 > 99 → '99+'
 * - 数字 1-99 → 数字字符串
 * - 0 / 负数 / 未传 → '' （不渲染）
 * - badge 与 dot 同传时 badge 优先
 */
export function formatTabbarBadge(badge?: number | true, dot?: boolean): string {
  if (badge === true) return 'dot'
  if (typeof badge === 'number') {
    if (badge > 99) return '99+'
    if (badge >= 1) return String(Math.trunc(badge))
    return ''
  }
  return dot ? 'dot' : ''
}

/** 项级类名：lh-tabbar__item + --active + --disabled */
export function getTabbarItemClassNames(opts: {
  active: boolean
  disabled?: boolean
}): string[] {
  const classes = ['lh-tabbar__item']
  if (opts.active) classes.push('lh-tabbar__item--active')
  if (opts.disabled) classes.push('lh-tabbar__item--disabled')
  return classes
}

/** 根类名：lh-tabbar + --fixed + --safe-area */
export function getTabbarClassNames(opts: {
  fixed?: boolean
  safeAreaInsetBottom?: boolean
}): string[] {
  const classes = ['lh-tabbar']
  if (opts.fixed) classes.push('lh-tabbar--fixed')
  if (opts.safeAreaInsetBottom) classes.push('lh-tabbar--safe-area')
  return classes
}

/** 项级无障碍标签：默认「{text}，第 {n} 项」；激活项追加「当前」 */
export function getTabbarItemAria(item: LhTabbarItem, index: number, active: boolean): string {
  const base = `${item.text}，第 ${index + 1} 项`
  return active ? `当前${base}` : base
}

/** 占位高度换算：非 fixed 或 placeholder=false → 0（无需占位） */
export function tabbarPlaceholderHeight(fixed: boolean, placeholder: boolean, height: number): number {
  return fixed && placeholder ? height : 0
}

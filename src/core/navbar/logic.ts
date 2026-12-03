/**
 * Navbar 顶部导航栏纯逻辑（框架无关，零 DOM 依赖）
 *
 * 定位是「应用级导航语义」：标题 + 返回 + 操作按钮的存在性判定、
 * 类名与无障碍标签换算。fixed/placeholder 的几何（占位高度 = 渲染高度，
 * 44px 令牌级常量在 styles 里声明）由各端渲染层按类名落地。
 */
import type { LhNavbarProps } from './types'
import { LH_NAVBAR_DEFAULTS } from './types'

export { LH_NAVBAR_DEFAULTS } from './types'

/** props 默认值补齐（非受控件按家族口径给默认） */
export function resolveNavbarProps(props: LhNavbarProps): Required<Pick<LhNavbarProps, 'bordered'>> &
  Pick<LhNavbarProps, 'title' | 'leftText' | 'leftIcon' | 'rightText' | 'rightIcon' | 'fixed' | 'placeholder'> {
  const { bordered = LH_NAVBAR_DEFAULTS.bordered, fixed = false } = props
  return {
    ...props,
    bordered,
    fixed,
    // placeholder 默认跟随 fixed（fixed 占位、非 fixed 无需占位）
    placeholder: props.placeholder ?? fixed,
  }
}

/** 左侧是否渲染（文字/图标任一即渲染；纯渲染判定，不参与点击逻辑） */
export function hasNavbarLeft(props: LhNavbarProps): boolean {
  const hasText = props.leftText != null && props.leftText !== ''
  const hasIcon = props.leftIcon != null && props.leftIcon !== ''
  return hasText || hasIcon
}

/** 右侧是否渲染 */
export function hasNavbarRight(props: LhNavbarProps): boolean {
  const hasText = props.rightText != null && props.rightText !== ''
  const hasIcon = props.rightIcon != null && props.rightIcon !== ''
  return hasText || hasIcon
}

/** 根类名：lh-navbar + fixed/bordered 修饰 */
export function getNavbarClassNames(opts: {
  fixed?: boolean
  bordered?: boolean
}): string[] {
  const classes = ['lh-navbar']
  if (opts.fixed) classes.push('lh-navbar--fixed')
  if (opts.bordered === false) classes.push('lh-navbar--borderless')
  return classes
}

/** 无障碍标签：nav role 的语义标签，自定义优先 */
export function getNavbarAria(customLabel?: string): string {
  return customLabel || 'lh-navbar'
}

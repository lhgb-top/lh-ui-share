/**
 * Navbar 顶部导航栏类型（框架无关契约）
 *
 * API 与原生血脉 D17 的 navbar 对齐（android `LhNavbar`：title /
 * leftText+leftIcon / rightText+rightIcon / bordered + 三槽）。
 */

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhNavbarProps {
  /** 中间标题 */
  title?: string
  /** 左侧按钮文字（与 leftIcon 可同显） */
  leftText?: string
  /** 左侧图标名 */
  leftIcon?: string
  /** 右侧按钮文字（与 rightIcon 可同显） */
  rightText?: string
  /** 右侧图标名 */
  rightIcon?: string
  /** 底部分隔线（默认 true，对齐原生 navbar 令牌） */
  bordered?: boolean
  /** 固定顶部 */
  fixed?: boolean
  /** fixed 时占位防塌陷（默认同 fixed） */
  placeholder?: boolean
}

/** 默认值（各端 LH_NAVBAR_DEFAULTS 对齐） */
export const LH_NAVBAR_DEFAULTS: Required<Pick<LhNavbarProps, 'bordered'>> = {
  bordered: true,
}

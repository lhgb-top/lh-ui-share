/**
 * Countdown 组件类型定义（框架无关）
 */

/** format 支持的令牌：DD 天 / HH 时 / mm 分 / ss 秒 / S 毫秒（三位） */
export type LhCountdownToken = 'DD' | 'HH' | 'mm' | 'ss' | 'S'

/** 时长拆分（各段非负整数；毫秒为 0-999） */
export interface LhCountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  milliseconds: number
}

/** Countdown 类名计算的输入状态 */
export interface LhCountdownState {
  disabled?: boolean
}

/** Countdown 无障碍属性包的输入 */
export interface LhCountdownAriaInput {
  /** 无障碍名称（未传用格式化文案） */
  label?: string
  /** 格式化后的剩余时间文案（作为可达名称兜底） */
  formatted: string
}

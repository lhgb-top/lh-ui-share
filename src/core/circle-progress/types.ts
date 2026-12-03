/**
 * CircleProgress 进度环组件类型（框架无关契约）
 */

/** 描边端点形状 */
export type LhCircleProgressLinecap = 'butt' | 'round' | 'square'

/** 文案格式化函数（与 progress 的 format 同语义） */
export type LhCircleProgressFormatter = (percentage: number) => string

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhCircleProgressProps {
  /** 进度百分比 0-100（受控） */
  modelValue?: number
  /** 环尺寸 px（直径） */
  size?: number
  /** 描边宽度 px */
  strokeWidth?: number
  /** 进度色：单色字符串或渐变色数组（数组首尾作渐变端点） */
  color?: string | string[]
  /** 轨道色（未传走 lh-circle-progress-track 令牌） */
  trackColor?: string
  /** 顺时针（默认 true） */
  clockwise?: boolean
  /** 起始角度（度，0 = 12 点钟方向，顺时针为正） */
  startAngle?: number
  /** 展示默认百分比文案 */
  showText?: boolean
  /** 文案格式化（默认取整百分号） */
  format?: LhCircleProgressFormatter
  /** 描边端点形状（默认 round） */
  linecap?: LhCircleProgressLinecap
  /** 无障碍可达名称 */
  label?: string
}

/** 默认值（各端 LH_CIRCLE_PROGRESS_DEFAULTS 对齐） */
export const LH_CIRCLE_PROGRESS_DEFAULTS: Required<
  Pick<
    LhCircleProgressProps,
    'size' | 'strokeWidth' | 'clockwise' | 'startAngle' | 'showText' | 'linecap'
  >
> = {
  size: 120,
  strokeWidth: 6,
  clockwise: true,
  startAngle: 0,
  showText: true,
  linecap: 'round',
}

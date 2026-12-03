/**
 * CircleProgress 进度环纯逻辑（框架无关，零 DOM 依赖）
 *
 * 复用 progress core 的 clampPercent / getCircleCircumference /
 * formatPercentText / getProgressAria（同源口径，不重造）。本模块负责：
 *   - 环几何换算（半径 / dasharray / 旋转角 / SVG 弧线 path）
 *   - 角度换算（percent → 弧度，供 canvas 消费）
 *   - canvas 2d 绘制（web 与三小程序端的 canvas 2d API 同构，收口于此）
 *   - 颜色归一（单色 / 渐变色组）
 *
 * 坐标口径：startAngle 以 12 点钟方向为 0 度，顺时针为正（与时针一致，
 * 符合直觉）；SVG circle 默认从 3 点钟起笔，消费端用 getCircleRotation
 * 换算 rotate 变换起点。
 */
import type {
  LhCircleProgressFormatter,
  LhCircleProgressLinecap,
  LhCircleProgressProps,
} from './types'
import { LH_CIRCLE_PROGRESS_DEFAULTS } from './types'
import {
  clampPercent,
  formatPercentText,
  getProgressAria,
} from '../progress/logic'
import type { LhAriaAttrs } from '../shared/a11y'

export { LH_CIRCLE_PROGRESS_DEFAULTS } from './types'
export { clampPercent, formatPercentText, getCircleCircumference } from '../progress/logic'

/** 半径：直径减去两侧描边宽度 */
export function getCircleRadius(size: number, strokeWidth: number): number {
  return Math.max((size - strokeWidth) / 2, 0)
}

/** 圆心坐标（size 的正中心） */
export function getCircleCenter(size: number): { cx: number; cy: number } {
  return { cx: size / 2, cy: size / 2 }
}

/**
 * SVG 描边旋转角：把 startAngle（12 点钟为 0）换算为 SVG circle 的
 * rotate 度数（3 点钟为 0）。
 */
export function getCircleRotation(startAngle: number): number {
  return startAngle - 90
}

/**
 * stroke-dasharray / dashoffset：visible 为进度可见长度，
 * 顺/逆时针由消费端 transform scale(-1,1) 或 rotate 方向承担。
 */
export function getCircleDashArray(
  circumference: number,
  percent: number,
): { dasharray: string; dashoffset: number } {
  const clamped = clampPercent(percent)
  const visible = (circumference * clamped) / 100
  return {
    dasharray: `${visible} ${circumference}`,
    dashoffset: 0,
  }
}

/** 角度（度）→ 弧度 */
export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/**
 * 进度 → 扫过角度（度，0-360，已钳制）。
 * clockwise=false 时返回负角度，canvas arc 的 counterclockwise 直接消费。
 */
export function percentToSweepAngle(
  percent: number,
  clockwise = true,
): number {
  const angle = (clampPercent(percent) / 100) * 360
  return clockwise ? angle : -angle
}

/**
 * 起始角弧度（canvas 坐标：3 点钟为 0、顺时针为正）。
 * startAngle 以 12 点钟为 0 → 减 90 度归一。
 */
export function getStartRadians(startAngle: number): number {
  return degreesToRadians(startAngle - 90)
}

/**
 * SVG 弧线 path 串：从 startDeg 画到 endDeg（均为「12 点钟为 0、顺时针为
 * 正」口径，内部归一为 SVG 坐标）。
 */
export function getArcPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const toPoint = (deg: number) => {
    const rad = degreesToRadians(deg - 90)
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]
  }
  const [x1, y1] = toPoint(startDeg)
  const [x2, y2] = toPoint(endDeg)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`
}

/** 颜色归一：单色 → [c]；数组去空 */
export function resolveCircleColors(
  color: string | string[] | undefined,
): { isGradient: boolean; colors: string[]; solid: string } {
  if (Array.isArray(color)) {
    const colors = color.map((c) => String(c ?? '').trim()).filter(Boolean)
    if (colors.length >= 2) {
      return { isGradient: true, colors, solid: colors[0] }
    }
    if (colors.length === 1) {
      return { isGradient: false, colors, solid: colors[0] }
    }
    return { isGradient: false, colors: [], solid: '' }
  }
  const solid = typeof color === 'string' ? color.trim() : ''
  return { isGradient: false, colors: solid ? [solid] : [], solid }
}

/** 默认文案：取整百分号（格式化器优先；一律钳制，与 dasharray/aria 同口径） */
export function formatCircleText(
  percent: number,
  format?: LhCircleProgressFormatter,
): string {
  return format ? format(clampPercent(percent)) : formatPercentText(clampPercent(percent))
}

/** 根类名：lh-circle-progress + 无文案修饰 */
export function getCircleProgressClassNames(opts: { showText?: boolean } = {}): string[] {
  const classes = ['lh-circle-progress']
  if (opts.showText === false) classes.push('lh-circle-progress--no-text')
  return classes
}

/** 无障碍属性包：role=progressbar + 值域（复用 progress 口径） */
export function getCircleProgressAria(options: {
  percentage: number
  label?: string
}): LhAriaAttrs {
  return getProgressAria({
    percentage: clampPercent(options.percentage),
    label: options.label,
  })
}

/** canvas 2d 绘制参数（drawCircleTrack / drawCircleArc 共用） */
export interface LhCircleDrawOptions {
  /** canvas 2d 上下文 */
  ctx: CanvasRenderingContext2D
  /** 环尺寸（直径） */
  size: number
  /** 描边宽度 */
  strokeWidth: number
  /** 起始角度（12 点钟为 0，顺时针为正） */
  startAngle?: number
  /** 顺时针 */
  clockwise?: boolean
  /** 端点形状 */
  linecap?: LhCircleProgressLinecap
}

/** 绘制轨道圆（底层灰圈） */
export function drawCircleTrack(
  opts: LhCircleDrawOptions & { color: string },
): void {
  const { ctx, size, strokeWidth, color, linecap = 'round' } = opts
  const { cx, cy } = getCircleCenter(size)
  const radius = getCircleRadius(size, strokeWidth)
  ctx.save()
  ctx.lineWidth = strokeWidth
  ctx.strokeStyle = color
  ctx.lineCap = linecap
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

/**
 * 绘制进度弧（上层彩圈）。
 *
 * canvas arc 的 counterclockwise 参数与顺时针口径换算：
 * clockwise=false 时扫描角取负并令 counterclockwise=true。
 */
export function drawCircleArc(
  opts: LhCircleDrawOptions & {
    /** 进度百分比 0-100 */
    percent: number
    /** 单色或渐变色组 */
    colors: string[]
  },
): void {
  const {
    ctx,
    size,
    strokeWidth,
    percent,
    colors,
    startAngle = 0,
    clockwise = true,
    linecap = 'round',
  } = opts
  if (colors.length === 0) return
  const { cx, cy } = getCircleCenter(size)
  const radius = getCircleRadius(size, strokeWidth)
  const startRad = getStartRadians(startAngle)
  const sweep = percentToSweepAngle(percent, true)
  const endRad = startRad + degreesToRadians(Math.abs(sweep))
  const counter = !clockwise

  ctx.save()
  ctx.lineWidth = strokeWidth
  ctx.lineCap = linecap
  if (colors.length >= 2) {
    const gradient = ctx.createLinearGradient(0, 0, size, size)
    colors.forEach((c, i) => {
      gradient.addColorStop(i / (colors.length - 1), c)
    })
    ctx.strokeStyle = gradient
  } else {
    ctx.strokeStyle = colors[0]
  }
  ctx.beginPath()
  if (counter) {
    // 逆时针：arc 从 startRad 逆扫到 startRad - sweepAngle
    ctx.arc(cx, cy, radius, startRad - degreesToRadians(sweep), startRad, true)
  } else {
    ctx.arc(cx, cy, radius, startRad, endRad, false)
  }
  ctx.stroke()
  ctx.restore()
}

/** Props 契约归一（供各端统一调用） */
export function resolveCircleProgressProps(
  props: LhCircleProgressProps,
): {
  percent: number
  size: number
  strokeWidth: number
  clockwise: boolean
  startAngle: number
  showText: boolean
  linecap: LhCircleProgressLinecap
} {
  return {
    percent: clampPercent(props.modelValue ?? 0),
    size: props.size ?? LH_CIRCLE_PROGRESS_DEFAULTS.size,
    strokeWidth: props.strokeWidth ?? LH_CIRCLE_PROGRESS_DEFAULTS.strokeWidth,
    clockwise: props.clockwise ?? LH_CIRCLE_PROGRESS_DEFAULTS.clockwise,
    startAngle: props.startAngle ?? LH_CIRCLE_PROGRESS_DEFAULTS.startAngle,
    showText: props.showText ?? LH_CIRCLE_PROGRESS_DEFAULTS.showText,
    linecap: props.linecap ?? LH_CIRCLE_PROGRESS_DEFAULTS.linecap,
  }
}

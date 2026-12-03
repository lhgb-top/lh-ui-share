/**
 * Signature 签名组件类型（框架无关契约）
 */

/** 笔迹点（端侧 touch/pointer 事件归一后的点） */
export interface LhSignaturePoint {
  /** x 坐标（画布坐标系，相对组件左上） */
  x: number
  /** y 坐标 */
  y: number
  /** 时间戳（performance.now / Date.now，用于速度采样） */
  t?: number
}

/** 绘制选项 */
export interface LhSignatureDrawOptions {
  /** 画布 2d 上下文 */
  ctx: CanvasRenderingContext2D
  /** 线宽（默认 3） */
  lineWidth?: number
  /** 笔色（默认走令牌兜底色，由端侧传入） */
  color?: string
}

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhSignatureProps {
  /** 笔色 */
  penColor?: string
  /** 线宽（默认 3） */
  lineWidth?: number
  /** 背景色 */
  backgroundColor?: string
  /** 禁用绘制 */
  disabled?: boolean
  /** 辅助线（基准线） */
  guideline?: boolean
  /** 画布高度 px（默认 200） */
  height?: number
  /** 橡皮擦模式（擦除路径） */
  eraser?: boolean
}

/** 默认值（各端 LH_SIGNATURE_DEFAULTS 对齐） */
export const LH_SIGNATURE_DEFAULTS: Required<
  Pick<LhSignatureProps, 'lineWidth' | 'disabled' | 'guideline' | 'height' | 'eraser'>
> = {
  lineWidth: 3,
  disabled: false,
  guideline: false,
  height: 200,
  eraser: false,
}

/** 笔迹快照（undo 栈的最小单元：可直接重绘整幅画的位图或路径组） */
export interface LhSignatureStroke {
  /** 一笔的连续点序列 */
  points: LhSignaturePoint[]
}

/** 画布数据快照（用于 undo / 跨端重绘） */
export interface LhSignatureSnapshot {
  strokes: LhSignatureStroke[]
}

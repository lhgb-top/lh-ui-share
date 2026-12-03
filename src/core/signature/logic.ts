/**
 * Signature 签名纯逻辑（框架无关，零 DOM 依赖）
 *
 * canvas 2d 全端统一：本模块提供笔迹平滑（二次贝塞尔插值）、点重采样、
 * 空白判定与重绘调度；触控事件映射（web pointer/touch ↔ MP touch）由
 * 各端组件层归一为 LhSignaturePoint 后喂入。undo 以快照（位图或路径组）
 * 由端侧维护，core 提供 pushing/出栈口径的纯辅助。
 */
import type {
  LhSignatureDrawOptions,
  LhSignaturePoint,
  LhSignatureSnapshot,
  LhSignatureStroke,
} from './types'

export { LH_SIGNATURE_DEFAULTS } from './types'

/** 点间距（px）：小于该值视为同一点抖动，丢弃 */
const LH_SIGNATURE_MIN_DIST = 2

/** 两点距离 */
export function pointDistance(a: LhSignaturePoint, b: LhSignaturePoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** 点重采样：相邻点过近时丢弃（去抖动） */
export function dedupePoints(points: LhSignaturePoint[]): LhSignaturePoint[] {
  if (points.length === 0) return []
  const out: LhSignaturePoint[] = [points[0]]
  for (let i = 1; i < points.length; i++) {
    if (pointDistance(out[out.length - 1], points[i]) >= LH_SIGNATURE_MIN_DIST) {
      out.push(points[i])
    }
  }
  return out
}

/**
 * 笔迹平滑绘制：相邻三点用二次贝塞尔插值（中点作锚点，前一点作控制点），
 * 视觉无折线。端侧在 pointermove 时调用 drawSmoothSegment(ctx, prevTwo, current)。
 */
export function drawSmoothSegment(
  opts: LhSignatureDrawOptions,
  prev: LhSignaturePoint,
  curr: LhSignaturePoint,
): void {
  const { ctx, lineWidth = 3, color } = opts
  const midX = (prev.x + curr.x) / 2
  const midY = (prev.y + curr.y) / 2
  ctx.save()
  ctx.lineWidth = lineWidth
  if (color) ctx.strokeStyle = color
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(prev.x, prev.y)
  ctx.quadraticCurveTo(prev.x, prev.y, midX, midY)
  ctx.stroke()
  ctx.restore()
}

/**
 * 绘制完整一笔（从点序列重绘）：首段直线起笔，后续段贝塞尔平滑。
 * 用于 undo 恢复 / 跨端重绘。
 */
export function drawStroke(
  opts: LhSignatureDrawOptions,
  stroke: LhSignatureStroke,
): void {
  const { points } = stroke
  if (points.length === 0) return
  const { ctx, lineWidth = 3, color } = opts
  const sampled = dedupePoints(points)
  if (sampled.length === 0) return
  ctx.save()
  ctx.lineWidth = lineWidth
  if (color) ctx.strokeStyle = color
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(sampled[0].x, sampled[0].y)
  if (sampled.length === 1) {
    // 单点：绘制圆点（lineCap=round 的零长线段）
    ctx.lineTo(sampled[0].x + 0.1, sampled[0].y + 0.1)
    ctx.stroke()
    ctx.restore()
    return
  }
  for (let i = 1; i < sampled.length - 1; i++) {
    const midX = (sampled[i].x + sampled[i + 1].x) / 2
    const midY = (sampled[i].y + sampled[i + 1].y) / 2
    ctx.quadraticCurveTo(sampled[i].x, sampled[i].y, midX, midY)
  }
  // 末段：最后两点直线收笔
  const last = sampled[sampled.length - 1]
  ctx.lineTo(last.x, last.y)
  ctx.stroke()
  ctx.restore()
}

/** 绘制基准辅助线（水平虚线，位于画布偏下 2/3 处） */
export function drawSignatureGuideline(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color = '#E5E6EB',
): void {
  const y = height * 0.66
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.setLineDash([6, 6])
  ctx.beginPath()
  ctx.moveTo(0, y)
  ctx.lineTo(width, y)
  ctx.stroke()
  ctx.restore()
}

/**
 * 空白判定：像素数据全为背景色则空白。
 * 端侧传入 ImageData.data（Uint8ClampedArray）与背景色 RGBA。
 */
export function isCanvasBlank(
  data: Uint8ClampedArray | number[],
  bgColor?: { r: number; g: number; b: number; a?: number },
): boolean {
  if (data.length === 0) return true
  // 无背景色参照：找任意非全透明像素
  if (!bgColor) {
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] !== 0) return false
    }
    return true
  }
  const { r, g, b, a = 255 } = bgColor
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] !== r || data[i + 1] !== g || data[i + 2] !== b || data[i + 3] !== a) {
      return false
    }
  }
  return true
}

/** 快照辅助：push 一笔（返回新数组，符合不可变约定） */
export function pushStroke(
  snapshot: LhSignatureSnapshot,
  stroke: LhSignatureStroke,
): LhSignatureSnapshot {
  return { strokes: [...snapshot.strokes, stroke] }
}

/** 快照辅助：撤销最后一笔 */
export function undoStroke(snapshot: LhSignatureSnapshot): LhSignatureSnapshot {
  return { strokes: snapshot.strokes.slice(0, -1) }
}

/** 快照是否为空（无笔迹或全为空笔） */
export function isSnapshotEmpty(snapshot: LhSignatureSnapshot): boolean {
  return snapshot.strokes.length === 0 || snapshot.strokes.every((s) => s.points.length === 0)
}

/**
 * 快照 → dataURL 重绘：在离屏 ctx 上按尺寸重绘全部笔迹，
 * 端侧再走 canvas.toDataURL。返回 ctx 供端侧导出。
 */
export function redrawSnapshot(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  snapshot: LhSignatureSnapshot,
  options: { lineWidth?: number; color?: string; backgroundColor?: string; guideline?: boolean } = {},
): void {
  const { lineWidth = 3, color, backgroundColor, guideline = false } = options
  ctx.clearRect(0, 0, width, height)
  if (backgroundColor) {
    ctx.fillStyle = backgroundColor
    ctx.fillRect(0, 0, width, height)
  }
  if (guideline) drawSignatureGuideline(ctx, width, height)
  for (const stroke of snapshot.strokes) {
    drawStroke({ ctx, lineWidth, color }, stroke)
  }
}

/**
 * 笔迹归一：把端侧事件坐标（可为 css 像素 / 物理像素）按比例换算到
 * 画布坐标系。
 */
export function toSignaturePoint(
  clientX: number,
  clientY: number,
  layoutX: number,
  layoutY: number,
  scale = 1,
): LhSignaturePoint {
  return {
    x: (clientX - layoutX) * scale,
    y: (clientY - layoutY) * scale,
  }
}

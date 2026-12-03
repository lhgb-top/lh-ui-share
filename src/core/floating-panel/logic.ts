/**
 * FloatingPanel 悬浮面板纯逻辑（框架无关，零 DOM 依赖）
 *
 * 核心是锚点几何：百分比锚点按视口高度换算 px、高度 → 最近锚点的吸附换算、
 * 拖拽过程中的高度钳制与越档判定。触控事件（web pointer/touch ↔ MP touch）
 * 由各端组件层归一后喂入本模块的纯函数。
 */
import type {
  LhFloatingPanelAnchor,
  LhFloatingPanelAnchors,
  LhFloatingPanelProps,
} from './types'
import { LH_FLOATING_PANEL_DEFAULTS } from './types'

export { LH_FLOATING_PANEL_DEFAULTS } from './types'

/** 单个锚点 → px（百分比字符串按视口高度换算） */
export function anchorToPx(
  anchor: LhFloatingPanelAnchor,
  viewportHeight: number,
): number {
  if (typeof anchor === 'number') return Math.max(anchor, 0)
  const raw = String(anchor).trim()
  if (raw.endsWith('%')) {
    const ratio = Number(raw.slice(0, -1))
    if (Number.isNaN(ratio)) return 0
    return Math.max((viewportHeight * ratio) / 100, 0)
  }
  const px = Number(raw)
  return Number.isNaN(px) ? 0 : Math.max(px, 0)
}

/**
 * 锚点列表归一：换算 px + 升序 + 去重（同高度只留一个）。
 * 空列表回退默认 [60, viewport * 0.4]。
 */
export function normalizeAnchors(
  anchors: LhFloatingPanelAnchor[] | undefined,
  viewportHeight: number,
): LhFloatingPanelAnchors {
  const raw = anchors && anchors.length > 0 ? anchors : LH_FLOATING_PANEL_DEFAULTS.anchors
  const pxList = raw.map((a) => anchorToPx(a, viewportHeight))
  const sorted = [...new Set(pxList)].sort((a, b) => a - b)
  return { px: sorted, raw }
}

/**
 * 高度 → 最近锚点下标（距离最小；并列取较低锚点）。
 */
export function nearestAnchorIndex(height: number, pxAnchors: number[]): number {
  if (pxAnchors.length === 0) return 0
  let best = 0
  let bestDist = Infinity
  for (let i = 0; i < pxAnchors.length; i++) {
    const dist = Math.abs(pxAnchors[i] - height)
    if (dist < bestDist) {
      bestDist = dist
      best = i
    }
  }
  return best
}

/** 高度钳制到锚点区间（不低于最小锚点、不高于最大锚点） */
export function clampPanelHeight(height: number, pxAnchors: number[]): number {
  if (pxAnchors.length === 0) return 0
  const min = pxAnchors[0]
  const max = pxAnchors[pxAnchors.length - 1]
  return Math.min(max, Math.max(min, height))
}

/**
 * 拖拽中高度换算：起点高度 + 起点指针 y 与当前指针 y 的差值。
 * 拖拽方向向下（y 增大）面板收低，向上（y 减小）面板升高。
 */
export function computeDragHeight(
  startHeight: number,
  startY: number,
  currentY: number,
  pxAnchors: number[],
): number {
  const next = startHeight + (startY - currentY)
  return clampPanelHeight(next, pxAnchors)
}

/**
 * 松手后吸附：拖拽高度 → 最近锚点。越档阈值默认为相邻锚点间距的一半，
 * 超过即吸附到下一档（nearestAnchorIndex 已天然实现该语义）。
 */
export function resolveSnapIndex(
  height: number,
  pxAnchors: number[],
): number {
  return nearestAnchorIndex(height, pxAnchors)
}

/** 当前档位对应的高度 */
export function anchorHeightAt(index: number, pxAnchors: number[]): number {
  const i = Math.min(Math.max(index, 0), Math.max(pxAnchors.length - 1, 0))
  return pxAnchors[i] ?? 0
}

/** 根类名：lh-floating-panel + 禁用修饰 */
export function getFloatingPanelClassNames(opts: { disabled?: boolean } = {}): string[] {
  const classes = ['lh-floating-panel']
  if (opts.disabled) classes.push('lh-floating-panel--disabled')
  return classes
}

/** 内容区可拖拽时加修饰（供头部/内容区两套交互样式区分） */
export function getContentDraggableClass(contentDraggable: boolean): string {
  return contentDraggable ? 'lh-floating-panel--content-draggable' : ''
}

/** 无障碍标签兜底：自定义优先，否则「悬浮面板 第 i/N 档」 */
export function getFloatingPanelAria(
  label: string | undefined,
  index: number,
  total: number,
): string {
  if (label) return label
  if (total <= 0) return '悬浮面板'
  return `悬浮面板 第 ${Math.min(Math.max(index + 1, 1), total)} / ${total} 档`
}

/** Props 契约归一（供各端统一调用） */
export function resolveFloatingPanelProps(
  props: LhFloatingPanelProps,
): {
  contentDraggable: boolean
  safeAreaInsetBottom: boolean
  disabled: boolean
} {
  return {
    contentDraggable: props.contentDraggable ?? LH_FLOATING_PANEL_DEFAULTS.contentDraggable,
    safeAreaInsetBottom:
      props.safeAreaInsetBottom ?? LH_FLOATING_PANEL_DEFAULTS.safeAreaInsetBottom,
    disabled: props.disabled ?? LH_FLOATING_PANEL_DEFAULTS.disabled,
  }
}

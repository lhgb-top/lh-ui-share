/**
 * ImagePreview 图片预览纯逻辑（框架无关，零 DOM 依赖）
 *
 * 跨端形态分工：web 三端自绘（portal + 手势），三小程序端降级为原生
 * previewImage 薄壳（缩放与滑动免费获得）；本模块只管下标换算、缩放
 * 钳制与拖拽边界——两端共用同一份换算真源。
 */
import type { LhImagePreviewProps } from './types'
import { LH_IMAGE_PREVIEW_DEFAULTS } from './types'

export { LH_IMAGE_PREVIEW_DEFAULTS } from './types'

/** 关闭态哨兵：modelValue < 0 视为关闭 */
export const LH_IMAGE_PREVIEW_CLOSED = -1

/** 预览是否打开（modelValue >= 0 且图片列表非空） */
export function isPreviewOpen(
  current: number | undefined,
  total: number,
): boolean {
  return (current ?? LH_IMAGE_PREVIEW_CLOSED) >= 0 && total > 0
}

/**
 * 下标换算：loop 时按总数取模回绕（含负数），否则钳制到边界。
 * 空列表或关闭态返回 -1。
 */
export function resolveImagePreviewIndex(
  index: number,
  total: number,
  loop: boolean,
): number {
  if (total <= 0) return LH_IMAGE_PREVIEW_CLOSED
  if (loop) {
    return ((index % total) + total) % total
  }
  return Math.min(total - 1, Math.max(0, index))
}

/** 上一张 / 下一张目标下标（-1 表示无更多且非循环） */
export function getPrevIndex(
  current: number,
  total: number,
  loop: boolean,
): number {
  if (total <= 0) return LH_IMAGE_PREVIEW_CLOSED
  if (current > 0) return current - 1
  return loop ? total - 1 : LH_IMAGE_PREVIEW_CLOSED
}

export function getNextIndex(
  current: number,
  total: number,
  loop: boolean,
): number {
  if (total <= 0) return LH_IMAGE_PREVIEW_CLOSED
  if (current < total - 1) return current + 1
  return loop ? 0 : LH_IMAGE_PREVIEW_CLOSED
}

/** 缩放钳制 */
export function clampScale(
  scale: number,
  min = LH_IMAGE_PREVIEW_DEFAULTS.minZoom,
  max = LH_IMAGE_PREVIEW_DEFAULTS.maxZoom,
): number {
  if (Number.isNaN(scale)) return min
  return Math.min(max, Math.max(min, scale))
}

/**
 * 拖拽边界钳制：图片放大后居中可视，平移不露出边缘。
 *
 * @param x/y 当前平移量（相对中心）
 * @param scale 当前缩放
 * @param imageSize 图片展示尺寸（未缩放）
 * @param viewport 视口（容器）尺寸
 */
export function clampPan(
  x: number,
  y: number,
  scale: number,
  imageSize: { width: number; height: number },
  viewport: { width: number; height: number },
): { x: number; y: number } {
  // 缩放后的展示尺寸与视口的差值即最大可平移距离（单边）
  const maxX = Math.max(((imageSize.width * scale - viewport.width) / 2), 0)
  const maxY = Math.max(((imageSize.height * scale - viewport.height) / 2), 0)
  return {
    x: Math.min(maxX, Math.max(-maxX, x)),
    y: Math.min(maxY, Math.max(-maxY, y)),
  }
}

/** 根类名：lh-image-preview + 可见修饰 */
export function getImagePreviewClassNames(opts: { visible?: boolean } = {}): string[] {
  const classes = ['lh-image-preview']
  if (opts.visible) classes.push('lh-image-preview--visible')
  return classes
}

/** 下标文案（如「1 / 5」；空列表返回空串） */
export function getImagePreviewIndexText(
  current: number,
  total: number,
): string {
  if (total <= 0 || current < 0) return ''
  return `${current + 1} / ${total}`
}

/** 无障碍标签兜底：自定义优先，否则「图片预览 第 i / N 张」 */
export function getImagePreviewAria(
  label: string | undefined,
  current: number,
  total: number,
): string {
  if (label) return label
  if (total <= 0) return '图片预览'
  return `图片预览 第 ${Math.min(Math.max(current + 1, 1), total)} / ${total} 张`
}

/** Props 契约归一（供各端统一调用） */
export function resolveImagePreviewProps(
  props: LhImagePreviewProps,
): {
  images: string[]
  current: number
  loop: boolean
  showIndex: boolean
  swipeDuration: number
  closeOnPressOverlay: boolean
  showClose: boolean
  minZoom: number
  maxZoom: number
} {
  const images = (props.images ?? [])
    .map((img) => (typeof img === 'string' ? img : String(img ?? '')))
    .filter(Boolean)
  const current = props.modelValue ?? LH_IMAGE_PREVIEW_CLOSED
  return {
    images,
    current,
    loop: props.loop ?? LH_IMAGE_PREVIEW_DEFAULTS.loop,
    showIndex: props.showIndex ?? LH_IMAGE_PREVIEW_DEFAULTS.showIndex,
    swipeDuration: props.swipeDuration ?? LH_IMAGE_PREVIEW_DEFAULTS.swipeDuration,
    closeOnPressOverlay:
      props.closeOnPressOverlay ?? LH_IMAGE_PREVIEW_DEFAULTS.closeOnPressOverlay,
    showClose: props.showClose ?? LH_IMAGE_PREVIEW_DEFAULTS.showClose,
    minZoom: props.minZoom ?? LH_IMAGE_PREVIEW_DEFAULTS.minZoom,
    maxZoom: props.maxZoom ?? LH_IMAGE_PREVIEW_DEFAULTS.maxZoom,
  }
}

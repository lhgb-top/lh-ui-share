import type {
  LhCarouselAriaInput,
  LhCarouselIndicator,
  LhCarouselIndicatorPosition,
  LhCarouselState,
} from './types'

/**
 * Carousel 组件纯函数（框架无关）
 *
 * 页序换算（loop 取模 / 边界钳制）、触摸位移 → 目标页、autoplay 计时推进。
 * 各端的渲染载体不同（web translateX 自绘 / 三小程序 swiper 封装），本层只管
 * 「页序数学」与类名 / aria。
 */

/** 合法指示器形态白名单（非法值降级 dots） */
const VALID_INDICATORS: readonly LhCarouselIndicator[] = ['dots', 'none']

/** 合法指示器位置白名单（非法值降级 bottom） */
const VALID_INDICATOR_POSITIONS: readonly LhCarouselIndicatorPosition[] = ['bottom', 'overlay']

/** 触摸位移占页宽的比例阈值：超过即翻页（默认 0.2） */
export const LH_CAROUSEL_SWIPE_RATIO = 0.2

/** 触摸速度阈值（px/ms）：快滑即使位移不足阈值也翻页 */
export const LH_CAROUSEL_FLICK_VELOCITY = 0.5

/**
 * 归一当前页序号：loop 时取模（负数也回绕到 [0, count)）；
 * 非 loop 时钳制到 [0, count)。count ≤ 0 时恒返回 0。
 */
export function normalizePageIndex(index: number, count: number, loop: boolean): number {
  if (!Number.isFinite(index) || count <= 0) return 0
  if (loop) {
    const mod = ((index % count) + count) % count
    return Math.floor(mod)
  }
  return Math.min(Math.max(Math.floor(index), 0), count - 1)
}

/** 下一个 / 上一个页序号（loop 回绕；非 loop 钳制边界，到边返回 null 表示不切换） */
export function nextPageIndex(
  index: number,
  count: number,
  loop: boolean,
  direction: 1 | -1,
): number | null {
  if (count <= 0) return null
  const target = index + direction
  if (loop) return normalizePageIndex(target, count, true)
  if (target < 0 || target > count - 1) return null
  return target
}

/**
 * 触摸位移 → 目标页：位移超阈值（页宽 × swipeRatio）或速度超 flick 阈值即翻页。
 *
 * @param currentIndex 当前页
 * @param dragX 横向位移（px，负为向左滑 = 显示下一页）
 * @param pageWidth 页宽 px
 * @param durationMs 本次拖拽累计时长 ms（速度分母；0 时视为非快滑）
 * @returns 目标页（无翻页时返回 currentIndex）
 */
export function resolveSwipeTarget(
  currentIndex: number,
  dragX: number,
  pageWidth: number,
  durationMs: number,
  loop: boolean,
  count: number,
): number {
  if (pageWidth <= 0 || count <= 0) return currentIndex
  const ratioThreshold = pageWidth * LH_CAROUSEL_SWIPE_RATIO
  const velocity = durationMs > 0 ? Math.abs(dragX) / durationMs : 0
  const crossed = Math.abs(dragX) > ratioThreshold || velocity > LH_CAROUSEL_FLICK_VELOCITY
  if (!crossed) return currentIndex
  // 向左滑（dragX < 0）→ 下一页；向右滑 → 上一页
  const direction: 1 | -1 = dragX < 0 ? 1 : -1
  return nextPageIndex(currentIndex, count, loop, direction) ?? currentIndex
}

/** autoplay 计时步进：到点返回下一页序号（无页可进时返回 null，UI 层暂停计时） */
export function stepAutoplay(
  index: number,
  count: number,
  loop: boolean,
): number | null {
  return nextPageIndex(index, count, loop, 1)
}

/** Carousel 类名列表（BEM） */
export function getCarouselClassNames(state: Partial<LhCarouselState> = {}): string[] {
  const indicator =
    state.indicator && VALID_INDICATORS.includes(state.indicator) ? state.indicator : 'dots'
  const position = state.indicatorPosition &&
      VALID_INDICATOR_POSITIONS.includes(state.indicatorPosition)
    ? state.indicatorPosition
    : 'bottom'
  const classes = ['lh-carousel', `lh-carousel--indicator-${indicator}`]
  if (indicator !== 'none') classes.push(`lh-carousel--indicator-${position}`)
  if (state.disabled) classes.push('lh-carousel--disabled')
  return classes
}

/** 指示器点类名（激活态修饰） */
export function getCarouselDotClassNames(active: boolean): string[] {
  const classes = ['lh-carousel__dot']
  if (active) classes.push('lh-carousel__dot--active')
  return classes
}

/** Carousel 无障碍属性包：role="region" + aria-roledescription="carousel" + 页码播报 */
export function getCarouselAria(input: LhCarouselAriaInput): Record<string, string> {
  const label = input.label || `轮播，第 ${input.current + 1} 页，共 ${input.count} 页`
  return {
    role: 'region',
    'aria-roledescription': 'carousel',
    'aria-label': label,
  }
}

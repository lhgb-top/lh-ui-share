import type { LhListRects, LhListState, LhListStateInput } from './types'

/**
 * List 组件纯函数（框架无关）
 *
 * 触底判定（scrollTop + clientHeight ≥ scrollHeight - offset 的纯数学）、
 * 状态机（idle → loading → finished / error，error 优先展示）与类名 / aria。
 * 各端的滚动载体不同（web 滚动容器监听 / 三小程序 scroll-view scrolltolower），
 * 本层只管「触底数学」与状态归一。
 */

/** 触底提前量默认值（px）：距底部不足该距离即触发 load */
export const LH_LIST_OFFSET_DEFAULT = 100

/**
 * 状态机归一：error 优先展示（用户需感知失败并可重试），其次 loading，
 * 再次 finished，皆非则为 idle。
 */
export function resolveListState(input: Partial<LhListStateInput> = {}): LhListState {
  if (input.error) return 'error'
  if (input.loading) return 'loading'
  if (input.finished) return 'finished'
  return 'idle'
}

/**
 * 触底判定：scrollTop + clientHeight ≥ scrollHeight - offset。
 * 任一度量非有限数或可视高度 ≤ 0 时保守返回 false（不误触发）。
 */
export function isListScrolledToBottom(rects: Partial<LhListRects>, offset = LH_LIST_OFFSET_DEFAULT): boolean {
  const { scrollTop, clientHeight, scrollHeight } = rects
  if (
    typeof scrollTop !== 'number' ||
    typeof clientHeight !== 'number' ||
    typeof scrollHeight !== 'number' ||
    !Number.isFinite(scrollTop) ||
    !Number.isFinite(clientHeight) ||
    !Number.isFinite(scrollHeight)
  ) {
    return false
  }
  if (clientHeight <= 0 || scrollHeight <= 0) return false
  return scrollTop + clientHeight >= scrollHeight - offset
}

/**
 * 是否应触发 load：仅在空闲态且已触底时为真（loading / finished / error 不重入，
 * error 需用户点重试）。
 */
export function shouldListLoadMore(
  state: LhListState,
  rects: Partial<LhListRects>,
  offset = LH_LIST_OFFSET_DEFAULT,
): boolean {
  return state === 'idle' && isListScrolledToBottom(rects, offset)
}

/**
 * 空态判定：finished 且使用方声明无内容时展示 emptyText；
 * hasContent 传 null 表示「内容计数不可得」（部分小程序端拿不到默认插槽
 * 子节点清单），此时保守不展示空态。
 */
export function resolveListShowEmpty(
  state: LhListState,
  emptyText: string | undefined,
  hasContent: boolean | null,
): boolean {
  if (state !== 'finished') return false
  if (!emptyText) return false
  if (hasContent === null) return false
  return !hasContent
}

/** List 类名列表（BEM：根 + 状态修饰） */
export function getListClassNames(state: LhListState = 'idle'): string[] {
  const classes = ['lh-list']
  if (state === 'loading') classes.push('lh-list--loading')
  if (state === 'finished') classes.push('lh-list--finished')
  if (state === 'error') classes.push('lh-list--error')
  return classes
}

/** 底部各区的可见性（loading 指示 / finished 文案 / error 重试） */
export function getListFooterVisibility(state: LhListState): {
  loading: boolean
  finished: boolean
  error: boolean
} {
  return {
    loading: state === 'loading',
    finished: state === 'finished',
    error: state === 'error',
  }
}

/** List 无障碍属性包：aria-busy 反映加载中（可达名称由使用方 ariaLabel 提供） */
export function getListAria(input: { label?: string; state?: LhListState } = {}): Record<string, string> {
  const attrs: Record<string, string> = {
    'aria-busy': input.state === 'loading' ? 'true' : 'false',
  }
  if (input.label) attrs['aria-label'] = input.label
  return attrs
}

import { clampString } from '../input/logic'
import type {
  LhSearchProps,
  LhSearchShape,
  LhSearchState,
  LhSearchThrottleOptions,
} from './types'

/**
 * Search 组件纯函数（框架无关）
 *
 * input 的搜索语义壳：防抖触发（窗口内多次输入合并为一次回调）、搜索键
 * 判定（Enter / 小程序 confirm-type=search 由端映射）、类名计算（复用
 * input 的 focus / disabled 修饰口径）、清除按钮显隐与取消按钮渲染判定。
 * 各端只写响应式胶水，本层不持有任何框架引用。
 */

/** 防抖合并窗口默认值（ms）：窗口内多次输入合并为一次 onChange 回调 */
export const LH_SEARCH_THROTTLE_DEFAULT_MS = 300

/** 默认形状 */
export const LH_SEARCH_SHAPE_DEFAULT: LhSearchShape = 'round'

/**
 * 防抖触发器：trailing 合并——窗口内多次 push 只在窗口结束时回调最后一次值。
 * 端侧把 input 事件接 push，把失焦 / 提交接 flush（立即吐出待合并值）。
 * 返回 cancel 供组件卸载时丢弃未发出的值。
 */
export function createSearchThrottle(
  onEmit: (value: string) => void,
  options: LhSearchThrottleOptions = {},
): { push: (value: string) => void; flush: () => void; cancel: () => void } {
  const windowMs =
    typeof options.windowMs === 'number' && Number.isFinite(options.windowMs) && options.windowMs > 0
      ? options.windowMs
      : LH_SEARCH_THROTTLE_DEFAULT_MS
  let pending: { value: string } | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  const clearTimer = (): void => {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  const flush = (): void => {
    clearTimer()
    if (pending) {
      const { value } = pending
      pending = null
      onEmit(value)
    }
  }

  return {
    push(value: string): void {
      pending = { value }
      clearTimer()
      timer = setTimeout(flush, windowMs)
    },
    flush,
    cancel(): void {
      clearTimer()
      pending = null
    },
  }
}

/**
 * 搜索键判定：web 的 Enter（含 IME 组合态忽略—— compositionend 之前不提交，
 * 由端层 isComposing 守卫；本函数只判键名）。
 * 小程序端 confirm-type=search 的 bindconfirm 由端映射到 onSearch，不经此函数。
 */
export function isSearchSubmitKey(key: string): boolean {
  return key === 'Enter'
}

/** 输入值归一：maxLength 截断（复用 input 的 clampString 口径） */
export function clampSearchValue(value: string, maxLength?: number): string {
  return clampString(value, maxLength)
}

/** Search 类名列表（BEM：根 + 形状 / 聚焦 / 禁用 / 只读修饰） */
export function getSearchClassNames(state: Partial<LhSearchState> & { shape?: LhSearchShape } = {}): string[] {
  const classes = ['lh-search']
  const shape = state.shape ?? LH_SEARCH_SHAPE_DEFAULT
  classes.push(`lh-search--${shape}`)
  if (state.focused) classes.push('lh-search--focused')
  if (state.disabled) classes.push('lh-search--disabled')
  if (state.readonly) classes.push('lh-search--readonly')
  return classes
}

/** 清除按钮显隐：clearable 且有值且可交互（禁用 / 只读都不显示；端侧 props 为可选布尔） */
export function shouldShowSearchClear(
  state: { value: string; clearable?: boolean; disabled?: boolean; readonly?: boolean },
): boolean {
  if (state.clearable === false) return false
  if (state.disabled || state.readonly) return false
  return state.value.length > 0
}

/** 取消按钮渲染判定：cancelText 为非空字符串才渲染 */
export function shouldShowSearchCancel(cancelText: string | undefined): boolean {
  return typeof cancelText === 'string' && cancelText.length > 0
}

/** Search 无障碍属性包：未传 label 时以 placeholder / 当前值兜底 */
export function getSearchAria(input: {
  label?: string
  value?: string
  placeholder?: string
}): Record<string, string> {
  const attrs: Record<string, string> = {}
  const label = input.label || input.placeholder || input.value
  if (label) attrs['aria-label'] = label
  return attrs
}

/** Search 默认值（各端 properties / defaults 的对齐基准；可选位以 undefined 表「未传」） */
export const LH_SEARCH_DEFAULTS: LhSearchProps = {
  modelValue: '',
  placeholder: '',
  shape: LH_SEARCH_SHAPE_DEFAULT,
  clearable: true,
  disabled: false,
  readonly: false,
}

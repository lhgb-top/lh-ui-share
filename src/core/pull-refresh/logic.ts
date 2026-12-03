import type { LhPullRefreshProps, LhPullRefreshState } from './types'

/**
 * PullRefresh 组件纯函数（框架无关）
 *
 * 位移阻尼换算（dampenPull：跟手但递减，超过阈值后位移收敛）、顶判定
 * （canPull：scrollTop === 0 才可下拉）与状态机（pulling → loosing →
 * loading → success → idle）。各端的手势载体不同（web touch 手势 /
 * 三小程序 scroll-view refresher 事件映射），本层只管「位移数学」与状态归一。
 */

/** 头部高度 / 触发阈值默认值（px） */
export const LH_PULL_REFRESH_HEAD_HEIGHT_DEFAULT = 50

/** 成功提示停留时长默认值（ms） */
export const LH_PULL_REFRESH_SUCCESS_DURATION_DEFAULT = 500

/**
 * 位移阻尼换算：distance ≤ headHeight 时 1:1 跟手；超过阈值后阻尼递减
 * （每超 1px 只得 0.5px 位移，渐近收敛）。
 */
export function dampenPull(
  distance: number,
  headHeight: number = LH_PULL_REFRESH_HEAD_HEIGHT_DEFAULT,
): number {
  if (distance <= 0) return 0
  if (distance <= headHeight) return distance
  // 超阈值部分阻尼 0.5 倍（阻尼递减效果，避免无界下拉）
  return headHeight + (distance - headHeight) * 0.5
}

/** 是否可下拉：仅 scrollTop 已滚到顶（=== 0）时放行 */
export function canPull(scrollTop: number): boolean {
  return scrollTop <= 0
}

/**
 * 状态机归一：
 * - modelValue=true → loading（外部拉数据中）
 * - success 标记 → success（由端侧在结束刷新时进入）
 * - 其余按下拉位移判定：过阈值 loosing，否则 pulling，位移 0 归 idle
 */
export function resolvePullState(
  modelValue: boolean | undefined,
  distance: number,
  headHeight: number = LH_PULL_REFRESH_HEAD_HEIGHT_DEFAULT,
  success: boolean = false,
): LhPullRefreshState {
  if (success) return 'success'
  if (modelValue) return 'loading'
  if (distance <= 0) return 'idle'
  return distance >= headHeight ? 'loosing' : 'pulling'
}

/** 释放判定：过阈值且释放 → 触发 refresh（loading 由使用方控制） */
export function shouldTriggerRefresh(
  modelValue: boolean | undefined,
  distance: number,
  headHeight: number = LH_PULL_REFRESH_HEAD_HEIGHT_DEFAULT,
): boolean {
  if (modelValue) return false
  return distance >= headHeight
}

/** PullRefresh 类名列表（BEM：根 + 状态修饰） */
export function getPullRefreshClassNames(state: LhPullRefreshState = 'idle'): string[] {
  const classes = ['lh-pull-refresh']
  if (state !== 'idle') classes.push(`lh-pull-refresh--${state}`)
  return classes
}

/** PullRefresh 无障碍属性包：aria-busy 反映刷新中 */
export function getPullRefreshAria(input: {
  label?: string
  state?: LhPullRefreshState
} = {}): Record<string, string> {
  const attrs: Record<string, string> = {
    'aria-busy': input.state === 'loading' ? 'true' : 'false',
  }
  if (input.label) attrs['aria-label'] = input.label
  return attrs
}

/** PullRefresh 默认值（各端 properties / defaults 的对齐基准；可选位以 undefined 表「未传」） */
export const LH_PULL_REFRESH_DEFAULTS: LhPullRefreshProps = {
  modelValue: false,
  headHeight: LH_PULL_REFRESH_HEAD_HEIGHT_DEFAULT,
  disabled: false,
}

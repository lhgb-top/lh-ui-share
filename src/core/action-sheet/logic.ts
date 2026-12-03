/**
 * ActionSheet 动作面板纯逻辑（框架无关，零 DOM 依赖）
 *
 * items 分组归一（相邻同 group 划分一组）、禁用语义、显隐与遮罩关闭判定、
 * 类名与无障碍标签换算。显隐与弹层栈由各端 overlay 体系落地（同 dialog）。
 */
import type { LhActionSheetItem, LhActionSheetProps } from './types'
import { LH_ACTION_SHEET_DEFAULTS } from './types'

export { LH_ACTION_SHEET_DEFAULTS } from './types'

/** props 默认值补齐（cancelText 各端从 locales 取，不在此默认） */
export function resolveActionSheetProps(
  props: LhActionSheetProps,
): Required<Pick<LhActionSheetProps, 'closeOnClickMask' | 'safeAreaInsetBottom'>> &
  Pick<LhActionSheetProps, 'modelValue' | 'items' | 'title' | 'cancelText'> {
  return {
    ...props,
    closeOnClickMask: props.closeOnClickMask ?? LH_ACTION_SHEET_DEFAULTS.closeOnClickMask,
    safeAreaInsetBottom: props.safeAreaInsetBottom ?? LH_ACTION_SHEET_DEFAULTS.safeAreaInsetBottom,
  }
}

/** items 安全获取（undefined → []） */
export function normalizeActionSheetItems(items: LhActionSheetItem[] | undefined): LhActionSheetItem[] {
  return items ? items.filter((it) => it != null) : []
}

/**
 * 按相邻 group 划分为二维组：无 group 项并入前一组（若首项无 group 则自成默认组）。
 * 供渲染层画组间分隔线；单项组与多段混合均安全。
 */
export function groupActionSheetItems(items: LhActionSheetItem[]): LhActionSheetItem[][] {
  const groups: LhActionSheetItem[][] = []
  for (const item of items) {
    const last = groups[groups.length - 1]
    if (last && last.length > 0 && (last[last.length - 1].group ?? undefined) === (item.group ?? undefined)) {
      last.push(item)
    } else {
      groups.push([item])
    }
  }
  return groups
}

/**
 * 点击项是否生效：禁用项不触发 select（渲染层据此决定是否 emit 与关闭）。
 */
export function isActionSheetItemEnabled(item: LhActionSheetItem): boolean {
  return item.disabled !== true
}

/**
 * 关闭判定（对齐 dialog canClose 口径）：遮罩点击仅 closeOnClickMask 时允许。
 */
export function canCloseActionSheet(
  state: Pick<LhActionSheetProps, 'closeOnClickMask'>,
  reason: 'maskClick' | 'escape',
): boolean {
  if (reason === 'escape') return true
  return state.closeOnClickMask !== false
}

/** 取消按钮是否渲染：显式空串隐藏，否则渲染（文案由渲染层从 locales 取） */
export function showActionSheetCancel(cancelText: string | undefined): boolean {
  return cancelText !== ''
}

/** 根类名：lh-action-sheet + --visible + --safe-area */
export function getActionSheetClassNames(opts: {
  visible: boolean
  safeAreaInsetBottom?: boolean
}): string[] {
  const classes = ['lh-action-sheet']
  if (opts.visible) classes.push('lh-action-sheet--visible')
  if (opts.safeAreaInsetBottom) classes.push('lh-action-sheet--safe-area')
  return classes
}

/** 项级类名：lh-action-sheet__item + --disabled + --danger（危险色约定） */
export function getActionSheetItemClassNames(item: LhActionSheetItem): string[] {
  const classes = ['lh-action-sheet__item']
  if (item.disabled === true) classes.push('lh-action-sheet__item--disabled')
  if (item.color === 'danger') classes.push('lh-action-sheet__item--danger')
  return classes
}

/** 无障碍标签：面板标题优先，无标题回退固定标识 */
export function getActionSheetAria(title?: string): string {
  return title || 'lh-action-sheet'
}

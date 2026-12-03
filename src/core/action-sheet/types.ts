/**
 * ActionSheet 动作面板类型（框架无关契约）
 *
 * 移动端底部动作菜单：列表型 items（分区/禁用/取消语义），显隐走
 * 受控/非受控双形态（同 dialog 口径），遮罩与弹层栈由各端 overlay 体系承载。
 */

/** 单个动作项 */
export interface LhActionSheetItem {
  /** 展示名称 */
  name: string
  /** 二级说明（次行灰字） */
  subname?: string
  /** 禁用该项（置灰不可点） */
  disabled?: boolean
  /** 文字色（如危险确认场景传 danger 色） */
  color?: string
  /** 分组 key：同 key 相邻划分为一组（组间分隔线；不传为默认组） */
  group?: string
}

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhActionSheetProps {
  /** 显隐（受控） */
  modelValue?: boolean
  /** 动作项列表 */
  items?: LhActionSheetItem[]
  /** 顶部标题 */
  title?: string
  /** 取消按钮文案（空串隐藏） */
  cancelText?: string
  /** 点遮罩关闭（默认 true） */
  closeOnClickMask?: boolean
  /** 底部安全区留白（默认 true） */
  safeAreaInsetBottom?: boolean
}

/** 默认值（各端 LH_ACTION_SHEET_DEFAULTS 对齐） */
export const LH_ACTION_SHEET_DEFAULTS: Required<
  Pick<LhActionSheetProps, 'closeOnClickMask' | 'safeAreaInsetBottom'>
> = {
  closeOnClickMask: true,
  safeAreaInsetBottom: true,
}

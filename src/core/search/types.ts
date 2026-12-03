/**
 * Search 组件类型定义（框架无关）
 */

/** 搜索框形状：round 圆角胶囊 / square 方角 */
export type LhSearchShape = 'round' | 'square'

/** Search props（各端按本地形态映射；modelValue 为受控搜索词） */
export interface LhSearchProps {
  /** 搜索词（受控） */
  modelValue?: string
  /** 占位文案 */
  placeholder?: string
  /** 形状（默认 round） */
  shape?: LhSearchShape
  /** 有值时显示清除按钮（默认 true） */
  clearable?: boolean
  /** 禁用 */
  disabled?: boolean
  /** 只读（可聚焦不可输入） */
  readonly?: boolean
  /** 最大输入长度 */
  maxLength?: number
  /** 取消按钮文案（未传 / 空串 = 不渲染取消按钮） */
  cancelText?: string
  /** 无障碍名称 */
  ariaLabel?: string
}

/** Search 视图状态输入（类名 / 清除显隐等派生计算的输入） */
export interface LhSearchState {
  /** 当前搜索词 */
  value: string
  /** 是否聚焦（focus 修饰类与清除按钮显隐联动） */
  focused: boolean
  /** 禁用 */
  disabled: boolean
  /** 只读 */
  readonly: boolean
}

/** 防抖节流配置 */
export interface LhSearchThrottleOptions {
  /** 合并窗口 ms（默认 LH_SEARCH_THROTTLE_DEFAULT_MS） */
  windowMs?: number
}

/**
 * PullRefresh 组件类型定义（框架无关）
 */

/** 手势状态机：下拉中（未过阈值）→ 已过阈值（释放即刷新）→ 刷新中 → 成功复位 */
export type LhPullRefreshState =
  | 'pulling' // 下拉中，未过阈值
  | 'loosing' // 已过阈值，释放即触发
  | 'loading' // 刷新中（受控 modelValue）
  | 'success' // 刷新成功，短暂提示后复位
  | 'idle' // 复位（兼作状态机入口）

/** PullRefresh props（各端按本地形态映射；modelValue 为受控刷新中标记） */
export interface LhPullRefreshProps {
  /** 刷新中（受控）：使用方拉到数据完成后置 false 结束刷新 */
  modelValue?: boolean
  /** 头部高度 / 触发阈值 px（默认 50） */
  headHeight?: number
  /** 下拉提示文案（未传走语言包 pullRefresh.pulling） */
  pullingText?: string
  /** 释放提示文案（未传走语言包 pullRefresh.loosing） */
  loosingText?: string
  /** 刷新中提示文案（未传走语言包 pullRefresh.loading） */
  loadingText?: string
  /** 成功提示文案（未传走语言包 pullRefresh.success） */
  successText?: string
  /** 禁用下拉 */
  disabled?: boolean
}

/** 头部度量 / 手势输入（位移换算纯函数的输入） */
export interface LhPullRefreshGesture {
  /** 当前下拉位移 px（手指 / refresher 拖拽距离） */
  distance: number
  /** 滚动容器当前 scrollTop（非零时不可下拉） */
  scrollTop: number
}

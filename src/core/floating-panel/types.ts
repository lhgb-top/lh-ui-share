/**
 * FloatingPanel 悬浮面板类型（框架无关契约）
 */

/** 锚点高度：数值 = px；字符串形如 '40%' = 视口高度百分比 */
export type LhFloatingPanelAnchor = number | string

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhFloatingPanelProps {
  /** 吸附高度数组（数值 px 或 '百分比' 字符串；默认 [60, '40%']） */
  anchors?: LhFloatingPanelAnchor[]
  /** 当前吸附档位下标（受控） */
  modelValue?: number
  /** 内容区可拖拽（默认 true；false 时仅头部拖拽） */
  contentDraggable?: boolean
  /** 底部安全区留白（默认 true） */
  safeAreaInsetBottom?: boolean
  /** 禁用拖拽 */
  disabled?: boolean
}

/** 默认值（各端 LH_FLOATING_PANEL_DEFAULTS 对齐） */
export const LH_FLOATING_PANEL_DEFAULTS: Required<
  Pick<LhFloatingPanelProps, 'contentDraggable' | 'safeAreaInsetBottom' | 'disabled'>
> & { anchors: LhFloatingPanelAnchor[] } = {
  anchors: [60, '40%'],
  contentDraggable: true,
  safeAreaInsetBottom: true,
  disabled: false,
}

/** 吸附档位换算结果 */
export interface LhFloatingPanelAnchors {
  /** 像素锚点（升序） */
  px: number[]
  /** 原始声明（未换算，供模板/测试断言） */
  raw: LhFloatingPanelAnchor[]
}

/** 拖拽状态（start/move 事件换算用） */
export interface LhFloatingPanelDragState {
  /** 拖拽起点 y（面板顶部当前所在 y） */
  startY: number
  /** 拖拽开始时的吸附档位下标 */
  startIndex: number
}

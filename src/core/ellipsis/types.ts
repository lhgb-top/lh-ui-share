/**
 * Ellipsis 组件类型（框架无关）
 */

/** 省略位置（middle 仅单行生效，走 JS 截断） */
export type LhEllipsisPosition = 'end' | 'middle'

/** Ellipsis Props（与各端组件 props 同构） */
export interface LhEllipsisProps {
  /** 文本内容 */
  content?: string
  /** 折叠态展示行数（≥1） */
  rows?: number
  /** 是否可展开（渲染展开 / 收起 action） */
  expandable?: boolean
  /** 展开态（受控；不传则非受控自管） */
  expanded?: boolean
  /** action 文案（未传走各端 i18n：展开 / 收起） */
  actionText?: string
  /** 省略位置 */
  position?: LhEllipsisPosition
  /** 无障碍名称（未传取内容摘要口径） */
  ellipsisLabel?: string
}

/** Ellipsis 默认值 */
export const LH_ELLIPSIS_DEFAULTS: Required<
  Pick<LhEllipsisProps, 'rows' | 'expandable' | 'position'>
> = {
  rows: 1,
  expandable: false,
  position: 'end',
}

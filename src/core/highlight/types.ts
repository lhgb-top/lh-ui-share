/**
 * Highlight 高亮组件类型（框架无关契约）
 */

/** 关键词匹配选项 */
export interface LhHighlightSplitOptions {
  /** 大小写敏感（默认 false：大小写归一匹配） */
  caseSensitive?: boolean
  /** 内容最大长度（>0 时截断至该长度并追加省略号，再切分） */
  maxLength?: number
}

/** 切分段：普通文本与命中关键词交替 */
export interface LhHighlightSegment {
  /** 段文本 */
  text: string
  /** 是否命中关键词 */
  hit: boolean
  /** 命中的关键词（hit=true 时有值） */
  keyword?: string
  /** 命中关键词在去重关键词列表中的序号（hit=true 时有值，供自定义 slot 渲染） */
  index?: number
}

/** 组件 Props 契约（各端 Props 类型与之对齐） */
export interface LhHighlightProps {
  content: string
  keywords?: string | string[]
  caseSensitive?: boolean
  maxLength?: number
}

/** 默认值（各端 LH_HIGHLIGHT_DEFAULTS 对齐） */
export const LH_HIGHLIGHT_DEFAULTS: Required<
  Pick<LhHighlightProps, 'caseSensitive'>
> = {
  caseSensitive: false,
}

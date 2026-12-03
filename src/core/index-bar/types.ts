/**
 * IndexBar 组件类型（框架无关）
 */

/** 索引栏 Props（与各端组件 props 同构） */
export interface LhIndexBarProps {
  /** 索引项数组（未传默认 A-Z 26 项；空数组渲染无侧栏） */
  indexList?: string[]
  /** 锚点分组头吸顶（web sticky；三小程序端降级为普通分组头） */
  sticky?: boolean
  /** 吸顶偏移 px（导航栏占位用） */
  stickyOffsetTop?: number
  /** 激活索引高亮色（未传取 indexBar.highlightColor 令牌） */
  highlightColor?: string
}

/** 侧栏触摸命中换算的几何入参（端侧 getBoundingClientRect 归一） */
export interface LhIndexBarRect {
  /** 侧栏容器视口顶边 px */
  top: number
  /** 侧栏容器高度 px */
  height: number
}

/** scroll-spy 换算的分组度量（端侧测量后传入） */
export interface LhIndexBarGroupOffset {
  /** 分组索引键（与 indexList 项对齐） */
  index: string
  /** 分组锚点相对滚动内容顶部的偏移 px */
  offset: number
}

/** IndexBar 默认值 */
export const LH_INDEX_BAR_DEFAULTS: Required<
  Pick<LhIndexBarProps, 'sticky' | 'stickyOffsetTop' | 'highlightColor'>
> & { indexList: string[] } = {
  indexList: [
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
    'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
  ],
  sticky: true,
  stickyOffsetTop: 0,
  highlightColor: '',
}

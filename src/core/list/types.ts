/**
 * List 组件类型定义（框架无关）
 */

/** List 状态机：idle 空闲 / loading 加载中 / finished 没有更多 / error 加载失败 */
export type LhListState = 'idle' | 'loading' | 'finished' | 'error'

/** List 状态机输入（props 直传） */
export interface LhListStateInput {
  /** 加载中（使用方拉数据前置 true，完成后置 false） */
  loading?: boolean
  /** 没有更多（全部加载完毕） */
  finished?: boolean
  /** 加载失败（点击重试） */
  error?: boolean
}

/** 滚动容器度量（触底判定的输入；isListScrolledToBottom 消费） */
export interface LhListRects {
  /** 容器已滚动距离 px */
  scrollTop: number
  /** 容器可视高度 px */
  clientHeight: number
  /** 容器内容总高度 px */
  scrollHeight: number
}

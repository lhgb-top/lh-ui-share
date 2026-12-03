/**
 * Carousel 组件类型定义（框架无关）
 */

/** 指示器形态：dots 圆点 / none 不渲染 */
export type LhCarouselIndicator = 'dots' | 'none'

/** 指示器位置：bottom 底部居中（文档流） / overlay 叠加在内容上 */
export type LhCarouselIndicatorPosition = 'bottom' | 'overlay'

/** Carousel 类名计算的输入状态 */
export interface LhCarouselState {
  /** 指示器形态 */
  indicator?: LhCarouselIndicator
  /** 指示器位置 */
  indicatorPosition?: LhCarouselIndicatorPosition
  /** 禁用 */
  disabled?: boolean
  /** 指示器点是否激活（用于 dots 各点修饰类） */
  active?: boolean
}

/** Carousel 无障碍属性包的输入 */
export interface LhCarouselAriaInput {
  /** 无障碍名称 */
  label?: string
  /** 当前页序号（0 基） */
  current: number
  /** 总页数 */
  count: number
}

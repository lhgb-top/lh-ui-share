/**
 * Watermark 组件类型（框架无关）
 */

/** Watermark Props（与各端组件 props 同构） */
export interface LhWatermarkProps {
  /** 水印文字（多行以 \n 分隔）；image 未传时生效 */
  content?: string
  /** 水印图片地址；传入时优先于 content */
  image?: string
  /** 整体不透明度（0-1） */
  opacity?: number
  /** 单元 tile 旋转角度（度） */
  rotate?: number
  /** 水平间距 px */
  gapX?: number
  /** 垂直间距 px（未传取 gapX） */
  gapY?: number
  /** 文字字号 px（未传取 watermark.fontSize 令牌） */
  fontSize?: number
  /** 文字颜色（未传取 color.text.primary 令牌） */
  fontColor?: string
  /** 水印层层级（未传取 zIndex.normal） */
  zIndex?: number
  /** true 全屏覆盖；false 绝对定位于最近定位父级 */
  fullscreen?: boolean
  /** 关闭水印（不渲染水印层） */
  disabled?: boolean
}

/** 文本尺寸（行宽估算产物，供 tile 换算） */
export interface LhWatermarkTextSize {
  /** 最宽行估算宽度 px */
  width: number
  /** 文本块高度 px */
  height: number
}

/** 单元 tile 换算入参 */
export interface LhWatermarkTileInput {
  /** 内容尺寸（image 模式为图片宽高；text 模式为文本估算尺寸） */
  size: LhWatermarkTextSize
  /** 水平间距 px */
  gapX: number
  /** 垂直间距 px */
  gapY: number
}

/** 单元 tile 度量产物（平铺参数） */
export interface LhWatermarkTile {
  /** tile 宽度 px（内容宽 + gapX） */
  width: number
  /** tile 高度 px（内容高 + gapY） */
  height: number
  /** background-size（『宽 px, 高 px』） */
  backgroundSize: string
  /** background-position（左上 tile 起点偏移，随旋转对称居中） */
  backgroundPosition: string
}

/**
 * Watermark 组件纯函数（框架无关）
 *
 * 单元 tile 平铺换算与类名 / 样式派生为本层自持；canvas 离屏绘制 dataURL
 * 由各端胶水完成（web 三端 document canvas、三小程序端 uni.canvasToTempFilePath
 * 等）。core 不持有任何 DOM / 框架引用。
 */
import type {
  LhWatermarkProps,
  LhWatermarkTextSize,
  LhWatermarkTile,
  LhWatermarkTileInput,
} from './types'

/** 字符估算宽度比（中文按全宽、西文按 0.6 折算后的经验均值） */
export const LH_WATERMARK_CHAR_WIDTH_RATIO = 0.62

/** 行高比（行距 = 字号 × 1.5） */
export const LH_WATERMARK_LINE_HEIGHT_RATIO = 1.5

/** Watermark 默认值（与 core 令牌 watermark.* 对齐） */
export const LH_WATERMARK_DEFAULTS: Required<
  Pick<LhWatermarkProps, 'opacity' | 'rotate' | 'gapX' | 'fullscreen' | 'disabled'>
> = {
  opacity: 0.15,
  rotate: -22,
  gapX: 100,
  fullscreen: false,
  disabled: false,
}

/** 拆分多行内容（空串按零行处理） */
export function splitWatermarkLines(content?: string | null): string[] {
  if (!content) return []
  return content.split('\n')
}

/**
 * 纯函数估算文本尺寸（无 canvas 场景的兜底度量；各端有 canvas
 * measureText 时可用实测值替换 width）。
 */
export function estimateWatermarkTextSize(
  lines: string[],
  fontSize: number,
): LhWatermarkTextSize {
  if (!lines.length || fontSize <= 0) return { width: 0, height: 0 }
  const widest = lines.reduce((max, line) => Math.max(max, line.length), 0)
  return {
    width: Math.ceil(widest * fontSize * LH_WATERMARK_CHAR_WIDTH_RATIO),
    height: Math.ceil(lines.length * fontSize * LH_WATERMARK_LINE_HEIGHT_RATIO),
  }
}

/**
 * 单元 tile 换算：内容尺寸 + gap → 平铺 tile 尺寸与 background 参数。
 * tile = 内容 + gap（旋转在 canvas 内施加，tile 边界不额外放大）。
 */
export function computeWatermarkTile(input: LhWatermarkTileInput): LhWatermarkTile {
  const { size, gapX, gapY } = input
  const width = Math.max(size.width + gapX, 1)
  const height = Math.max(size.height + gapY, 1)
  return {
    width,
    height,
    backgroundSize: `${width}px ${height}px`,
    backgroundPosition: `${gapX / 2}px ${gapY / 2}px`,
  }
}

/** 是否应渲染水印层（disabled 或内容 / 图片均未传时隐藏） */
export function shouldRenderWatermark(props: LhWatermarkProps): boolean {
  if (props.disabled) return false
  return Boolean(props.image) || splitWatermarkLines(props.content).length > 0
}

/** 根类名：lh-watermark + 全屏 / 禁用修饰 */
export function getWatermarkClassNames(props: {
  fullscreen?: boolean
  disabled?: boolean
}): string[] {
  const classes = ['lh-watermark']
  if (props.fullscreen) classes.push('lh-watermark--fullscreen')
  if (props.disabled) classes.push('lh-watermark--disabled')
  return classes
}

/** 水印层类名 */
export function getWatermarkLayerClassNames(): string[] {
  return ['lh-watermark__layer']
}

/** 水印层内联样式（url 由端侧 canvas 生成后传入） */
export function getWatermarkLayerStyle(opts: {
  url: string | null
  tile: LhWatermarkTile
  opacity: number
  zIndex: number
}): Record<string, string> {
  const style: Record<string, string> = {
    opacity: String(opts.opacity),
    'z-index': String(opts.zIndex),
    'background-size': opts.tile.backgroundSize,
    'background-position': opts.tile.backgroundPosition,
  }
  if (opts.url) {
    style['background-image'] = `url(${opts.url})`
    style['background-repeat'] = 'repeat'
  }
  return style
}

/** canvas font 简写（fillStyle 字号 字体族） */
export function getWatermarkFont(fontSize: number, fontFamily = 'sans-serif'): string {
  return `${fontSize}px ${fontFamily}`
}

/** 单元平铺位置（CSS 网格平铺形态用） */
export interface LhWatermarkCellPosition {
  /** 单元左上角 x px */
  x: number
  /** 单元左上角 y px */
  y: number
}

/**
 * CSS 网格平铺形态（uniapp 端不支持 canvas tile 时的统一降级，平台差异登记）：
 * 容器尺寸 + tile → 覆盖容器的单元位置列表（含超出半行余量）。
 */
export function layoutWatermarkCells(opts: {
  width: number
  height: number
  tileWidth: number
  tileHeight: number
}): LhWatermarkCellPosition[] {
  const { width, height, tileWidth, tileHeight } = opts
  if (width <= 0 || height <= 0 || tileWidth <= 0 || tileHeight <= 0) return []
  const cols = Math.ceil(width / tileWidth)
  const rows = Math.ceil(height / tileHeight)
  const cells: LhWatermarkCellPosition[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({ x: c * tileWidth, y: r * tileHeight })
    }
  }
  return cells
}

/** 无障碍标签兜底：水印区域说明 */
export function getWatermarkAria(label?: string): string {
  return label || '水印'
}

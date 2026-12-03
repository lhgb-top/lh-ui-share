/**
 * Watermark core 纯函数单测（core 单测唯一一份）
 */
import { describe, expect, it } from 'vitest'
import {
  computeWatermarkTile,
  estimateWatermarkTextSize,
  getWatermarkAria,
  getWatermarkClassNames,
  getWatermarkFont,
  getWatermarkLayerClassNames,
  getWatermarkLayerStyle,
  layoutWatermarkCells,
  LH_WATERMARK_DEFAULTS,
  shouldRenderWatermark,
  splitWatermarkLines,
} from '../../../src/core/watermark'

describe('watermark core：行拆分与文本估算', () => {
  it('splitWatermarkLines：空 / 未传为零行，\\n 分隔多行', () => {
    expect(splitWatermarkLines()).toEqual([])
    expect(splitWatermarkLines('')).toEqual([])
    expect(splitWatermarkLines('lh-ui\n水印')).toEqual(['lh-ui', '水印'])
    expect(splitWatermarkLines('单行')).toEqual(['单行'])
  })

  it('estimateWatermarkTextSize：零行 / 零号为零尺寸', () => {
    expect(estimateWatermarkTextSize([], 14)).toEqual({ width: 0, height: 0 })
    expect(estimateWatermarkTextSize(['文字'], 0)).toEqual({ width: 0, height: 0 })
  })

  it('estimateWatermarkTextSize：最宽行驱动宽，行数驱动高', () => {
    const size = estimateWatermarkTextSize(['lh-ui', '家族水印'], 16)
    // 最宽行 lh-ui 5 字 × 16 × 0.62 → ceil
    expect(size.width).toBe(Math.ceil(5 * 16 * 0.62))
    expect(size.height).toBe(Math.ceil(2 * 16 * 1.5))
  })

  it('LH_WATERMARK_DEFAULTS 口径', () => {
    expect(LH_WATERMARK_DEFAULTS.opacity).toBe(0.15)
    expect(LH_WATERMARK_DEFAULTS.rotate).toBe(-22)
    expect(LH_WATERMARK_DEFAULTS.gapX).toBe(100)
    expect(LH_WATERMARK_DEFAULTS.fullscreen).toBe(false)
    expect(LH_WATERMARK_DEFAULTS.disabled).toBe(false)
  })
})

describe('watermark core：tile 平铺换算', () => {
  it('tile = 内容尺寸 + gap（下限 1px）', () => {
    const tile = computeWatermarkTile({
      size: { width: 120, height: 40 },
      gapX: 100,
      gapY: 80,
    })
    expect(tile.width).toBe(220)
    expect(tile.height).toBe(120)
    expect(tile.backgroundSize).toBe('220px 120px')
    expect(tile.backgroundPosition).toBe('50px 40px')
  })

  it('零尺寸内容退化到 1px 下限', () => {
    const tile = computeWatermarkTile({
      size: { width: 0, height: 0 },
      gapX: 0,
      gapY: 0,
    })
    expect(tile.width).toBe(1)
    expect(tile.height).toBe(1)
  })

  it('估算尺寸 → tile 串通（content 模式典型流）', () => {
    const size = estimateWatermarkTextSize(['lh-ui'], 14)
    const tile = computeWatermarkTile({ size, gapX: 100, gapY: 100 })
    expect(tile.width).toBe(size.width + 100)
    expect(tile.height).toBe(size.height + 100)
  })
})

describe('watermark core：渲染判定与类名', () => {
  it('shouldRenderWatermark：disabled 关闭；image / content 均缺不渲染', () => {
    expect(shouldRenderWatermark({ disabled: true, content: '文字' })).toBe(false)
    expect(shouldRenderWatermark({})).toBe(false)
    expect(shouldRenderWatermark({ content: '文字' })).toBe(true)
    expect(shouldRenderWatermark({ image: 'x.png' })).toBe(true)
    expect(shouldRenderWatermark({ image: 'x.png', content: '文字' })).toBe(true)
  })

  it('image 优先于 content（渲染判定层面一律 true）', () => {
    expect(shouldRenderWatermark({ image: 'x.png' })).toBe(true)
  })

  it('根类名：默认无修饰 + fullscreen/disabled 修饰', () => {
    expect(getWatermarkClassNames({})).toEqual(['lh-watermark'])
    expect(getWatermarkClassNames({ fullscreen: true })).toEqual([
      'lh-watermark',
      'lh-watermark--fullscreen',
    ])
    expect(getWatermarkClassNames({ disabled: true })).toEqual([
      'lh-watermark',
      'lh-watermark--disabled',
    ])
  })

  it('水印层类名', () => {
    expect(getWatermarkLayerClassNames()).toEqual(['lh-watermark__layer'])
  })
})

describe('watermark core：水印层样式与无障碍', () => {
  it('layer 样式：opacity / z-index / 平铺参数（无 url 时不写背景）', () => {
    const style = getWatermarkLayerStyle({
      url: null,
      tile: { width: 220, height: 120, backgroundSize: '220px 120px', backgroundPosition: '50px 40px' },
      opacity: 0.15,
      zIndex: 100,
    })
    expect(style.opacity).toBe('0.15')
    expect(style['z-index']).toBe('100')
    expect(style['background-size']).toBe('220px 120px')
    expect(style['background-image']).toBeUndefined()
    expect(style['background-repeat']).toBeUndefined()
  })

  it('layer 样式：有 url 时写背景图 + repeat', () => {
    const style = getWatermarkLayerStyle({
      url: 'data:image/png;base64,xxx',
      tile: { width: 10, height: 10, backgroundSize: '10px 10px', backgroundPosition: '0px 0px' },
      opacity: 0.2,
      zIndex: 50,
    })
    expect(style['background-image']).toBe('url(data:image/png;base64,xxx)')
    expect(style['background-repeat']).toBe('repeat')
  })

  it('canvas font 简写', () => {
    expect(getWatermarkFont(16)).toBe('16px sans-serif')
    expect(getWatermarkFont(14, 'serif')).toBe('14px serif')
  })

  it('layoutWatermarkCells：容器尺寸 / tile → 覆盖网格（含余量）', () => {
    const cells = layoutWatermarkCells({
      width: 500,
      height: 300,
      tileWidth: 200,
      tileHeight: 100,
    })
    // 3 列 × 3 行
    expect(cells.length).toBe(9)
    expect(cells[0]).toEqual({ x: 0, y: 0 })
    expect(cells[1]).toEqual({ x: 200, y: 0 })
    expect(cells[4]).toEqual({ x: 200, y: 100 })
    expect(cells[8]).toEqual({ x: 400, y: 200 })
  })

  it('layoutWatermarkCells：零尺寸容器或 tile 返回空数组', () => {
    expect(layoutWatermarkCells({ width: 0, height: 100, tileWidth: 10, tileHeight: 10 })).toEqual([])
    expect(layoutWatermarkCells({ width: 100, height: 100, tileWidth: 0, tileHeight: 10 })).toEqual([])
  })

  it('getWatermarkAria：自定义优先兜底', () => {
    expect(getWatermarkAria('家印')).toBe('家印')
    expect(getWatermarkAria()).toBe('水印')
  })
})

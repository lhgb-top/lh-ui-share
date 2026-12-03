import { describe, expect, it } from 'vitest'
import {
  clampPan,
  clampScale,
  getPrevIndex,
  getNextIndex,
  getImagePreviewAria,
  getImagePreviewClassNames,
  getImagePreviewIndexText,
  isPreviewOpen,
  resolveImagePreviewIndex,
  resolveImagePreviewProps,
  LH_IMAGE_PREVIEW_CLOSED,
} from '../../../src/core/image-preview'
import { LH_IMAGE_PREVIEW_DEFAULTS } from '../../../src/core/image-preview'

describe('isPreviewOpen', () => {
  it('modelValue >= 0 且有图片为开', () => {
    expect(isPreviewOpen(0, 3)).toBe(true)
    expect(isPreviewOpen(2, 3)).toBe(true)
  })

  it('-1 / 未传 / 空列表 = 关', () => {
    expect(isPreviewOpen(-1, 3)).toBe(false)
    expect(isPreviewOpen(undefined, 3)).toBe(false)
    expect(isPreviewOpen(0, 0)).toBe(false)
  })
})

describe('resolveImagePreviewIndex', () => {
  it('loop 取模回绕（含负数）', () => {
    expect(resolveImagePreviewIndex(3, 3, true)).toBe(0)
    expect(resolveImagePreviewIndex(-1, 3, true)).toBe(2)
    expect(resolveImagePreviewIndex(4, 3, true)).toBe(1)
  })

  it('非 loop 钳制边界', () => {
    expect(resolveImagePreviewIndex(5, 3, false)).toBe(2)
    expect(resolveImagePreviewIndex(-1, 3, false)).toBe(0)
  })

  it('空列表恒为 -1', () => {
    expect(resolveImagePreviewIndex(0, 0, true)).toBe(LH_IMAGE_PREVIEW_CLOSED)
  })
})

describe('getPrevIndex / getNextIndex', () => {
  it('顺序翻页', () => {
    expect(getPrevIndex(2, 3, true)).toBe(1)
    expect(getNextIndex(1, 3, true)).toBe(2)
  })

  it('边界回绕（loop）', () => {
    expect(getNextIndex(2, 3, true)).toBe(0)
    expect(getPrevIndex(0, 3, true)).toBe(2)
  })

  it('边界无更多（非 loop）返回 -1', () => {
    expect(getNextIndex(2, 3, false)).toBe(LH_IMAGE_PREVIEW_CLOSED)
    expect(getPrevIndex(0, 3, false)).toBe(LH_IMAGE_PREVIEW_CLOSED)
  })

  it('空列表返回 -1', () => {
    expect(getNextIndex(0, 0, true)).toBe(LH_IMAGE_PREVIEW_CLOSED)
    expect(getPrevIndex(0, 0, true)).toBe(LH_IMAGE_PREVIEW_CLOSED)
  })
})

describe('clampScale', () => {
  it('默认 1-3 区间', () => {
    expect(clampScale(2)).toBe(2)
    expect(clampScale(5)).toBe(3)
    expect(clampScale(0.5)).toBe(1)
    expect(clampScale(NaN)).toBe(1)
  })

  it('自定义区间', () => {
    expect(clampScale(5, 1, 10)).toBe(5)
    expect(clampScale(20, 1, 10)).toBe(10)
  })
})

describe('clampPan', () => {
  const image = { width: 200, height: 100 }
  const viewport = { width: 100, height: 50 }

  it('图片小于视口时禁止平移（居中无溢出）', () => {
    const small = { width: 80, height: 40 }
    expect(clampPan(50, 30, 1, small, viewport)).toEqual({ x: 0, y: 0 })
    expect(clampPan(50, 30, 2, small, viewport)).toEqual({ x: 30, y: 15 })
  })

  it('缩放后允许平移至边缘内', () => {
    // 200*2=400 视口 100 → 单边 max = (400-100)/2 = 150
    expect(clampPan(100, 0, 2, image, viewport)).toEqual({ x: 100, y: 0 })
    expect(clampPan(200, 0, 2, image, viewport)).toEqual({ x: 150, y: 0 })
    expect(clampPan(-200, 0, 2, image, viewport)).toEqual({ x: -150, y: 0 })
    // 100*2=200 视口 50 → 单边 max = 75
    expect(clampPan(0, 80, 2, image, viewport)).toEqual({ x: 0, y: 75 })
  })
})

describe('getImagePreviewClassNames', () => {
  it('根类名 + 可见修饰', () => {
    expect(getImagePreviewClassNames()).toEqual(['lh-image-preview'])
    expect(getImagePreviewClassNames({ visible: true })).toEqual([
      'lh-image-preview',
      'lh-image-preview--visible',
    ])
  })
})

describe('getImagePreviewIndexText', () => {
  it('「i+1 / N」格式', () => {
    expect(getImagePreviewIndexText(0, 5)).toBe('1 / 5')
    expect(getImagePreviewIndexText(4, 5)).toBe('5 / 5')
  })

  it('空列表 / 关闭态返回空串', () => {
    expect(getImagePreviewIndexText(0, 0)).toBe('')
    expect(getImagePreviewIndexText(-1, 5)).toBe('')
  })
})

describe('getImagePreviewAria', () => {
  it('自定义优先', () => {
    expect(getImagePreviewAria('看图', 1, 5)).toBe('看图')
  })

  it('兜底「图片预览 第 i / N 张」（越界守卫）', () => {
    expect(getImagePreviewAria(undefined, 1, 5)).toBe('图片预览 第 2 / 5 张')
    expect(getImagePreviewAria(undefined, -1, 5)).toBe('图片预览 第 1 / 5 张')
    expect(getImagePreviewAria(undefined, 9, 5)).toBe('图片预览 第 5 / 5 张')
    expect(getImagePreviewAria(undefined, 0, 0)).toBe('图片预览')
  })
})

describe('resolveImagePreviewProps', () => {
  it('images 去空 + 字符串化 + 默认值补齐', () => {
    expect(resolveImagePreviewProps({ images: ['a.png', '', 'b.png'] }).images).toEqual([
      'a.png',
      'b.png',
    ])
    expect(resolveImagePreviewProps({})).toEqual({
      images: [],
      current: -1,
      loop: true,
      showIndex: true,
      swipeDuration: 300,
      closeOnPressOverlay: true,
      showClose: true,
      minZoom: 1,
      maxZoom: 3,
    })
  })

  it('LH_IMAGE_PREVIEW_DEFAULTS 对齐', () => {
    expect(LH_IMAGE_PREVIEW_DEFAULTS.loop).toBe(true)
    expect(LH_IMAGE_PREVIEW_DEFAULTS.showIndex).toBe(true)
    expect(LH_IMAGE_PREVIEW_DEFAULTS.swipeDuration).toBe(300)
    expect(LH_IMAGE_PREVIEW_DEFAULTS.closeOnPressOverlay).toBe(true)
    expect(LH_IMAGE_PREVIEW_DEFAULTS.showClose).toBe(true)
    expect(LH_IMAGE_PREVIEW_DEFAULTS.minZoom).toBe(1)
    expect(LH_IMAGE_PREVIEW_DEFAULTS.maxZoom).toBe(3)
  })
})

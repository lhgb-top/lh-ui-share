import { describe, expect, it } from 'vitest'
import {
  anchorHeightAt,
  anchorToPx,
  clampPanelHeight,
  computeDragHeight,
  getContentDraggableClass,
  getFloatingPanelAria,
  getFloatingPanelClassNames,
  nearestAnchorIndex,
  normalizeAnchors,
  resolveFloatingPanelProps,
  resolveSnapIndex,
} from '../../../src/core/floating-panel'
import { LH_FLOATING_PANEL_DEFAULTS } from '../../../src/core/floating-panel'

const VH = 800

describe('anchorToPx', () => {
  it('数值锚点原样（负值归零）', () => {
    expect(anchorToPx(60, VH)).toBe(60)
    expect(anchorToPx(-10, VH)).toBe(0)
  })

  it('百分比锚点按视口换算', () => {
    expect(anchorToPx('40%', VH)).toBe(320)
    expect(anchorToPx('50%', VH)).toBe(400)
  })

  it('非法值兜底 0', () => {
    expect(anchorToPx('abc', VH)).toBe(0)
    expect(anchorToPx('xx%', VH)).toBe(0)
  })
})

describe('normalizeAnchors', () => {
  it('混合形态换算 + 升序 + 去重', () => {
    const { px, raw } = normalizeAnchors(['40%', 60, 320], VH)
    expect(px).toEqual([60, 320])
    expect(raw).toEqual(['40%', 60, 320])
  })

  it('空列表回退默认 [60, 40%]', () => {
    const { px, raw } = normalizeAnchors(undefined, VH)
    expect(px).toEqual([60, 320])
    expect(raw).toEqual([60, '40%'])
  })

  it('无序输入归一升序', () => {
    expect(normalizeAnchors([500, 100], VH).px).toEqual([100, 500])
  })
})

describe('吸附换算', () => {
  const px = normalizeAnchors([60, 320, 600], VH).px

  it('nearestAnchorIndex：最近锚点（并列取较低）', () => {
    expect(nearestAnchorIndex(60, px)).toBe(0)
    expect(nearestAnchorIndex(100, px)).toBe(0)
    expect(nearestAnchorIndex(200, px)).toBe(1)
    expect(nearestAnchorIndex(460, px)).toBe(1)
    expect(nearestAnchorIndex(500, px)).toBe(2)
    expect(nearestAnchorIndex(190, px)).toBe(0) // 60 与 320 距离并列（130）→ 取较低锚点
  })

  it('空锚点列表返回 0', () => {
    expect(nearestAnchorIndex(100, [])).toBe(0)
  })

  it('resolveSnapIndex = nearest（松手吸附语义）', () => {
    expect(resolveSnapIndex(200, px)).toBe(1)
    expect(resolveSnapIndex(80, px)).toBe(0)
  })

  it('clampPanelHeight：钳制到锚点区间', () => {
    expect(clampPanelHeight(0, px)).toBe(60)
    expect(clampPanelHeight(400, px)).toBe(400)
    expect(clampPanelHeight(999, px)).toBe(600)
    expect(clampPanelHeight(100, [])).toBe(0)
  })

  it('computeDragHeight：向下拖降低、向上拖升高', () => {
    expect(computeDragHeight(320, 500, 560, px)).toBe(260)
    expect(computeDragHeight(320, 500, 440, px)).toBe(380)
    expect(computeDragHeight(320, 500, 900, px)).toBe(60) // 钳制到最低锚点
    expect(computeDragHeight(320, 500, 100, px)).toBe(600) // 钳制到最高锚点
  })

  it('anchorHeightAt：档位 → 高度（越界守卫）', () => {
    expect(anchorHeightAt(0, px)).toBe(60)
    expect(anchorHeightAt(2, px)).toBe(600)
    expect(anchorHeightAt(-1, px)).toBe(60)
    expect(anchorHeightAt(9, px)).toBe(600)
    expect(anchorHeightAt(0, [])).toBe(0)
  })
})

describe('类名与无障碍', () => {
  it('LH_FLOATING_PANEL_DEFAULTS 对齐', () => {
    expect(LH_FLOATING_PANEL_DEFAULTS.anchors).toEqual([60, '40%'])
    expect(LH_FLOATING_PANEL_DEFAULTS.contentDraggable).toBe(true)
    expect(LH_FLOATING_PANEL_DEFAULTS.safeAreaInsetBottom).toBe(true)
    expect(LH_FLOATING_PANEL_DEFAULTS.disabled).toBe(false)
  })

  it('getFloatingPanelClassNames 根类名 + 禁用修饰', () => {
    expect(getFloatingPanelClassNames()).toEqual(['lh-floating-panel'])
    expect(getFloatingPanelClassNames({ disabled: true })).toEqual([
      'lh-floating-panel',
      'lh-floating-panel--disabled',
    ])
  })

  it('getContentDraggableClass', () => {
    expect(getContentDraggableClass(true)).toBe('lh-floating-panel--content-draggable')
    expect(getContentDraggableClass(false)).toBe('')
  })

  it('getFloatingPanelAria：自定义优先 / 档位兜底（越界守卫）', () => {
    expect(getFloatingPanelAria('面板', 1, 3)).toBe('面板')
    expect(getFloatingPanelAria(undefined, 1, 3)).toBe('悬浮面板 第 2 / 3 档')
    expect(getFloatingPanelAria(undefined, -1, 3)).toBe('悬浮面板 第 1 / 3 档')
    expect(getFloatingPanelAria(undefined, 9, 3)).toBe('悬浮面板 第 3 / 3 档')
    expect(getFloatingPanelAria(undefined, 0, 0)).toBe('悬浮面板')
  })
})

describe('resolveFloatingPanelProps', () => {
  it('默认值补齐', () => {
    expect(resolveFloatingPanelProps({})).toEqual({
      contentDraggable: true,
      safeAreaInsetBottom: true,
      disabled: false,
    })
    expect(
      resolveFloatingPanelProps({ contentDraggable: false, safeAreaInsetBottom: false, disabled: true }),
    ).toEqual({ contentDraggable: false, safeAreaInsetBottom: false, disabled: true })
  })
})

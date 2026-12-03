import { describe, expect, it } from 'vitest'
import {
  getCarouselAria,
  getCarouselClassNames,
  getCarouselDotClassNames,
  LH_CAROUSEL_FLICK_VELOCITY,
  LH_CAROUSEL_SWIPE_RATIO,
  nextPageIndex,
  normalizePageIndex,
  resolveSwipeTarget,
  stepAutoplay,
} from '../../../src/core/carousel'

describe('LhCarousel core', () => {
  it('normalizePageIndex：loop 取模回绕 / 非 loop 钳制 / 空页恒 0', () => {
    expect(normalizePageIndex(2, 4, false)).toBe(2)
    expect(normalizePageIndex(-1, 4, true)).toBe(3)
    expect(normalizePageIndex(5, 4, true)).toBe(1)
    expect(normalizePageIndex(-1, 4, false)).toBe(0)
    expect(normalizePageIndex(9, 4, false)).toBe(3)
    expect(normalizePageIndex(0, 0, true)).toBe(0)
    expect(normalizePageIndex(Number.NaN, 4, true)).toBe(0)
  })

  it('nextPageIndex：loop 回绕 / 非 loop 到边返回 null', () => {
    expect(nextPageIndex(0, 3, true, 1)).toBe(1)
    expect(nextPageIndex(2, 3, true, 1)).toBe(0)
    expect(nextPageIndex(0, 3, true, -1)).toBe(2)
    expect(nextPageIndex(2, 3, false, 1)).toBeNull()
    expect(nextPageIndex(0, 3, false, -1)).toBeNull()
    expect(nextPageIndex(1, 3, false, 1)).toBe(2)
  })

  it('resolveSwipeTarget：位移超阈值翻页，不足保持', () => {
    // 页宽 300，阈值 60（0.2）
    expect(LH_CAROUSEL_SWIPE_RATIO).toBe(0.2)
    // 向左滑 100px（>60）→ 下一页
    expect(resolveSwipeTarget(0, -100, 300, 200, false, 3)).toBe(1)
    // 向右滑 100px → 上一页（首页非 loop 保持）
    expect(resolveSwipeTarget(0, 100, 300, 200, false, 3)).toBe(0)
    // 位移不足且速度慢 → 保持
    expect(resolveSwipeTarget(1, -20, 300, 200, false, 3)).toBe(1)
  })

  it('resolveSwipeTarget：快滑（速度超阈值）即使位移不足也翻页', () => {
    // 30px / 30ms = 1px/ms > 0.5 → 翻页
    expect(LH_CAROUSEL_FLICK_VELOCITY).toBe(0.5)
    expect(resolveSwipeTarget(0, -30, 300, 30, false, 3)).toBe(1)
    // durationMs=0 视为非快滑
    expect(resolveSwipeTarget(0, -30, 300, 0, false, 3)).toBe(0)
  })

  it('stepAutoplay：非 loop 到末页返回 null（UI 层据此暂停计时）', () => {
    expect(stepAutoplay(0, 3, true)).toBe(1)
    expect(stepAutoplay(2, 3, true)).toBe(0)
    expect(stepAutoplay(2, 3, false)).toBeNull()
  })

  it('类名：指示器形态与位置修饰 / 禁用 / 非法值降级', () => {
    expect(getCarouselClassNames({})).toEqual([
      'lh-carousel',
      'lh-carousel--indicator-dots',
      'lh-carousel--indicator-bottom',
    ])
    expect(getCarouselClassNames({ indicator: 'none' })).not.toContain(
      'lh-carousel--indicator-bottom',
    )
    expect(getCarouselClassNames({ indicatorPosition: 'overlay' })).toContain(
      'lh-carousel--indicator-overlay',
    )
    expect(getCarouselClassNames({ indicator: 'nope' as never })).toContain(
      'lh-carousel--indicator-dots',
    )
    expect(getCarouselClassNames({ disabled: true })).toContain('lh-carousel--disabled')
  })

  it('指示器点类名与 aria（role=region + carousel roledescription + 页码播报）', () => {
    expect(getCarouselDotClassNames(false)).toEqual(['lh-carousel__dot'])
    expect(getCarouselDotClassNames(true)).toContain('lh-carousel__dot--active')
    const aria = getCarouselAria({ current: 1, count: 3 })
    expect(aria.role).toBe('region')
    expect(aria['aria-roledescription']).toBe('carousel')
    expect(aria['aria-label']).toContain('第 2 页')
    expect(getCarouselAria({ label: '画卷', current: 0, count: 3 })['aria-label']).toBe('画卷')
  })
})

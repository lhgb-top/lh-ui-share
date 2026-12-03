/**
 * Ellipsis core 纯函数单测（core 单测唯一一份）
 */
import { describe, expect, it } from 'vitest'
import {
  clampEllipsisRows,
  getEllipsisAria,
  getEllipsisClassNames,
  getEllipsisClampStyle,
  LH_ELLIPSIS_DEFAULTS,
  LH_ELLIPSIS_OMISSION,
  normalizeEllipsisPosition,
  resolveEllipsisExpanded,
  shouldRenderEllipsisAction,
  truncateEnd,
  truncateMiddle,
} from '../../../src/core/ellipsis'
import type { LhEllipsisPosition } from '../../../src/core/ellipsis'

describe('ellipsis core：默认值与规范化', () => {
  it('LH_ELLIPSIS_DEFAULTS 口径', () => {
    expect(LH_ELLIPSIS_DEFAULTS.rows).toBe(1)
    expect(LH_ELLIPSIS_DEFAULTS.expandable).toBe(false)
    expect(LH_ELLIPSIS_DEFAULTS.position).toBe('end')
  })

  it('clampEllipsisRows：未传默认 1，下限 1，小数向下取整', () => {
    expect(clampEllipsisRows()).toBe(1)
    expect(clampEllipsisRows(0)).toBe(1)
    expect(clampEllipsisRows(-3)).toBe(1)
    expect(clampEllipsisRows(2.9)).toBe(2)
    expect(clampEllipsisRows(3)).toBe(3)
  })

  it('normalizeEllipsisPosition：仅 middle 保留，其余归 end', () => {
    expect(normalizeEllipsisPosition('middle')).toBe('middle')
    expect(normalizeEllipsisPosition('end')).toBe('end')
    expect(normalizeEllipsisPosition(undefined)).toBe('end')
    expect(normalizeEllipsisPosition(null)).toBe('end')
    expect(normalizeEllipsisPosition('xx' as LhEllipsisPosition)).toBe('end')
  })

  it('resolveEllipsisExpanded：受控优先，未传走 internal', () => {
    expect(resolveEllipsisExpanded(true, false)).toBe(true)
    expect(resolveEllipsisExpanded(false, true)).toBe(false)
    expect(resolveEllipsisExpanded(undefined, true)).toBe(true)
    expect(resolveEllipsisExpanded(undefined, false)).toBe(false)
  })

  it('shouldRenderEllipsisAction：仅 expandable 决定', () => {
    expect(shouldRenderEllipsisAction({})).toBe(false)
    expect(shouldRenderEllipsisAction({ expandable: true })).toBe(true)
    expect(shouldRenderEllipsisAction({ expandable: true, expanded: true })).toBe(true)
  })
})

describe('ellipsis core：JS 截断换算', () => {
  const longText = 'lh-ui 是一个跨端组件库家族，双血脉架构，八仓齐发'

  it('truncateMiddle：保留头尾 + 省略号', () => {
    const out = truncateMiddle(longText, 5, 5)
    expect(out).toBe('lh-ui…，八仓齐发')
    expect(out.length).toBeLessThan(longText.length)
  })

  it('truncateMiddle：短于阈值原样返回', () => {
    expect(truncateMiddle('短文本', 5, 5)).toBe('短文本')
  })

  it('truncateMiddle：自定义省略号', () => {
    const out = truncateMiddle(longText, 4, 4, '***')
    expect(out).toContain('***')
    expect(out.startsWith('lh-u')).toBe(true)
    expect(out.endsWith('仓齐发')).toBe(true)
  })

  it('truncateMiddle：负长度参数原样返回', () => {
    expect(truncateMiddle(longText, -1, 5)).toBe(longText)
  })

  it('truncateEnd：超长截尾 + 省略号', () => {
    const out = truncateEnd(longText, 10)
    expect(out.length).toBe(10)
    expect(out.endsWith('…')).toBe(true)
    expect(out.startsWith('lh-ui 是')).toBe(true)
  })

  it('truncateEnd：短于上限原样返回 / 自定义省略号', () => {
    expect(truncateEnd('短', 10)).toBe('短')
    // 上限不足省略号长度时退化为省略号本身
    expect(truncateEnd('短文本', 1)).toBe(LH_ELLIPSIS_OMISSION)
    const out = truncateEnd(longText, 8, '...')
    expect(out.endsWith('...')).toBe(true)
    expect(out.length).toBe(8)
  })

  it('空内容安全：null / undefined 返回空串', () => {
    expect(truncateMiddle(null as unknown as string, 1, 1)).toBe('')
    expect(truncateEnd(undefined as unknown as string, 5)).toBe('')
  })
})

describe('ellipsis core：类名与样式', () => {
  it('根类名：默认无修饰', () => {
    expect(getEllipsisClassNames({})).toEqual(['lh-ellipsis'])
  })

  it('根类名：middle / expanded 修饰', () => {
    expect(getEllipsisClassNames({ position: 'middle' })).toEqual([
      'lh-ellipsis',
      'lh-ellipsis--middle',
    ])
    expect(getEllipsisClassNames({ position: 'end', expanded: true })).toEqual([
      'lh-ellipsis',
      'lh-ellipsis--expanded',
    ])
  })

  it('clamp 样式：end 位置带行数 CSS 变量', () => {
    expect(getEllipsisClampStyle({ position: 'end', rows: 3 })).toEqual({
      '--lh-ellipsis-rows': '3',
    })
    expect(getEllipsisClampStyle({ rows: 2 })).toEqual({ '--lh-ellipsis-rows': '2' })
  })

  it('clamp 样式：middle 位置不设（JS 截断口径）', () => {
    expect(getEllipsisClampStyle({ position: 'middle', rows: 3 })).toEqual({})
  })

  it('clamp 样式：rows 规范化（0 → 1）', () => {
    expect(getEllipsisClampStyle({ position: 'end', rows: 0 })).toEqual({
      '--lh-ellipsis-rows': '1',
    })
  })

  it('getEllipsisAria：自定义标签优先，否则内容前 40 字符', () => {
    expect(getEllipsisAria('详情', '长文本')).toBe('详情')
    const long = '一'.repeat(100)
    expect(getEllipsisAria(undefined, long)).toHaveLength(40)
    expect(getEllipsisAria(undefined, undefined)).toBe('')
  })
})

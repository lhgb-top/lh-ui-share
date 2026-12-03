/**
 * IndexBar core 纯函数单测（core 单测唯一一份）
 */
import { describe, expect, it } from 'vitest'
import {
  getDefaultIndexList,
  getIndexBarAnchorClassNames,
  getIndexBarAria,
  getIndexBarClassNames,
  getIndexBarItemClassNames,
  hitIndexBar,
  isActiveIndex,
  normalizeIndexList,
  resolveActiveIndex,
} from '../../../src/core/index-bar'
import { LH_INDEX_BAR_DEFAULTS } from '../../../src/core/index-bar/types'

describe('index-bar core：默认索引表与规范化', () => {
  it('默认索引表为 A-Z 26 项', () => {
    const list = getDefaultIndexList()
    expect(list).toHaveLength(26)
    expect(list[0]).toBe('A')
    expect(list[25]).toBe('Z')
  })

  it('默认表为副本：修改不影响后续调用', () => {
    const list = getDefaultIndexList()
    list.push('天')
    expect(getDefaultIndexList()).toHaveLength(26)
  })

  it('normalizeIndexList：未传 / null 走默认表', () => {
    expect(normalizeIndexList()).toHaveLength(26)
    expect(normalizeIndexList(null)).toHaveLength(26)
  })

  it('normalizeIndexList：空数组保留（渲染无侧栏）', () => {
    expect(normalizeIndexList([])).toEqual([])
  })

  it('normalizeIndexList：自定义表返回副本', () => {
    const src = ['一', '二', '三']
    const out = normalizeIndexList(src)
    expect(out).toEqual(src)
    expect(out).not.toBe(src)
  })

  it('LH_INDEX_BAR_DEFAULTS 口径', () => {
    expect(LH_INDEX_BAR_DEFAULTS.sticky).toBe(true)
    expect(LH_INDEX_BAR_DEFAULTS.stickyOffsetTop).toBe(0)
    expect(LH_INDEX_BAR_DEFAULTS.highlightColor).toBe('')
  })
})

describe('index-bar core：scroll-spy 激活换算 resolveActiveIndex', () => {
  const groups = [
    { index: 'A', offset: 0 },
    { index: 'B', offset: 200 },
    { index: 'C', offset: 500 },
  ]

  it('scrollTop=0 命中首个分组', () => {
    expect(resolveActiveIndex(groups, 0)).toBe('A')
  })

  it('越过 B 锚点命中 B', () => {
    expect(resolveActiveIndex(groups, 200)).toBe('B')
    expect(resolveActiveIndex(groups, 300)).toBe('B')
  })

  it('越过 C 锚点命中 C', () => {
    expect(resolveActiveIndex(groups, 500)).toBe('C')
    expect(resolveActiveIndex(groups, 9999)).toBe('C')
  })

  it('吸顶偏移计入阈值：stickyOffsetTop=100 时提前翻组', () => {
    expect(resolveActiveIndex(groups, 100, 100)).toBe('B')
    expect(resolveActiveIndex(groups, 99, 100)).toBe('A')
    expect(resolveActiveIndex(groups, 400, 100)).toBe('C')
  })

  it('临界值：恰好等于锚点 offset 命中该组', () => {
    expect(resolveActiveIndex(groups, 199)).toBe('A')
    expect(resolveActiveIndex(groups, 200)).toBe('B')
  })

  it('空度量返回空串', () => {
    expect(resolveActiveIndex([], 100)).toBe('')
  })

  it('都在阈值之前返回空串', () => {
    expect(resolveActiveIndex([{ index: 'A', offset: 300 }], 100)).toBe('')
  })
})

describe('index-bar core：触摸换算 hitIndexBar', () => {
  const list = ['A', 'B', 'C', 'D']
  const rect = { top: 100, height: 200 }

  it('顶部命中首项', () => {
    expect(hitIndexBar(list, 100, rect)).toBe('A')
    expect(hitIndexBar(list, 110, rect)).toBe('A')
  })

  it('四等分：每段 50px，跨段翻项', () => {
    expect(hitIndexBar(list, 149, rect)).toBe('A')
    expect(hitIndexBar(list, 150, rect)).toBe('B')
    expect(hitIndexBar(list, 200, rect)).toBe('C')
    expect(hitIndexBar(list, 250, rect)).toBe('D')
  })

  it('底部命中末项', () => {
    expect(hitIndexBar(list, 300, rect)).toBe('D')
  })

  it('越界返回 null（保留上一命中）', () => {
    expect(hitIndexBar(list, 99, rect)).toBeNull()
    expect(hitIndexBar(list, 301, rect)).toBeNull()
  })

  it('零高度 / 空索引表返回 null', () => {
    expect(hitIndexBar(list, 150, { top: 100, height: 0 })).toBeNull()
    expect(hitIndexBar([], 150, rect)).toBeNull()
  })

  it('索引表与命中键一致：非默认字母表亦可', () => {
    const zh = ['一', '二', '三']
    expect(hitIndexBar(zh, 100, { top: 100, height: 30 })).toBe('一')
    expect(hitIndexBar(zh, 120, { top: 100, height: 30 })).toBe('三')
  })
})

describe('index-bar core：类名与无障碍', () => {
  it('根类名：默认不带修饰', () => {
    expect(getIndexBarClassNames({})).toEqual(['lh-index-bar'])
  })

  it('根类名：sticky + active 修饰', () => {
    expect(getIndexBarClassNames({ sticky: true, active: true })).toEqual([
      'lh-index-bar',
      'lh-index-bar--sticky',
      'lh-index-bar--active',
    ])
  })

  it('索引项类名：激活加修饰', () => {
    expect(getIndexBarItemClassNames(false)).toEqual(['lh-index-bar__index'])
    expect(getIndexBarItemClassNames(true)).toEqual([
      'lh-index-bar__index',
      'lh-index-bar__index--active',
    ])
  })

  it('分组头类名：激活加修饰', () => {
    expect(getIndexBarAnchorClassNames(false)).toEqual(['lh-index-bar__anchor'])
    expect(getIndexBarAnchorClassNames(true)).toEqual([
      'lh-index-bar__anchor',
      'lh-index-bar__anchor--active',
    ])
  })

  it('isActiveIndex：空激活串永不命中', () => {
    expect(isActiveIndex('', 'A')).toBe(false)
    expect(isActiveIndex('A', 'A')).toBe(true)
    expect(isActiveIndex('A', 'B')).toBe(false)
  })

  it('getIndexBarAria：自定义优先兜底', () => {
    expect(getIndexBarAria('城市索引')).toBe('城市索引')
    expect(getIndexBarAria()).toBe('索引栏')
  })
})

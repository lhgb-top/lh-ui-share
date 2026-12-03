import { describe, expect, it } from 'vitest'
import {
  clampTabbarIndex,
  formatTabbarBadge,
  getTabbarClassNames,
  getTabbarItemAria,
  getTabbarItemClassNames,
  normalizeTabbarItems,
  resolveTabbarProps,
  tabbarPlaceholderHeight,
} from '../../../src/core/tabbar'
import { LH_TABBAR_DEFAULTS } from '../../../src/core/tabbar'

const ITEMS = [
  { text: '首页', icon: 'home' },
  { text: '发现', icon: 'search' },
  { text: '我的', icon: 'user' },
]

describe('resolveTabbarProps', () => {
  it('默认 fixed/placeholder/safeArea 全 true', () => {
    expect(resolveTabbarProps({})).toMatchObject({
      fixed: true,
      placeholder: true,
      safeAreaInsetBottom: true,
    })
  })

  it('显式 false 透传', () => {
    expect(resolveTabbarProps({ fixed: false, placeholder: false, safeAreaInsetBottom: false })).toMatchObject({
      fixed: false,
      placeholder: false,
      safeAreaInsetBottom: false,
    })
  })

  it('items / modelValue 原样透传', () => {
    expect(resolveTabbarProps({ items: ITEMS, modelValue: 2 })).toMatchObject({ items: ITEMS, modelValue: 2 })
  })
})

describe('normalizeTabbarItems', () => {
  it('undefined → []', () => {
    expect(normalizeTabbarItems(undefined)).toEqual([])
  })

  it('剔除 null 项', () => {
    expect(normalizeTabbarItems([{ text: 'a' }, null as never, { text: 'b' }])).toEqual([
      { text: 'a' },
      { text: 'b' },
    ])
  })
})

describe('clampTabbarIndex', () => {
  it('越界上界钳到最后项', () => {
    expect(clampTabbarIndex(5, 3)).toBe(2)
  })

  it('负值归零', () => {
    expect(clampTabbarIndex(-1, 3)).toBe(0)
  })

  it('undefined / NaN 归零', () => {
    expect(clampTabbarIndex(undefined, 3)).toBe(0)
    expect(clampTabbarIndex(Number.NaN, 3)).toBe(0)
  })

  it('小数截断', () => {
    expect(clampTabbarIndex(1.9, 3)).toBe(1)
  })

  it('空列表归零', () => {
    expect(clampTabbarIndex(2, 0)).toBe(0)
  })

  it('边界值原样', () => {
    expect(clampTabbarIndex(0, 3)).toBe(0)
    expect(clampTabbarIndex(2, 3)).toBe(2)
  })
})

describe('formatTabbarBadge', () => {
  it('数字 1-99 原样字符串', () => {
    expect(formatTabbarBadge(1)).toBe('1')
    expect(formatTabbarBadge(99)).toBe('99')
  })

  it('大于 99 显示 99+', () => {
    expect(formatTabbarBadge(100)).toBe('99+')
    expect(formatTabbarBadge(9999)).toBe('99+')
  })

  it('0 与负数不渲染', () => {
    expect(formatTabbarBadge(0)).toBe('')
    expect(formatTabbarBadge(-3)).toBe('')
  })

  it('true 为圆点', () => {
    expect(formatTabbarBadge(true)).toBe('dot')
  })

  it('未传 badge 但 dot=true 为圆点', () => {
    expect(formatTabbarBadge(undefined, true)).toBe('dot')
  })

  it('badge 与 dot 同传时 badge 优先', () => {
    expect(formatTabbarBadge(5, true)).toBe('5')
  })

  it('都未传为空', () => {
    expect(formatTabbarBadge()).toBe('')
  })

  it('小数截断', () => {
    expect(formatTabbarBadge(5.9)).toBe('5')
  })
})

describe('getTabbarItemClassNames', () => {
  it('默认仅根类名', () => {
    expect(getTabbarItemClassNames({ active: false })).toEqual(['lh-tabbar__item'])
  })

  it('active / disabled 修饰', () => {
    expect(getTabbarItemClassNames({ active: true, disabled: true })).toEqual([
      'lh-tabbar__item',
      'lh-tabbar__item--active',
      'lh-tabbar__item--disabled',
    ])
  })
})

describe('getTabbarClassNames', () => {
  it('默认 fixed + safe-area 修饰', () => {
    expect(getTabbarClassNames({ fixed: true, safeAreaInsetBottom: true })).toEqual([
      'lh-tabbar',
      'lh-tabbar--fixed',
      'lh-tabbar--safe-area',
    ])
  })

  it('非 fixed 无修饰', () => {
    expect(getTabbarClassNames({})).toEqual(['lh-tabbar'])
  })
})

describe('getTabbarItemAria', () => {
  it('非激活项：「{text}，第 {n} 项」', () => {
    expect(getTabbarItemAria({ text: '发现' }, 1, false)).toBe('发现，第 2 项')
  })

  it('激活项追加「当前」前缀', () => {
    expect(getTabbarItemAria({ text: '首页' }, 0, true)).toBe('当前首页，第 1 项')
  })
})

describe('tabbarPlaceholderHeight', () => {
  it('fixed + placeholder 才占位', () => {
    expect(tabbarPlaceholderHeight(true, true, 50)).toBe(50)
    expect(tabbarPlaceholderHeight(true, false, 50)).toBe(0)
    expect(tabbarPlaceholderHeight(false, true, 50)).toBe(0)
  })
})

describe('LH_TABBAR_DEFAULTS', () => {
  it('三项均 true', () => {
    expect(LH_TABBAR_DEFAULTS).toEqual({ fixed: true, placeholder: true, safeAreaInsetBottom: true })
  })
})

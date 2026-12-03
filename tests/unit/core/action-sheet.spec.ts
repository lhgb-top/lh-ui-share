import { describe, expect, it } from 'vitest'
import {
  canCloseActionSheet,
  getActionSheetAria,
  getActionSheetClassNames,
  getActionSheetItemClassNames,
  groupActionSheetItems,
  isActionSheetItemEnabled,
  normalizeActionSheetItems,
  resolveActionSheetProps,
  showActionSheetCancel,
} from '../../../src/core/action-sheet'
import { LH_ACTION_SHEET_DEFAULTS } from '../../../src/core/action-sheet'

const ITEMS = [
  { name: '拍照' },
  { name: '从相册选择' },
  { name: '删除', color: 'danger' },
]

describe('resolveActionSheetProps', () => {
  it('默认 closeOnClickMask/safeArea true', () => {
    expect(resolveActionSheetProps({})).toMatchObject({ closeOnClickMask: true, safeAreaInsetBottom: true })
  })

  it('显式 false 透传', () => {
    expect(resolveActionSheetProps({ closeOnClickMask: false, safeAreaInsetBottom: false })).toMatchObject({
      closeOnClickMask: false,
      safeAreaInsetBottom: false,
    })
  })

  it('title/items/cancelText/modelValue 原样透传', () => {
    expect(
      resolveActionSheetProps({ title: '选择', items: ITEMS, cancelText: '取消', modelValue: true }),
    ).toMatchObject({ title: '选择', items: ITEMS, cancelText: '取消', modelValue: true })
  })
})

describe('normalizeActionSheetItems', () => {
  it('undefined → []', () => {
    expect(normalizeActionSheetItems(undefined)).toEqual([])
  })

  it('剔除 null 项', () => {
    expect(normalizeActionSheetItems([{ name: 'a' }, null as never])).toEqual([{ name: 'a' }])
  })
})

describe('groupActionSheetItems', () => {
  it('全部无 group 时并为单组', () => {
    expect(groupActionSheetItems(ITEMS)).toEqual([ITEMS])
  })

  it('相邻同 group 划同组', () => {
    const items = [
      { name: 'a', group: 'g1' },
      { name: 'b', group: 'g1' },
      { name: 'c', group: 'g2' },
    ]
    const groups = groupActionSheetItems(items)
    expect(groups.length).toBe(2)
    expect(groups[0].map((i) => i.name)).toEqual(['a', 'b'])
    expect(groups[1].map((i) => i.name)).toEqual(['c'])
  })

  it('同 group 被无 group 项隔开时分两组（相邻性判定）', () => {
    const items = [
      { name: 'a', group: 'g1' },
      { name: 'mid' },
      { name: 'b', group: 'g1' },
    ]
    expect(groupActionSheetItems(items).length).toBe(3)
  })

  it('空列表 → []', () => {
    expect(groupActionSheetItems([])).toEqual([])
  })
})

describe('isActionSheetItemEnabled', () => {
  it('disabled=true 不可用', () => {
    expect(isActionSheetItemEnabled({ name: 'x', disabled: true })).toBe(false)
  })

  it('未声明 disabled 可用', () => {
    expect(isActionSheetItemEnabled({ name: 'x' })).toBe(true)
    expect(isActionSheetItemEnabled({ name: 'x', disabled: false })).toBe(true)
  })
})

describe('canCloseActionSheet', () => {
  it('esc 永远允许', () => {
    expect(canCloseActionSheet({ closeOnClickMask: false }, 'escape')).toBe(true)
  })

  it('maskClick 受 closeOnClickMask 控制', () => {
    expect(canCloseActionSheet({}, 'maskClick')).toBe(true)
    expect(canCloseActionSheet({ closeOnClickMask: false }, 'maskClick')).toBe(false)
  })
})

describe('showActionSheetCancel', () => {
  it('空串隐藏，其余渲染', () => {
    expect(showActionSheetCancel('')).toBe(false)
    expect(showActionSheetCancel('取消')).toBe(true)
    expect(showActionSheetCancel(undefined)).toBe(true)
  })
})

describe('getActionSheetClassNames', () => {
  it('visible/safe-area 修饰', () => {
    expect(getActionSheetClassNames({ visible: true, safeAreaInsetBottom: true })).toEqual([
      'lh-action-sheet',
      'lh-action-sheet--visible',
      'lh-action-sheet--safe-area',
    ])
  })

  it('不可见时无 --visible', () => {
    expect(getActionSheetClassNames({ visible: false })).not.toContain('lh-action-sheet--visible')
  })
})

describe('getActionSheetItemClassNames', () => {
  it('默认仅根类名', () => {
    expect(getActionSheetItemClassNames({ name: 'a' })).toEqual(['lh-action-sheet__item'])
  })

  it('disabled / danger 修饰', () => {
    expect(getActionSheetItemClassNames({ name: 'a', disabled: true, color: 'danger' })).toEqual([
      'lh-action-sheet__item',
      'lh-action-sheet__item--disabled',
      'lh-action-sheet__item--danger',
    ])
  })

  it('非 danger 的 color 值不加修饰（保留内联色）', () => {
    expect(getActionSheetItemClassNames({ name: 'a', color: '#f00' })).toEqual(['lh-action-sheet__item'])
  })
})

describe('getActionSheetAria', () => {
  it('标题优先', () => {
    expect(getActionSheetAria('选择操作')).toBe('选择操作')
  })

  it('无标题回退固定标识', () => {
    expect(getActionSheetAria()).toBe('lh-action-sheet')
    expect(getActionSheetAria('')).toBe('lh-action-sheet')
  })
})

describe('LH_ACTION_SHEET_DEFAULTS', () => {
  it('两项均 true', () => {
    expect(LH_ACTION_SHEET_DEFAULTS).toEqual({ closeOnClickMask: true, safeAreaInsetBottom: true })
  })
})

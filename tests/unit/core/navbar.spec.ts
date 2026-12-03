import { describe, expect, it } from 'vitest'
import {
  getNavbarAria,
  getNavbarClassNames,
  hasNavbarLeft,
  hasNavbarRight,
  resolveNavbarProps,
} from '../../../src/core/navbar'
import { LH_NAVBAR_DEFAULTS } from '../../../src/core/navbar'

describe('resolveNavbarProps', () => {
  it('默认 bordered=true、fixed=false、placeholder 跟随 fixed', () => {
    expect(resolveNavbarProps({})).toMatchObject({ bordered: true, fixed: false, placeholder: false })
  })

  it('fixed=true 时 placeholder 默认为 true', () => {
    expect(resolveNavbarProps({ fixed: true })).toMatchObject({ fixed: true, placeholder: true })
  })

  it('placeholder 显式 false 时不跟随 fixed', () => {
    expect(resolveNavbarProps({ fixed: true, placeholder: false })).toMatchObject({
      fixed: true,
      placeholder: false,
    })
  })

  it('显式 bordered=false 透传', () => {
    expect(resolveNavbarProps({ bordered: false }).bordered).toBe(false)
  })

  it('文案/图标 props 原样透传', () => {
    const props = { title: '水墨', leftText: '返回', rightIcon: 'more' }
    expect(resolveNavbarProps(props)).toMatchObject(props)
  })
})

describe('hasNavbarLeft / hasNavbarRight', () => {
  it('都不传时两侧均不渲染', () => {
    expect(hasNavbarLeft({})).toBe(false)
    expect(hasNavbarRight({})).toBe(false)
  })

  it('仅文字即渲染', () => {
    expect(hasNavbarLeft({ leftText: '返回' })).toBe(true)
    expect(hasNavbarRight({ rightText: '更多' })).toBe(true)
  })

  it('仅图标即渲染', () => {
    expect(hasNavbarLeft({ leftIcon: 'arrow-left' })).toBe(true)
    expect(hasNavbarRight({ rightIcon: 'more' })).toBe(true)
  })

  it('空字符串视为无', () => {
    expect(hasNavbarLeft({ leftText: '' })).toBe(false)
    expect(hasNavbarRight({ rightIcon: '' })).toBe(false)
  })

  it('文字 + 图标同时存在仍渲染', () => {
    expect(hasNavbarLeft({ leftText: '返回', leftIcon: 'arrow-left' })).toBe(true)
  })
})

describe('getNavbarClassNames', () => {
  it('默认只有根类名（非 fixed、带分隔线）', () => {
    expect(getNavbarClassNames({})).toEqual(['lh-navbar'])
  })

  it('fixed 追加 --fixed', () => {
    expect(getNavbarClassNames({ fixed: true })).toContain('lh-navbar--fixed')
  })

  it('bordered=false 追加 --borderless', () => {
    expect(getNavbarClassNames({ bordered: false })).toContain('lh-navbar--borderless')
  })

  it('fixed + borderless 组合', () => {
    expect(getNavbarClassNames({ fixed: true, bordered: false })).toEqual([
      'lh-navbar',
      'lh-navbar--fixed',
      'lh-navbar--borderless',
    ])
  })
})

describe('getNavbarAria', () => {
  it('自定义标签优先', () => {
    expect(getNavbarAria('作品详情')).toBe('作品详情')
  })

  it('无自定义时回退固定标识', () => {
    expect(getNavbarAria()).toBe('lh-navbar')
    expect(getNavbarAria('')).toBe('lh-navbar')
  })
})

describe('LH_NAVBAR_DEFAULTS', () => {
  it('bordered 默认 true', () => {
    expect(LH_NAVBAR_DEFAULTS.bordered).toBe(true)
  })
})

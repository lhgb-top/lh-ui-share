/**
 * Search 组件纯函数单测（core 单测唯一一份）
 *
 * 防抖触发器（createSearchThrottle）、搜索键判定、类名与显隐派生。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  LH_SEARCH_DEFAULTS,
  LH_SEARCH_SHAPE_DEFAULT,
  clampSearchValue,
  createSearchThrottle,
  getSearchAria,
  getSearchClassNames,
  isSearchSubmitKey,
  shouldShowSearchCancel,
  shouldShowSearchClear,
} from '../../../src/core/search/logic'

describe('createSearchThrottle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('窗口内多次输入合并为一次回调（取最后值）', () => {
    const emits: string[] = []
    const throttle = createSearchThrottle((v) => emits.push(v))
    throttle.push('a')
    throttle.push('ab')
    throttle.push('abc')
    vi.advanceTimersByTime(300)
    expect(emits).toEqual(['abc'])
  })

  it('窗口结束才回调（未到窗口 advancing 不触发）', () => {
    const emits: string[] = []
    const throttle = createSearchThrottle((v) => emits.push(v))
    throttle.push('a')
    vi.advanceTimersByTime(299)
    expect(emits).toEqual([])
    vi.advanceTimersByTime(1)
    expect(emits).toEqual(['a'])
  })

  it('自定义窗口生效', () => {
    const emits: string[] = []
    const throttle = createSearchThrottle((v) => emits.push(v), { windowMs: 100 })
    throttle.push('a')
    vi.advanceTimersByTime(99)
    expect(emits).toEqual([])
    vi.advanceTimersByTime(1)
    expect(emits).toEqual(['a'])
  })

  it('flush 立即吐出待合并值（失焦 / 提交场景）', () => {
    const emits: string[] = []
    const throttle = createSearchThrottle((v) => emits.push(v))
    throttle.push('abc')
    throttle.flush()
    expect(emits).toEqual(['abc'])
    // flush 幂等：无待合并值时不再回调
    throttle.flush()
    expect(emits).toEqual(['abc'])
  })

  it('cancel 丢弃未发出的值', () => {
    const emits: string[] = []
    const throttle = createSearchThrottle((v) => emits.push(v))
    throttle.push('abc')
    throttle.cancel()
    vi.advanceTimersByTime(1000)
    expect(emits).toEqual([])
  })

  it('非法 windowMs 回退默认窗口', () => {
    const emits: string[] = []
    const throttle = createSearchThrottle((v) => emits.push(v), { windowMs: -1 })
    throttle.push('a')
    vi.advanceTimersByTime(299)
    expect(emits).toEqual([])
    vi.advanceTimersByTime(1)
    expect(emits).toEqual(['a'])
  })
})

describe('search 派生纯函数', () => {
  it('isSearchSubmitKey：仅 Enter 为搜索键', () => {
    expect(isSearchSubmitKey('Enter')).toBe(true)
    expect(isSearchSubmitKey('Enter')).toBe(true)
    expect(isSearchSubmitKey('Escape')).toBe(false)
    expect(isSearchSubmitKey('ArrowDown')).toBe(false)
    expect(isSearchSubmitKey('')).toBe(false)
  })

  it('clampSearchValue：maxLength 截断', () => {
    expect(clampSearchValue('1234567890', 5)).toBe('12345')
    expect(clampSearchValue('123', 5)).toBe('123')
    expect(clampSearchValue('1234567890')).toBe('1234567890')
    // 0 沿用 input 的 clampString 语义（截断到 0 字符），search 不另造口径
    expect(clampSearchValue('1234567890', 0)).toBe('')
  })

  it('getSearchClassNames：默认 round + 状态修饰', () => {
    expect(getSearchClassNames()).toEqual(['lh-search', 'lh-search--round'])
    expect(getSearchClassNames({ shape: 'square' })).toEqual(['lh-search', 'lh-search--square'])
    expect(getSearchClassNames({ shape: 'round', focused: true })).toContain('lh-search--focused')
    expect(getSearchClassNames({ disabled: true })).toContain('lh-search--disabled')
    expect(getSearchClassNames({ readonly: true })).toContain('lh-search--readonly')
  })

  it('shouldShowSearchClear：clearable + 有值 + 可交互', () => {
    expect(shouldShowSearchClear({ value: 'abc', clearable: true, disabled: false, readonly: false })).toBe(true)
    expect(shouldShowSearchClear({ value: '', clearable: true, disabled: false, readonly: false })).toBe(false)
    expect(shouldShowSearchClear({ value: 'abc', clearable: false, disabled: false, readonly: false })).toBe(false)
    expect(shouldShowSearchClear({ value: 'abc', clearable: true, disabled: true, readonly: false })).toBe(false)
    expect(shouldShowSearchClear({ value: 'abc', clearable: true, disabled: false, readonly: true })).toBe(false)
  })

  it('shouldShowSearchCancel：非空文案才渲染', () => {
    expect(shouldShowSearchCancel('取消')).toBe(true)
    expect(shouldShowSearchCancel('')).toBe(false)
    expect(shouldShowSearchCancel(undefined)).toBe(false)
  })

  it('getSearchAria：label > placeholder > value 兜底', () => {
    expect(getSearchAria({ label: '搜索商品' })['aria-label']).toBe('搜索商品')
    expect(getSearchAria({ placeholder: '请输入关键词' })['aria-label']).toBe('请输入关键词')
    expect(getSearchAria({ value: '口红' })['aria-label']).toBe('口红')
    expect(getSearchAria({})).toEqual({})
  })

  it('LH_SEARCH_DEFAULTS 对齐基准', () => {
    expect(LH_SEARCH_DEFAULTS.modelValue).toBe('')
    expect(LH_SEARCH_DEFAULTS.shape).toBe(LH_SEARCH_SHAPE_DEFAULT)
    expect(LH_SEARCH_DEFAULTS.clearable).toBe(true)
    expect(LH_SEARCH_DEFAULTS.disabled).toBe(false)
    expect(LH_SEARCH_DEFAULTS.readonly).toBe(false)
  })
})

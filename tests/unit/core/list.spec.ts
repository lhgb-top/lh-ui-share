import { describe, expect, it } from 'vitest'
import {
  getListAria,
  getListClassNames,
  getListFooterVisibility,
  isListScrolledToBottom,
  resolveListShowEmpty,
  resolveListState,
  shouldListLoadMore,
  LH_LIST_OFFSET_DEFAULT,
} from '../../../src/core/list'
import type { LhListRects } from '../../../src/core/list'

/** 视口 375 × 667，内容高 2000，已滚动到 y 的度量组 */
function rects(scrollTop: number, clientHeight = 667, scrollHeight = 2000): LhListRects {
  return { scrollTop, clientHeight, scrollHeight }
}

describe('core/list resolveListState（状态机归一）', () => {
  it('error 优先于 loading / finished', () => {
    expect(resolveListState({ error: true, loading: true, finished: true })).toBe('error')
    expect(resolveListState({ loading: true, finished: true })).toBe('loading')
    expect(resolveListState({ finished: true })).toBe('finished')
    expect(resolveListState({})).toBe('idle')
    expect(resolveListState()).toBe('idle')
  })
})

describe('core/list isListScrolledToBottom（触底判定）', () => {
  it('默认提前量 100px', () => {
    expect(LH_LIST_OFFSET_DEFAULT).toBe(100)
    // 1333 + 667 = 2000 恰好到底
    expect(isListScrolledToBottom(rects(1333))).toBe(true)
    // 1234 + 667 = 1901 ≥ 2000 - 100
    expect(isListScrolledToBottom(rects(1234))).toBe(true)
    // 1200 + 667 = 1867 < 1900
    expect(isListScrolledToBottom(rects(1200))).toBe(false)
  })

  it('自定义提前量', () => {
    expect(isListScrolledToBottom(rects(1100), 300)).toBe(true)
    expect(isListScrolledToBottom(rects(1000), 300)).toBe(false)
  })

  it('度量缺失 / 非法时保守返回 false', () => {
    expect(isListScrolledToBottom({})).toBe(false)
    expect(isListScrolledToBottom({ scrollTop: NaN, clientHeight: 667, scrollHeight: 2000 })).toBe(false)
    expect(isListScrolledToBottom(rects(0, 0, 2000))).toBe(false)
    expect(isListScrolledToBottom(rects(0, 667, 0))).toBe(false)
  })
})

describe('core/list shouldListLoadMore（触发条件）', () => {
  it('仅 idle 且触底才触发（不重入）', () => {
    const bottom = rects(1333)
    expect(shouldListLoadMore('idle', bottom)).toBe(true)
    expect(shouldListLoadMore('loading', bottom)).toBe(false)
    expect(shouldListLoadMore('finished', bottom)).toBe(false)
    expect(shouldListLoadMore('error', bottom)).toBe(false)
    expect(shouldListLoadMore('idle', rects(0))).toBe(false)
  })
})

describe('core/list resolveListShowEmpty（空态判定）', () => {
  it('finished + emptyText + 无内容才展示；内容计数未知（null）保守不展示', () => {
    expect(resolveListShowEmpty('finished', '空空如也', false)).toBe(true)
    expect(resolveListShowEmpty('finished', '空空如也', true)).toBe(false)
    expect(resolveListShowEmpty('finished', '空空如也', null)).toBe(false)
    expect(resolveListShowEmpty('finished', undefined, false)).toBe(false)
    expect(resolveListShowEmpty('idle', '空空如也', false)).toBe(false)
  })
})

describe('core/list 类名 / 底部可见性 / aria', () => {
  it('根类名带状态修饰', () => {
    expect(getListClassNames('idle')).toEqual(['lh-list'])
    expect(getListClassNames('loading')).toEqual(['lh-list', 'lh-list--loading'])
    expect(getListClassNames('finished')).toEqual(['lh-list', 'lh-list--finished'])
    expect(getListClassNames('error')).toEqual(['lh-list', 'lh-list--error'])
  })

  it('底部三区可见性互斥', () => {
    expect(getListFooterVisibility('loading')).toEqual({
      loading: true,
      finished: false,
      error: false,
    })
    expect(getListFooterVisibility('error').error).toBe(true)
    expect(getListFooterVisibility('finished').finished).toBe(true)
    expect(getListFooterVisibility('idle')).toEqual({
      loading: false,
      finished: false,
      error: false,
    })
  })

  it('aria-busy 反映加载中；label 透传', () => {
    expect(getListAria({ state: 'loading' })['aria-busy']).toBe('true')
    expect(getListAria({ state: 'idle' })['aria-busy']).toBe('false')
    expect(getListAria({ label: '订单列表', state: 'idle' })['aria-label']).toBe('订单列表')
    expect(getListAria()['aria-label']).toBeUndefined()
  })
})
